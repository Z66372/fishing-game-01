// Lantern Tide — HUD, panels (shop / log / help), title and day summary.
// Layout rects are exported so input handling clicks exactly what is drawn.
import { VIEW, SPECIES, SPOTS, GEAR, RARITY, clockText, speciesById } from './config.js';
import { gearStat, nextTier, bestCatchOfDay, dayGrade } from './state.js';
import { drawFish } from './fish-art.js';

const INK = '#12303f', PAPER = 'rgba(253,248,238,0.96)', ACCENT = '#e86a3c', TEAL = '#1d6e7e';

export function spotTabRect(i) { return { x: 392 + i * 168, y: 14, w: 158, h: 44 }; }
export function topButtonRect(i) { return { x: 1012 + i * 64, y: 14, w: 56, h: 44 }; }
export const TOP_BUTTONS = [
  { id: 'shop', label: 'SHOP', key: 'B' }, { id: 'log', label: 'LOG', key: 'L' },
  { id: 'help', label: 'HELP', key: 'H' }, { id: 'pause', label: '❚❚', key: 'P' },
];
export function shopBuyRect(i) { return { x: 852, y: 196 + i * 104, w: 150, h: 52 }; }
export function panelCloseRect() { return { x: 1046, y: 96, w: 44, h: 44 }; }
export function startButtonRect() { return { x: 490, y: 586, w: 300, h: 64 }; }
export function inside(rect, x, y) { return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,26,40,0.45)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  ctx.fillStyle = PAPER; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(29,110,126,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
}
function text(ctx, str, x, y, size, color = INK, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
}

export function drawHud(ctx, state) {
  // day / clock / weather
  pill(ctx, 14, 14, 364, 44, 'rgba(13,42,60,0.78)');
  text(ctx, `DAY ${state.day}`, 30, 37, 19, '#ffd98a', 800);
  text(ctx, clockText(state.hour), 112, 37, 21, '#ffffff', 800);
  drawDayArc(ctx, state, 196, 36);
  text(ctx, `${state.weather.icon} ${state.weather.name}`, 368, 37, 16, '#cfe8f2', 700, 'right');

  // spot tabs
  SPOTS.forEach((spot, i) => {
    const r = spotTabRect(i), active = state.spot === i;
    pill(ctx, r.x, r.y, r.w, r.h, active ? ACCENT : 'rgba(13,42,60,0.72)');
    text(ctx, spot.name, r.x + r.w / 2, r.y + 16, 15.5, '#ffffff', 800, 'center');
    text(ctx, `key ${spot.key} · ${spot.note}`, r.x + r.w / 2, r.y + 34, 11, active ? '#ffe3d3' : '#9fc4d4', 600, 'center');
  });

  // counters: the catch, counted, and what the day is worth so far
  pill(ctx, 14, 66, 364, 40, 'rgba(13,42,60,0.66)');
  text(ctx, `🎣 Caught ${state.caughtToday}`, 30, 87, 17, '#ffffff', 800);
  text(ctx, `🪙 ${state.coins}`, 196, 87, 17, '#ffd98a', 800, 'center');
  text(ctx, `Day worth ${state.dayWorth}c`, 368, 87, 16, '#a8e6c8', 800, 'right');

  TOP_BUTTONS.forEach((btn, i) => {
    const r = topButtonRect(i);
    pill(ctx, r.x, r.y, r.w, r.h, state.overlay === btn.id ? ACCENT : 'rgba(13,42,60,0.78)');
    text(ctx, btn.label, r.x + r.w / 2, r.y + 16, 14, '#ffffff', 800, 'center');
    text(ctx, btn.key, r.x + r.w / 2, r.y + 34, 11, '#9fc4d4', 700, 'center');
  });

  if (state.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    text(ctx, state.banner, VIEW.w / 2, 128, 34, '#ffffff', 900, 'center');
    ctx.globalAlpha = 1;
  }
  drawContextPrompt(ctx, state);
}

function drawDayArc(ctx, state, cx, cy) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy + 8, 17, Math.PI, 0); ctx.stroke();
  const t = (state.hour - 6) / 14;
  const a = Math.PI + t * Math.PI;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 17, cy + 8 + Math.sin(a) * 17, 4.6, 0, Math.PI * 2); ctx.fill();
}

function drawContextPrompt(ctx, state) {
  const prompts = {
    idle: 'Hold SPACE / mouse to charge your cast — aim with mouse or ← →',
    charging: 'Release to cast! Land in the ring for a Perfect Cast',
    casting: '…',
    waiting: 'Watch the bobber. Nibbles tease — strike on the big dip!',
    bite: 'NOW! Press SPACE / click to set the hook!',
    reeling: 'HOLD to reel · RELEASE when tension runs red · ease off on a SURGE',
    caught: 'Press SPACE / click to cast again',
  };
  const prompt = prompts[state.phase];
  if (!prompt || state.overlay) return;
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(prompt).width + 44;
  pill(ctx, (VIEW.w - w) / 2, VIEW.h - 52, w, 38, state.phase === 'bite' ? 'rgba(200,60,40,0.92)' : 'rgba(13,42,60,0.78)');
  text(ctx, prompt, VIEW.w / 2, VIEW.h - 32, 17, '#ffffff', 700, 'center');
  if (state.messageTimer > 0 && state.message) {
    text(ctx, state.message, VIEW.w / 2, VIEW.h - 84, 18, '#ffe9b8', 800, 'center');
  }
}

export function drawAimRing(ctx, state) {
  if (state.phase !== 'idle' && state.phase !== 'charging') return;
  const y = 346 + Math.sin(state.aimX * 0.016 + state.time * 1.7) * 2;
  const pulse = 1 + Math.sin(state.time * 4) * 0.08;
  ctx.strokeStyle = 'rgba(255,233,168,0.95)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(state.aimX, y, 44 * pulse, 12 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,168,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(state.aimX, y, 66 * pulse, 18 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'aim', state.aimX, y - 26, 13, '#ffe9a8', 800, 'center');
}

export function drawPowerMeter(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 440, y = 660, w = 400, h = 26;
  pill(ctx, x - 8, y - 34, w + 16, h + 48, 'rgba(13,42,60,0.82)');
  text(ctx, 'CAST POWER', x + w / 2, y - 16, 14, '#cfe8f2', 800, 'center');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.62, '#ffd166'); grad.addColorStop(1, '#e84c3c');
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = grad; roundRect(ctx, x, y, w * state.power / 100, h, 8); ctx.fill();
  // zone ticks: shallows / mid / deep
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const t of [0.38, 0.72]) ctx.fillRect(x + w * t - 1, y - 3, 2, h + 6);
  text(ctx, 'shallows', x + w * 0.19, y + h + 16, 12, '#cfe8f2', 700, 'center');
  text(ctx, 'mid-water', x + w * 0.55, y + h + 16, 12, '#cfe8f2', 700, 'center');
  text(ctx, 'deep', x + w * 0.87, y + h + 16, 12, '#cfe8f2', 700, 'center');
}

export function drawFightMeters(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const x = 390, y = 648, w = 500;
  pill(ctx, x - 14, y - 46, w + 28, 108, 'rgba(13,42,60,0.85)');
  const sp = fight.species;
  text(ctx, `HOOKED: ${sp.name}`, x, y - 28, 19, RARITY[sp.rarity].color, 900);
  text(ctx, fight.surgeState === 'surge' ? '⚠ SURGE — let it run!'
        : fight.surgeState === 'warn' ? 'It is gathering itself…' : 'Reel in the green',
        x + w, y - 28, 15, fight.surgeState === 'surge' ? '#ff9d7a' : '#cfe8f2', 800, 'right');
  // tension bar with green sweet zone and red break zone
  const ty = y - 12, th = 20;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, ty, w, th, 7); ctx.fill();
  ctx.fillStyle = 'rgba(127,208,140,0.55)'; ctx.fillRect(x + w * 0.34, ty, w * 0.34, th);
  ctx.fillStyle = 'rgba(232,76,60,0.55)'; ctx.fillRect(x + w * 0.84, ty, w * 0.16, th);
  const tensionColor = fight.tension > 84 ? '#ff5a3c' : fight.tension > 68 ? '#ffd166' : '#7fd08c';
  ctx.fillStyle = tensionColor;
  roundRect(ctx, x, ty, Math.max(10, w * fight.tension / 100), th, 7); ctx.fill();
  text(ctx, 'LINE TENSION', x, ty + th + 13, 12, '#9fc4d4', 800);
  if (fight.tension > 84) text(ctx, '⚠ LINE ABOUT TO SNAP', x + w / 2, ty + th + 13, 13, '#ff9d7a', 900, 'center');
  // progress + stamina
  const py = ty + th + 24;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, py, w * 0.62, 14, 6); ctx.fill();
  ctx.fillStyle = '#5fb6e8'; roundRect(ctx, x, py, Math.max(8, w * 0.62 * fight.progress / 100), 14, 6); ctx.fill();
  text(ctx, 'to the pier', x + 4, py + 7, 11, '#eaf6fb', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x + w * 0.66, py, w * 0.34, 14, 6); ctx.fill();
  ctx.fillStyle = '#ffb84d'; roundRect(ctx, x + w * 0.66, py, Math.max(8, w * 0.34 * fight.stamina / 100), 14, 6); ctx.fill();
  text(ctx, 'fish stamina', x + w * 0.66 + 4, py + 7, 11, '#3a2a12', 800);
}

export function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c || state.phase !== 'caught') return;
  const sp = speciesById(c.speciesId);
  const x = 700, y = 150, w = 500, h = 330;
  panel(ctx, x, y, w, h);
  const rar = RARITY[sp.rarity];
  pill(ctx, x + 24, y + 20, 150, 30, rar.color);
  text(ctx, `${'★'.repeat(rar.stars)} ${rar.name.toUpperCase()}`, x + 99, y + 36, 14, '#17303f', 900, 'center');
  if (c.isNew) { pill(ctx, x + w - 176, y + 20, 152, 30, ACCENT);
    text(ctx, '✦ NEW SPECIES', x + w - 100, y + 36, 14, '#ffffff', 900, 'center'); }
  else if (c.isRecord) { pill(ctx, x + w - 176, y + 20, 152, 30, TEAL);
    text(ctx, '✦ PERSONAL BEST', x + w - 100, y + 36, 14, '#ffffff', 900, 'center'); }
  // tank backdrop + the fish itself, still flapping
  const tank = ctx.createLinearGradient(0, y + 62, 0, y + 212);
  tank.addColorStop(0, '#8fd0e4'); tank.addColorStop(1, '#2f7fa3');
  ctx.fillStyle = tank; roundRect(ctx, x + 24, y + 62, w - 48, 150, 14); ctx.fill();
  drawFish(ctx, x + w / 2, y + 140 + Math.sin(state.time * 5) * 4,
    250 + Math.min(90, c.kg * 9), sp, 1, state.time * 1.6);
  text(ctx, sp.name, x + w / 2, y + 240, 32, INK, 900, 'center');
  text(ctx, `${c.kg.toFixed(2)} kg`, x + 92, y + 278, 21, TEAL, 900, 'center');
  text(ctx, `worth ${c.value} coins`, x + w / 2 - 14, y + 278, 21, '#b87718', 900, 'center');
  text(ctx, c.perfectHook ? 'perfect hook +25%' : `caught ${clockText(c.hour)}`, x + w - 80, y + 278, 14, '#5a7a8a', 800, 'center');
  text(ctx, `“${sp.blurb}”`, x + w / 2, y + 308, 15.5, '#5a7a8a', 600, 'center');
  drawDayLogStrip(ctx, state);
}

function drawDayLogStrip(ctx, state) {
  const entries = state.dayLog.slice(-6);
  const w = 640, x = 24, y = 646;
  pill(ctx, x, y, w, 92, 'rgba(13,42,60,0.85)');
  text(ctx, `TODAY'S LOG — ${state.caughtToday} caught · worth ${state.dayWorth} coins`,
    x + 18, y + 20, 15, '#ffd98a', 900);
  entries.forEach((entry, i) => {
    const ex = x + 58 + i * 102;
    drawFish(ctx, ex, y + 52, 62, speciesById(entry.speciesId), 1, state.time + i);
    text(ctx, `${entry.value}c`, ex, y + 80, 13, '#ffffff', 800, 'center');
  });
}

export function drawShopPanel(ctx, state) {
  dimScene(ctx);
  panel(ctx, 190, 84, 900, 632);
  text(ctx, '🛒  The Tackle Shop', 230, 126, 32, INK, 900);
  text(ctx, `You have 🪙 ${state.coins} coins · today's catch is worth ${state.dayWorth}c`,
    230, 160, 17, '#5a7a8a', 700);
  drawCloseButton(ctx);
  GEAR.forEach((line, i) => {
    const y = 188 + i * 104;
    const current = gearStat(state, line.id);
    const next = nextTier(state, line.id);
    ctx.fillStyle = i % 2 ? 'rgba(29,110,126,0.06)' : 'rgba(232,106,60,0.06)';
    roundRect(ctx, 222, y, 836, 92, 14); ctx.fill();
    text(ctx, line.name.toUpperCase(), 246, y + 24, 13, TEAL, 900);
    text(ctx, current.name, 246, y + 52, 23, INK, 900);
    text(ctx, current.note, 246, y + 78, 15, '#5a7a8a', 600);
    // tier pips
    line.tiers.forEach((_, t) => {
      ctx.fillStyle = t <= state.gearTier[line.id] ? ACCENT : 'rgba(18,48,63,0.18)';
      ctx.beginPath(); ctx.arc(560 + t * 26, y + 30, 8, 0, Math.PI * 2); ctx.fill();
    });
    const r = shopBuyRect(i);
    if (!next) {
      pill(ctx, r.x, r.y, r.w, r.h, 'rgba(18,48,63,0.16)');
      text(ctx, 'BEST OWNED ✓', r.x + r.w / 2, r.y + 26, 16, '#5a7a8a', 900, 'center');
    } else {
      const afford = state.coins >= next.cost;
      pill(ctx, r.x, r.y, r.w, r.h, afford ? ACCENT : 'rgba(18,48,63,0.25)');
      text(ctx, `BUY · ${next.cost}c`, r.x + r.w / 2, r.y + 18, 17, '#ffffff', 900, 'center');
      text(ctx, next.name, r.x + r.w / 2, r.y + 39, 13, '#ffe3d3', 700, 'center');
      text(ctx, next.note, 700, y + 72, 14.5, '#5a7a8a', 600, 'right');
    }
  });
  text(ctx, 'Click a BUY button · B or Esc to close · gear is kept between days',
    VIEW.w / 2, 692, 15, '#5a7a8a', 700, 'center');
}

export function drawLogPanel(ctx, state) {
  dimScene(ctx);
  panel(ctx, 90, 84, 1100, 632);
  text(ctx, '📖  Catch Log & Collection', 130, 126, 32, INK, 900);
  const found = Object.keys(state.collection).length;
  text(ctx, `${found} of ${SPECIES.length} species discovered · ${state.totalCaught} fish all time · best day ${state.bestDayWorth}c`,
    130, 160, 17, '#5a7a8a', 700);
  drawCloseButton(ctx, 1116);
  // collection grid, left
  SPECIES.forEach((sp, i) => {
    const gx = 130 + (i % 4) * 168, gy = 188 + Math.floor(i / 4) * 118;
    const known = state.collection[sp.id];
    ctx.fillStyle = known ? 'rgba(95,182,232,0.14)' : 'rgba(18,48,63,0.07)';
    roundRect(ctx, gx, gy, 156, 106, 12); ctx.fill();
    if (known) {
      drawFish(ctx, gx + 78, gy + 38, 104, sp, 1, state.time * 0.7 + i);
      text(ctx, sp.name, gx + 78, gy + 74, 14.5, INK, 900, 'center');
      text(ctx, `×${known.count} · best ${known.bestKg.toFixed(2)} kg`, gx + 78, gy + 93, 12.5, '#5a7a8a', 700, 'center');
      text(ctx, '★'.repeat(RARITY[sp.rarity].stars), gx + 146, gy + 16, 12, RARITY[sp.rarity].color, 900, 'right');
    } else {
      ctx.fillStyle = 'rgba(18,48,63,0.28)';
      ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('?', gx + 78, gy + 44);
      text(ctx, 'undiscovered', gx + 78, gy + 80, 13, '#8aa4b2', 700, 'center');
      text(ctx, '★'.repeat(RARITY[sp.rarity].stars), gx + 146, gy + 16, 12, RARITY[sp.rarity].color, 900, 'right');
    }
  });
  // today's log, right — what the day was worth
  const lx = 830;
  ctx.fillStyle = 'rgba(255,217,138,0.35)'; roundRect(ctx, lx, 188, 320, 354, 14); ctx.fill();
  text(ctx, `TODAY — DAY ${state.day}`, lx + 20, 214, 16, '#8a5a10', 900);
  const rows = state.dayLog.slice(-9);
  if (!rows.length) text(ctx, 'Nothing yet. The water waits.', lx + 20, 248, 15, '#7a6a4a', 600);
  rows.forEach((entry, i) => {
    const ry = 246 + i * 30;
    text(ctx, clockText(entry.hour), lx + 20, ry, 14, '#7a6a4a', 700);
    text(ctx, entry.name, lx + 76, ry, 15, INK, 800);
    text(ctx, `${entry.kg.toFixed(1)}kg`, lx + 232, ry, 14, '#5a7a8a', 700, 'right');
    text(ctx, `${entry.value}c`, lx + 300, ry, 15, '#b87718', 900, 'right');
  });
  ctx.strokeStyle = 'rgba(138,90,16,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx + 20, 500); ctx.lineTo(lx + 300, 500); ctx.stroke();
  text(ctx, `${state.caughtToday} caught today`, lx + 20, 522, 16, INK, 800);
  text(ctx, `worth ${state.dayWorth}c`, lx + 300, 522, 19, '#b87718', 900, 'right');
  text(ctx, 'L or Esc to close · dawn and dusk hide the rarest fish',
    VIEW.w / 2, 692, 15, '#5a7a8a', 700, 'center');
}

export function drawHelpPanel(ctx, state) {
  dimScene(ctx);
  panel(ctx, 290, 110, 700, 580);
  text(ctx, 'How to fish Lantern Tide', 640, 156, 30, INK, 900, 'center');
  const lines = [
    ['1 · AIM & CAST', 'Move the mouse (or ← →) to place the aim ring. Hold SPACE / mouse to charge, release to cast. Land in the ring for a Perfect Cast; distance picks shallows, mid-water or the deep channel.'],
    ['2 · READ THE BITE', 'Nibbles dip the bobber and tease. When it plunges and the alarm sounds, press SPACE / click at once. Too early or too late and the fish is gone.'],
    ['3 · PLAY THE FISH', 'HOLD to reel, RELEASE to let tension fall. Keep tension in the green to tire the fish. When it gathers for a SURGE, ease off — red tension snaps the line.'],
    ['4 · SPOTS & HOURS', 'Keys 1/2/3 change spot. Dawn and dusk, rain and golden light all change who bites. Spend coins in the shop (B); check the log (L). The day ends at 20:00.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 206 + i * 104;
    text(ctx, head, 340, y, 17, ACCENT, 900);
    wrapText(ctx, body, 340, y + 28, 600, 16.5, '#33566e');
  });
  text(ctx, 'P pause · M mute · H close help', 640, 656, 15, '#5a7a8a', 700, 'center');
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, ly); line = ''; ly += size + 7;
    }
    line += word + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), x, ly);
}

function dimScene(ctx) {
  ctx.fillStyle = 'rgba(8,30,46,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
function drawCloseButton(ctx, x = 1046) {
  ctx.fillStyle = 'rgba(18,48,63,0.12)';
  ctx.beginPath(); ctx.arc(x + 22, 118, 21, 0, Math.PI * 2); ctx.fill();
  text(ctx, '✕', x + 22, 119, 19, INK, 900, 'center');
}

export function drawPauseVeil(ctx) {
  dimScene(ctx);
  text(ctx, '❚❚  Paused', VIEW.w / 2, 360, 44, '#ffffff', 900, 'center');
  text(ctx, 'Press P or click to keep fishing', VIEW.w / 2, 408, 19, '#cfe8f2', 700, 'center');
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8,30,46,0.28)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'LANTERN TIDE', VIEW.w / 2, 128, 92, '#ffffff', 900, 'center');
  text(ctx, 'a day on the pier · cast · hook · play the fish · fill the log',
    VIEW.w / 2, 186, 21, '#ffe9b8', 800, 'center');
  // three promise cards
  const cards = [
    ['🎯', 'Aim the cast', 'Power + ring accuracy\npick your depth zone'],
    ['⚡', 'Read the bite', 'Nibbles tease, the plunge\nis your one moment'],
    ['🎣', 'Play the tension', 'Reel the green, ease off\nthe surge, land legends'],
  ];
  cards.forEach(([icon, head, body], i) => {
    const x = 250 + i * 272, y = 232;
    panel(ctx, x, y, 248, 150);
    text(ctx, icon, x + 124, y + 38, 34, INK, 900, 'center');
    text(ctx, head, x + 124, y + 78, 20, INK, 900, 'center');
    body.split('\n').forEach((line, j) =>
      text(ctx, line, x + 124, y + 106 + j * 22, 14.5, '#5a7a8a', 600, 'center'));
  });
  const r = startButtonRect();
  pill(ctx, r.x, r.y, r.w, r.h, ACCENT);
  text(ctx, '▶  START FISHING', r.x + r.w / 2, r.y + 33, 26, '#ffffff', 900, 'center');
  text(ctx, state.bestDayWorth > 0
    ? `Best day so far: ${state.bestDayWorth} coins · 12 species to discover · keyboard + mouse`
    : '12 species to discover · one day, 06:00–20:00 · keyboard + mouse',
    VIEW.w / 2, 692, 16.5, '#eaf6fb', 700, 'center');
}

export function drawDaySummary(ctx, state) {
  dimScene(ctx);
  panel(ctx, 340, 120, 600, 560);
  const { grade, line } = dayGrade(state);
  const best = bestCatchOfDay(state);
  text(ctx, `DAY ${state.day} — THE LIGHT GOES`, 640, 168, 27, INK, 900, 'center');
  ctx.fillStyle = ACCENT;
  ctx.beginPath(); ctx.arc(640, 262, 58, 0, Math.PI * 2); ctx.fill();
  text(ctx, grade, 640, 266, 66, '#ffffff', 900, 'center');
  text(ctx, line, 640, 348, 18, '#5a7a8a', 700, 'center');
  const rows = [
    ['Fish caught', `${state.caughtToday}`],
    ['Day worth', `${state.dayWorth} coins`],
    ['Coins in pocket', `${state.coins}`],
    ['Species discovered', `${Object.keys(state.collection).length} / ${SPECIES.length}`],
    ['Best day ever', `${Math.max(state.bestDayWorth, state.dayWorth)} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 396 + i * 38;
    text(ctx, label, 420, y, 18, '#33566e', 700);
    text(ctx, value, 860, y, 19, INK, 900, 'right');
  });
  if (best) {
    drawFish(ctx, 470, 612, 120, speciesById(best.speciesId), 1, state.time);
    text(ctx, `Best of the day: ${best.name} · ${best.kg.toFixed(2)} kg · ${best.value}c`,
      700, 612, 17, '#b87718', 900, 'center');
  }
  pill(ctx, 490, 640 - 6, 300, 0, 'transparent');
  text(ctx, 'Press ENTER / click for tomorrow — gear and coins carry over',
    640, 656, 15.5, TEAL, 800, 'center');
}
