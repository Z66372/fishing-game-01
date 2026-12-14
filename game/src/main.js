// Lantern Tide — main loop, input, and the cast → bite → reel state machine.
import { VIEW, DAY, SPOTS, WEATHERS, GEAR, clockText } from './config.js';
import { createGameState, gearStat, buyNextTier, pickSpecies, rollWeight,
         catchValue, recordCatch, saveBestDay, startNextDay } from './state.js';
import { drawSky, drawWater, drawPierAndFisher, drawLine, drawBobber,
         drawParticles, drawHookedFish, rodTip, waveY, WATER_Y } from './scene.js';
import { drawHud, drawAimRing, drawPowerMeter, drawFightMeters, drawCatchCard,
         drawShopPanel, drawLogPanel, drawHelpPanel, drawPauseVeil,
         drawTitleScreen, drawDaySummary, spotTabRect, topButtonRect, TOP_BUTTONS,
         shopBuyRect, panelCloseRect, startButtonRect, inside } from './hud.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const state = createGameState();
const sound = new SoundBank();
let holding = false;               // SPACE or mouse held down
let lastTimestamp = performance.now();

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(state, shotName);

function announce(msg) { statusEl.textContent = msg; }
function say(msg, seconds = 2.6) { state.message = msg; state.messageTimer = seconds; announce(msg); }
function banner(msg) { state.banner = msg; state.bannerTimer = 2.2; announce(msg); }

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

// ---------------------------------------------------------------- particles
function splash(x, y, count, color = '#eaf7fc', power = 1) {
  for (let i = 0; i < count; i++) state.particles.push({
    x: x + (Math.random() - 0.5) * 26, y,
    vx: (Math.random() - 0.5) * 130 * power, vy: -(50 + Math.random() * 150) * power,
    size: 1.6 + Math.random() * 3.2, color, life: 0.55 + Math.random() * 0.4,
    maxLife: 0.9, gravity: 340,
  });
}
function sparkle(x, y, count, color = '#ffe9a8') {
  for (let i = 0; i < count; i++) state.particles.push({
    x: x + (Math.random() - 0.5) * 150, y: y + (Math.random() - 0.5) * 80,
    vx: (Math.random() - 0.5) * 40, vy: -24 - Math.random() * 46,
    size: 1.8 + Math.random() * 3, color, life: 0.9, maxLife: 0.9, gravity: -30,
  });
}
function floater(text, x, y, color = '#ffe9a8', size = 24) {
  state.floaters.push({ text, x, y, color, size, life: 1.5, maxLife: 1.5 });
}

// ------------------------------------------------------------------- actions
function startGame() {
  sound.ensureStarted();
  state.phase = 'idle';
  banner(`Day ${state.day} — the water is waiting`);
  say(`${SPOTS[state.spot].name}. Hold to charge your cast.`);
}

function beginCharge() {
  if (state.phase !== 'idle') return;
  state.phase = 'charging';
  state.power = 0; state.powerDir = 1;
  state.bobber = null;
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  const rod = gearStat(state, 'rod');
  const landingX = Math.min(1242, 392 + (state.power / 100) * 770 * rod.cast);
  const tip = rodTip(state);
  state.phase = 'casting';
  state.bobber = { x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y,
                   toX: landingX, t: 0, perfect: Math.abs(landingX - state.aimX) <= 46 };
  sound.castWhoosh();
}

function zoneOf(x) { return x < 640 ? 0 : x < 950 ? 1 : 2; }

function landBobber() {
  const bobber = state.bobber;
  bobber.x = bobber.toX;
  bobber.zone = zoneOf(bobber.x);
  state.phase = 'waiting';
  splash(bobber.x, waveY(bobber.x, state.time, state.weather.id), bobber.perfect ? 30 : 18);
  sound.splash(false);
  if (bobber.perfect) {
    floater('PERFECT CAST!', bobber.x, WATER_Y - 46, '#ffe9a8', 26);
    sparkle(bobber.x, WATER_Y - 10, 14);
  }
  const species = pickSpecies(state, bobber.zone);
  const biteRate = SPOTS[state.spot].biteSpeed * state.weather.bite
    * gearStat(state, 'bait').bite * (bobber.perfect ? 1.45 : 1);
  state.bite = {
    species, wait: (2.4 + Math.random() * 4.2) / biteRate,
    nibbleAt: 0, nibblesLeft: 1 + ((Math.random() * 3) | 0), dip: 0,
  };
  state.bite.nibbleAt = state.bite.wait * (0.35 + Math.random() * 0.3);
  say(['Shallows. Something small will find it.', 'Mid-water. A good depth.',
       'The deep channel. Patience, now.'][bobber.zone]);
}

function strikeHook() {
  if (state.phase === 'waiting') {
    state.phase = 'idle'; state.bobber = null; state.bite = null;
    say('Too eager — you scared it off. Cast again.');
    sound.escaped();
    return;
  }
  if (state.phase !== 'bite') return;
  const { species, windowLeft, windowTotal } = state.bite;
  const perfectHook = windowLeft > windowTotal - 0.3;
  const kg = rollWeight(species);
  state.phase = 'reeling';
  state.fight = {
    species, kg, perfectHook, progress: 24, tension: 42, stamina: 100,
    surgeState: 'calm', surgeTimer: 1.6 + Math.random() * 1.6, snapTimer: 0,
    startX: state.bobber.x, fishPos: { x: state.bobber.x, y: WATER_Y + 78 },
    fishSize: 96 + Math.min(120, kg * 13) + species.rarity * 9,
    fishDir: -1, reelClickTimer: 0, strainTimer: 0,
  };
  state.bobber = null; state.bite = null;
  splash(state.fight.fishPos.x, WATER_Y + 6, 34, '#eaf7fc', 1.3);
  sound.hookSet(); sound.splash(true);
  banner(perfectHook ? `Perfect hook — ${species.name}!` : `Hooked: ${species.name}!`);
  state.shake = Math.max(state.shake, 4);
}

function landCatch() {
  const fight = state.fight;
  const value = catchValue(fight.species, fight.kg, fight.perfectHook);
  state.lastCatch = recordCatch(state, fight.species, fight.kg, value, fight.perfectHook);
  state.fight = null;
  state.phase = 'caught';
  splash(360, WATER_Y + 4, 40, '#eaf7fc', 1.4);
  sparkle(360, WATER_Y - 60, fight.species.rarity >= 3 ? 42 : 20);
  floater(`+${value} coins`, 360, WATER_Y - 96, '#ffd98a', 30);
  sound.fanfare(fight.species.rarity);
  setTimeout(() => sound.coin(), 260);
  announce(`Caught ${fight.species.name}, ${fight.kg.toFixed(2)} kilograms, worth ${value} coins. ` +
           `${state.caughtToday} caught today, day worth ${state.dayWorth} coins.`);
}

function loseFish(reason) {
  const name = state.fight?.species.name || 'The fish';
  state.fight = null; state.bobber = null; state.bite = null;
  state.phase = 'idle';
  if (reason === 'snap') { sound.lineSnap(); banner('The line snapped!'); }
  else { sound.escaped(); banner(`${name} shook free…`); }
  say(reason === 'snap' ? 'Ease off when tension runs red — or buy a stronger line.'
                        : 'Keep reeling in the green so it cannot run.');
  state.shake = Math.max(state.shake, 6);
}

function endDay() {
  state.phase = 'dayEnd';
  state.overlay = null; state.bobber = null; state.bite = null;
  if (state.dayWorth > state.bestDayWorth) {
    state.bestDayWorth = state.dayWorth;
    saveBestDay(state.bestDayWorth);
  }
  sound.fanfare(2);
  announce(`Day ${state.day} over. ${state.caughtToday} fish, worth ${state.dayWorth} coins.`);
}

// -------------------------------------------------------------------- update
function update(dt) {
  state.time += dt;
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 14);
  updateScenery(dt);
  if (state.shotMode || state.overlay || state.phase === 'title' || state.phase === 'dayEnd') return;
  sound.updateMusic(dt, state.phase === 'reeling' ? 'reel' : 'calm');

  state.hour += dt * ((DAY.endHour - DAY.startHour) / DAY.seconds);
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 42 + Math.random() * 26;
    const golden = state.hour > 17 && state.hour < 19.2;
    state.weather = golden && Math.random() < 0.6 ? WEATHERS[3]
      : WEATHERS[(Math.random() * 3) | 0];
    say(`${state.weather.icon} ${state.weather.name} — ${state.weather.note}`, 3.4);
  }
  if (state.hour >= DAY.endHour) {
    state.hour = DAY.endHour;
    if (state.phase === 'idle' || state.phase === 'charging') { endDay(); return; }
    if (state.phase === 'caught') return;      // let them admire it; dismiss ends the day
  }

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 92;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    const b = state.bobber;
    b.t += dt / 0.72;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    b.y = b.fromY + (WATER_Y - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) landBobber();
  } else if (state.phase === 'waiting') {
    updateWaiting(dt);
  } else if (state.phase === 'bite') {
    state.bite.windowLeft -= dt;
    if (state.bite.windowLeft <= 0) {
      state.phase = 'idle'; state.bobber = null; state.bite = null;
      banner('It stole the bait…');
      say('Strike the moment the bobber plunges.');
      sound.escaped();
    }
  } else if (state.phase === 'reeling') {
    updateFight(dt);
  }
}

function updateWaiting(dt) {
  const bite = state.bite;
  bite.wait -= dt;
  bite.dip = Math.max(0, bite.dip - dt * 3);
  if (bite.nibblesLeft > 0 && bite.wait <= bite.nibbleAt) {
    bite.nibblesLeft--;
    bite.dip = 1;
    bite.nibbleAt = bite.wait * (0.3 + Math.random() * 0.35);
    splash(state.bobber.x, waveY(state.bobber.x, state.time, state.weather.id), 5, '#dff2fa', 0.45);
    sound.nibble();
    floater('…nibble', state.bobber.x + 34, WATER_Y - 30, '#cfe8f2', 16);
  }
  if (bite.wait <= 0) {
    state.phase = 'bite';
    const windowTotal = Math.max(0.62, 1.05 - bite.species.rarity * 0.09);
    state.bite.windowTotal = windowTotal;
    state.bite.windowLeft = windowTotal;
    splash(state.bobber.x, waveY(state.bobber.x, state.time, state.weather.id), 26, '#ffffff', 1.15);
    sound.biteAlarm(); sound.splash(true);
    floater('!', state.bobber.x, WATER_Y - 58, '#ffe14d', 44);
    state.shake = Math.max(state.shake, 3);
  }
}

function updateFight(dt) {
  const fight = state.fight;
  const sp = fight.species;
  const rod = gearStat(state, 'rod');
  const line = gearStat(state, 'line');

  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    if (fight.surgeState === 'calm') {
      fight.surgeState = 'warn'; fight.surgeTimer = 0.72;
      floater('gathering…', fight.fishPos.x, fight.fishPos.y - 66, '#ffd166', 19);
    } else if (fight.surgeState === 'warn') {
      fight.surgeState = 'surge'; fight.surgeTimer = 0.95 + sp.fight * 0.05;
      splash(fight.fishPos.x, WATER_Y + 4, 22, '#ffffff', 1.2);
      sound.splash(true);
      state.shake = Math.max(state.shake, 3 + sp.fight * 0.3);
    } else {
      fight.surgeState = 'calm';
      fight.surgeTimer = Math.max(1.1, 3.4 - sp.fight * 0.22) * (0.7 + fight.stamina / 160);
    }
  }
  const surging = fight.surgeState === 'surge';
  const pull = sp.fight * (fight.stamina < 28 ? 0.55 : 1);

  if (holding) {
    fight.tension += (24 + pull * 2.6 + (surging ? 40 : 0)) / rod.forgive * dt;
    fight.reelClickTimer -= dt;
    if (fight.reelClickTimer <= 0) { fight.reelClickTimer = 0.09; sound.reelClick(); }
  } else {
    fight.tension -= (58 - (surging ? 26 : 0) - pull * 1.1) * dt;
  }
  fight.tension = Math.max(2, Math.min(100, fight.tension));

  const inGreen = fight.tension >= 34 && fight.tension <= 72;
  if (inGreen) fight.stamina -= (4.6 + pull * 0.72) * dt * (holding ? 1.35 : 0.7);
  fight.stamina = Math.max(0, fight.stamina);

  if (holding && fight.tension < 90) {
    fight.progress += (10.5 + rod.reel * 8.5 - pull * 0.62 - (surging ? 11 : 0))
      * (fight.stamina < 28 ? 1.55 : 1) * dt;
  } else if (!holding) {
    fight.progress -= (1.5 + pull * 0.34 + (surging ? 8.5 : 0)) * dt;
  }
  fight.progress = Math.max(0, Math.min(100, fight.progress));

  if (fight.tension > 92) {
    fight.snapTimer += dt / line.strength;
    fight.strainTimer -= dt;
    if (fight.strainTimer <= 0) { fight.strainTimer = 0.3; sound.lineStrain(); }
    if (fight.snapTimer > 0.78) { loseFish('snap'); return; }
  } else fight.snapTimer = Math.max(0, fight.snapTimer - dt * 2);

  // fish position: drawn toward the pier as progress rises, thrashing on surges
  const targetX = fight.startX + (372 - fight.startX) * (fight.progress / 100);
  fight.fishPos.x += (targetX - fight.fishPos.x) * Math.min(1, dt * 3.2)
    + (surging ? dt * 46 : 0);
  const depth = WATER_Y + 150 - fight.progress * 1.05
    + Math.sin(state.time * (surging ? 7 : 2.6)) * (surging ? 26 : 13);
  fight.fishPos.y += (Math.max(WATER_Y + 34, depth) - fight.fishPos.y) * Math.min(1, dt * 4);
  fight.fishDir = surging ? 1 : -1;
  if (fight.fishPos.y < WATER_Y + 62 && Math.random() < dt * 7) {
    splash(fight.fishPos.x, WATER_Y + 4, 7, '#ffffff', 0.8);
  }

  if (fight.progress >= 100) landCatch();
  else if (fight.progress <= 0 && state.time > 1) loseFish('escape');
}

function updateScenery(dt) {
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > 1420) cloud.x = -140;
  }
  for (const fish of state.ambientFish) {
    fish.x += fish.vx * dt;
    if (fish.x > 1340) { fish.x = -60; fish.y = 400 + Math.random() * 330; }
    if (fish.x < -80) { fish.x = 1340; fish.y = 400 + Math.random() * 330; }
  }
  if (Math.random() < dt * 0.14 && state.birds.length < 5 && state.hour < 18.6) {
    state.birds.push({ x: -30, y: 70 + Math.random() * 120, vx: 42 + Math.random() * 30, phase: Math.random() * 9 });
    if (Math.random() < 0.4) sound.gull();
  }
  state.birds = state.birds.filter(b => (b.x += b.vx * dt) < 1330);
  if (state.weather.id === 'rain') {
    while (state.rainDrops.length < 130) state.rainDrops.push({
      x: Math.random() * 1340, y: Math.random() * 760, v: 520 + Math.random() * 260 });
    for (const drop of state.rainDrops) {
      drop.y += drop.v * dt; drop.x -= drop.v * 0.24 * dt;
      if (drop.y > WATER_Y + 40 + Math.random() * 300) { drop.y = -20; drop.x = Math.random() * 1400; }
    }
  } else state.rainDrops.length = 0;
  for (const p of state.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gravity || 0) * dt;
  }
  state.particles = state.particles.filter(p => p.life > 0);
  for (const f of state.floaters) { f.life -= dt; f.y -= dt * 34; }
  state.floaters = state.floaters.filter(f => f.life > 0);
}

// -------------------------------------------------------------------- render
function render() {
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawAimRing(ctx, state);

  if (state.bobber && state.phase !== 'casting') {
    const dip = state.phase === 'bite' ? 15 : (state.bite?.dip || 0) * 8;
    const bobY = waveY(state.bobber.x, state.time, state.weather.id) + dip
      + Math.sin(state.time * 2.2) * 1.6;
    drawLine(ctx, state, { x: state.bobber.x, y: bobY - 12 }, state.phase === 'bite' ? 0.85 : 0.22);
    drawBobber(ctx, state.bobber.x, bobY, state.phase === 'bite');
    if (state.phase === 'bite') {
      ctx.fillStyle = '#ffe14d';
      ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('!', state.bobber.x, bobY - 52);
    }
  } else if (state.bobber && state.phase === 'casting') {
    drawLine(ctx, state, state.bobber, 0.3);
    drawBobber(ctx, state.bobber.x, state.bobber.y, false);
  }
  if (state.fight) {
    drawHookedFish(ctx, state);
    const mouth = { x: state.fight.fishPos.x - state.fight.fishSize * 0.42 * state.fight.fishDir * -1,
                    y: state.fight.fishPos.y };
    drawLine(ctx, state, { x: state.fight.fishPos.x - state.fight.fishSize * 0.4, y: mouth.y },
      state.fight.tension / 100);
  }
  drawPierAndFisher(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();

  if (state.phase === 'title') { drawTitleScreen(ctx, state); return; }
  drawHud(ctx, state);
  drawPowerMeter(ctx, state);
  drawFightMeters(ctx, state);
  drawCatchCard(ctx, state);
  if (state.overlay === 'shop') drawShopPanel(ctx, state);
  else if (state.overlay === 'log') drawLogPanel(ctx, state);
  else if (state.overlay === 'help') drawHelpPanel(ctx, state);
  else if (state.overlay === 'pause') drawPauseVeil(ctx);
  if (state.phase === 'dayEnd') drawDaySummary(ctx, state);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// --------------------------------------------------------------------- input
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * VIEW.w / rect.width,
           y: (event.clientY - rect.top) * VIEW.h / rect.height };
}

function pressAction() {
  sound.ensureStarted();
  if (state.phase === 'title') { startGame(); return; }
  if (state.phase === 'dayEnd') { startNextDay(state); banner(`Day ${state.day} — dawn again`); return; }
  if (state.overlay) return;
  if (state.phase === 'idle') beginCharge();
  else if (state.phase === 'waiting' || state.phase === 'bite') strikeHook();
  else if (state.phase === 'caught') {
    state.phase = 'idle'; state.lastCatch = null;
    if (state.hour >= DAY.endHour) endDay();
  }
}
function releaseAction() {
  if (state.phase === 'charging') releaseCast();
}

canvas.addEventListener('pointerdown', event => {
  const { x, y } = canvasPos(event);
  sound.ensureStarted();
  if (state.phase === 'title') { if (inside(startButtonRect(), x, y)) startGame(); return; }
  if (state.overlay === 'shop') {
    if (inside(panelCloseRect(), x, y)) { state.overlay = null; return; }
    GEAR.forEach((line, i) => {
      if (inside(shopBuyRect(i), x, y)) {
        const result = buyNextTier(state, line.id);
        if (result === 'bought') { sound.buy(); say(`${line.name} upgraded!`); }
        else if (result === 'poor') { sound.denied(); say('Not enough coins yet — catch more fish.'); }
      }
    });
    return;
  }
  if (state.overlay === 'log') {
    if (inside(panelCloseRect(), x, y) || x > 1116 && y < 150) state.overlay = null;
    else state.overlay = null;
    return;
  }
  if (state.overlay) { state.overlay = null; return; }
  for (let i = 0; i < TOP_BUTTONS.length; i++) {
    if (inside(topButtonRect(i), x, y)) { toggleOverlay(TOP_BUTTONS[i].id); return; }
  }
  for (let i = 0; i < SPOTS.length; i++) {
    if (inside(spotTabRect(i), x, y)) { changeSpot(i); return; }
  }
  holding = true;
  pressAction();
});
addEventListener('pointerup', () => { holding = false; releaseAction(); });
canvas.addEventListener('pointermove', event => {
  const { x } = canvasPos(event);
  if (state.phase === 'idle' || state.phase === 'charging') {
    state.aimX = Math.max(420, Math.min(1230, x));
  }
});

function toggleOverlay(id) {
  if (state.phase === 'title' || state.phase === 'dayEnd') return;
  state.overlay = state.overlay === id ? null : id;
  holding = false;
}
function changeSpot(i) {
  if (state.phase !== 'idle' && state.phase !== 'caught') {
    say('Finish this cast before moving spots.'); return;
  }
  state.spot = i;
  state.phase = 'idle'; state.lastCatch = null; state.bobber = null;
  banner(SPOTS[i].name);
  say(SPOTS[i].note + '.');
}

addEventListener('keydown', event => {
  if (event.repeat) { if (event.code === 'Space') event.preventDefault(); return; }
  sound.ensureStarted();
  const key = event.key.toLowerCase();
  if (event.code === 'Space') {
    event.preventDefault();
    holding = true;
    pressAction();
  } else if (key === 'enter') pressAction();
  else if (key === '1' || key === '2' || key === '3') changeSpot(Number(key) - 1);
  else if (key === 'b') toggleOverlay('shop');
  else if (key === 'l') toggleOverlay('log');
  else if (key === 'h') toggleOverlay('help');
  else if (key === 'p') toggleOverlay('pause');
  else if (key === 'm') { state.muted = sound.toggleMute(); say(state.muted ? 'Sound off' : 'Sound on'); }
  else if (key === 'escape') state.overlay = state.overlay ? null : 'pause';
  else if (event.key === 'ArrowLeft') state.aimX = Math.max(420, state.aimX - 36);
  else if (event.key === 'ArrowRight') state.aimX = Math.min(1230, state.aimX + 36);
});
addEventListener('keyup', event => {
  if (event.code === 'Space') { holding = false; releaseAction(); }
});

// Handle for automated play-testing; harmless in normal play.
window.__lanternTide = { state, pressAction, releaseAction, changeSpot, toggleOverlay,
                         setHolding: v => { holding = v; } };
announce(`Lantern Tide. ${clockText(state.hour)}, day ${state.day}. Press Enter to start fishing.`);
