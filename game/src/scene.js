// Lantern Tide — scene painting: sky by the hour, water, pier, fisher, line.
import { VIEW } from './config.js';
import { drawFish, drawFishShadow } from './fish-art.js';

export const PIER = { deckY: 336, deckRight: 300, fisherX: 196, handX: 238, handY: 252 };
export const WATER_Y = VIEW.horizon + 14;      // mean surface line

export function rodTip(state) {
  const bend = state.fight ? state.fight.tension / 100 * 46
    : state.phase === 'charging' ? state.power * 0.22 : 6;
  const sway = Math.sin(state.time * 1.3) * 2;
  return { x: PIER.handX + 128 - bend * 0.55, y: PIER.handY - 96 + bend + sway };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
}

// Sky palette stops across the day: [hour, top, mid, glow]
const SKY_STOPS = [
  [6,  [58, 74, 122],  [232, 150, 110], [255, 196, 130]],
  [8,  [86, 140, 190], [196, 222, 235], [255, 226, 170]],
  [12, [64, 142, 205], [168, 216, 238], [255, 244, 200]],
  [16, [72, 132, 192], [190, 216, 228], [255, 230, 175]],
  [18.5,[74, 84, 140], [240, 150, 96],  [255, 176, 102]],
  [20, [38, 44, 92],   [150, 92, 110],  [240, 140, 96]],
];
export function skyColors(hour) {
  let a = SKY_STOPS[0], b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hour >= SKY_STOPS[i][0] && hour <= SKY_STOPS[i + 1][0]) { a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break; }
  }
  const t = Math.min(1, Math.max(0, (hour - a[0]) / Math.max(0.01, b[0] - a[0])));
  return { top: mixColor(a[1], b[1], t), mid: mixColor(a[2], b[2], t), glow: mixColor(a[3], b[3], t) };
}

export function drawSky(ctx, state) {
  const { top, mid, glow } = skyColors(state.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 30);
  grad.addColorStop(0, top); grad.addColorStop(0.72, mid); grad.addColorStop(1, glow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 30);

  // sun travels an arc; at the day's edges it sits low and large
  const dayT = (state.hour - 6) / 14;
  const sunX = lerp(150, 1130, dayT);
  const sunY = 292 - Math.sin(dayT * Math.PI) * 218;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,236,180,0.85)');
  halo.addColorStop(0.25, 'rgba(255,214,140,0.35)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  state.sunX = sunX;

  for (const cloud of state.clouds) drawCloud(ctx, cloud, state);
  drawHeadlands(ctx, state);
  for (const bird of state.birds) drawBird(ctx, bird, state.time);
}

function drawCloud(ctx, cloud, state) {
  const dark = state.weather.id === 'rain' ? 0.55 : 0.16;
  ctx.fillStyle = `rgba(255,255,255,${0.82 - dark * 0.5})`;
  const s = cloud.scale;
  ctx.beginPath();
  ctx.ellipse(cloud.x, cloud.y, 58 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(cloud.x - 38 * s, cloud.y + 6 * s, 38 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(cloud.x + 42 * s, cloud.y + 5 * s, 42 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(cloud.x + 4 * s, cloud.y - 12 * s, 36 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeadlands(ctx, state) {
  const dusk = state.hour > 17.5 || state.hour < 7.5;
  ctx.fillStyle = dusk ? 'rgba(52,58,96,0.75)' : 'rgba(74,116,140,0.65)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizon + 16);
  ctx.lineTo(0, 268); ctx.quadraticCurveTo(180, 216, 360, 262);
  ctx.quadraticCurveTo(520, 300, 700, VIEW.horizon + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = dusk ? 'rgba(64,66,108,0.8)' : 'rgba(92,138,158,0.7)';
  ctx.beginPath();
  ctx.moveTo(760, VIEW.horizon + 16);
  ctx.quadraticCurveTo(940, 238, 1090, 272);
  ctx.quadraticCurveTo(1200, 296, 1280, 282);
  ctx.lineTo(1280, VIEW.horizon + 16);
  ctx.closePath(); ctx.fill();
  // tiny lighthouse on the far point, lit at dusk
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(1058, 232, 13, 44);
  ctx.fillStyle = '#c9503c'; ctx.fillRect(1058, 244, 13, 8); ctx.fillRect(1056, 224, 17, 9);
  if (dusk) {
    const beam = ctx.createRadialGradient(1064, 228, 2, 1064, 228, 60);
    beam.addColorStop(0, 'rgba(255,224,150,0.9)'); beam.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = beam; ctx.fillRect(1004, 168, 120, 120);
  }
}

function drawBird(ctx, bird, time) {
  const flap = Math.sin(time * 9 + bird.phase) * 5;
  ctx.strokeStyle = 'rgba(30,48,66,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bird.x - 11, bird.y + flap);
  ctx.quadraticCurveTo(bird.x - 3, bird.y - 3, bird.x, bird.y);
  ctx.quadraticCurveTo(bird.x + 3, bird.y - 3, bird.x + 11, bird.y + flap);
  ctx.stroke();
}

export function waveY(x, time, weatherId) {
  const amp = weatherId === 'rain' ? 3.2 : weatherId === 'breeze' ? 2.4 : 1.4;
  return WATER_Y + Math.sin(x * 0.016 + time * 1.7) * amp + Math.sin(x * 0.004 - time * 0.8) * amp * 0.7;
}

export function drawWater(ctx, state) {
  const dusk = state.hour > 17.5 || state.hour < 7.5;
  const grad = ctx.createLinearGradient(0, WATER_Y - 16, 0, VIEW.h);
  if (dusk) { grad.addColorStop(0, '#3d6a8c'); grad.addColorStop(0.35, '#26506e'); grad.addColorStop(1, '#102f47'); }
  else { grad.addColorStop(0, '#57a8c4'); grad.addColorStop(0.35, '#2f7fa3'); grad.addColorStop(1, '#14455f'); }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, waveY(0, state.time, state.weather.id));
  for (let x = 0; x <= VIEW.w; x += 16) ctx.lineTo(x, waveY(x, state.time, state.weather.id));
  ctx.lineTo(VIEW.w, VIEW.h); ctx.lineTo(0, VIEW.h);
  ctx.closePath(); ctx.fill();

  // sun glitter path
  ctx.fillStyle = 'rgba(255,238,190,0.5)';
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 8 + ((i * 53) % 210);
    const spread = 26 + (gy - WATER_Y) * 0.55;
    const gx = (state.sunX || 640) + Math.sin(i * 12.9898 + Math.floor(state.time * 2.4)) * spread;
    const w = 8 + ((i * 29) % 26);
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(i * 3.7 + state.time * 2.4));
    ctx.fillRect(gx - w / 2, gy, w, 2.4);
  }
  ctx.globalAlpha = 1;

  // depth zone guides (subtle) so cast distance reads as a choice
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 9]);
  for (const zx of [640, 950]) {
    ctx.beginPath(); ctx.moveTo(zx, WATER_Y + 26); ctx.lineTo(zx - 30, VIEW.h - 60); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SHALLOWS', 480, VIEW.h - 26);
  ctx.fillText('MID-WATER', 800, VIEW.h - 26);
  ctx.fillText('DEEP CHANNEL', 1110, VIEW.h - 26);

  drawKelpAndRocks(ctx, state);
  for (const fish of state.ambientFish) {
    drawFishShadow(ctx, fish.x, fish.y + Math.sin(state.time + fish.phase) * 4,
      fish.size, fish.vx > 0 ? 1 : -1, state.time * 0.9 + fish.phase);
  }
  // light rays under the surface
  ctx.fillStyle = 'rgba(190,235,255,0.05)';
  for (let i = 0; i < 5; i++) {
    const rx = 380 + i * 210 + Math.sin(state.time * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y); ctx.lineTo(rx + 54, WATER_Y);
    ctx.lineTo(rx + 150, VIEW.h); ctx.lineTo(rx + 40, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  if (state.weather.id === 'rain') drawRain(ctx, state);
}

function drawKelpAndRocks(ctx, state) {
  ctx.strokeStyle = 'rgba(38,110,80,0.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const kelpSpots = state.spot === 1 ? [560, 640, 720, 800, 880] : [700, 790];
  for (const kx of kelpSpots) {
    for (let blade = -1; blade <= 1; blade++) {
      ctx.beginPath();
      ctx.moveTo(kx + blade * 14, VIEW.h - 8);
      ctx.quadraticCurveTo(kx + blade * 20 + Math.sin(state.time * 0.9 + kx) * 12, 620,
        kx + blade * 10 + Math.sin(state.time * 1.2 + kx + blade) * 20, 500 + Math.abs(blade) * 40);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(24,52,70,0.85)';
  for (const [rx, rw] of [[420, 90], [1020, 130], [1200, 80]]) {
    ctx.beginPath();
    ctx.ellipse(rx, VIEW.h - 6, rw, 34, 0, Math.PI, 0);
    ctx.fill();
  }
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(210,235,250,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const drop of state.rainDrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + 15);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,242,252,0.35)';
  for (let i = 0; i < 22; i++) {
    const rx = (i * 173 + Math.floor(state.time * 3) * 61) % VIEW.w;
    const ry = WATER_Y + 14 + ((i * 97) % 300);
    const rr = 3 + ((state.time * 26 + i * 7) % 9);
    ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawPierAndFisher(ctx, state) {
  // posts + deck
  ctx.fillStyle = '#5d4230';
  for (const px of [36, 130, 224, 292]) ctx.fillRect(px, PIER.deckY, 13, 300);
  ctx.fillStyle = 'rgba(20,50,70,0.35)';
  for (const px of [36, 130, 224, 292]) ctx.fillRect(px, WATER_Y + 40, 13, 260);
  ctx.fillStyle = '#8a6647';
  ctx.fillRect(-6, PIER.deckY - 12, PIER.deckRight + 26, 14);
  ctx.fillStyle = '#75553a';
  for (let x = 4; x < PIER.deckRight + 16; x += 42) ctx.fillRect(x, PIER.deckY - 12, 3, 14);
  ctx.fillStyle = 'rgba(255,220,170,0.25)';
  ctx.fillRect(-6, PIER.deckY - 12, PIER.deckRight + 26, 3);

  // bucket with the day's catch peeking out, tackle box, coiled rope
  ctx.fillStyle = '#b8503c';
  ctx.beginPath();
  ctx.moveTo(96, PIER.deckY - 12); ctx.lineTo(140, PIER.deckY - 12);
  ctx.lineTo(134, PIER.deckY - 44); ctx.lineTo(102, PIER.deckY - 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d96a52'; ctx.fillRect(100, PIER.deckY - 48, 36, 7);
  if (state.caughtToday > 0) {
    const tailWag = Math.sin(state.time * 6) * 0.16;
    ctx.save(); ctx.translate(118, PIER.deckY - 46); ctx.rotate(-0.7 + tailWag);
    ctx.fillStyle = '#7fb6c9';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -11); ctx.lineTo(-16, 0); ctx.lineTo(-20, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#3f6e5c'; ctx.fillRect(146, PIER.deckY - 34, 42, 22);
  ctx.fillStyle = '#2f5446'; ctx.fillRect(146, PIER.deckY - 34, 42, 6);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(272, PIER.deckY - 16, 22, 7, 0, 0, Math.PI * 2); ctx.stroke();

  drawLanternPost(ctx, state);
  drawFisher(ctx, state);
}

function drawLanternPost(ctx, state) {
  const tier = state.gearTier.lantern;
  ctx.fillStyle = '#4c3626';
  ctx.fillRect(52, PIER.deckY - 118, 7, 106);
  ctx.fillRect(52, PIER.deckY - 118, 34, 6);
  const lit = tier > 0 && (state.hour > 16.5 || state.hour < 8);
  if (lit) {
    const glow = ctx.createRadialGradient(82, PIER.deckY - 96, 3, 82, PIER.deckY - 96, tier > 1 ? 190 : 120);
    glow.addColorStop(0, 'rgba(255,205,120,0.75)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(82 - 200, PIER.deckY - 300, 400, 400);
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#d8cfb8';
  ctx.beginPath(); ctx.ellipse(82, PIER.deckY - 96, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 1.6;
  for (const off of [-8, 0, 8]) {
    ctx.beginPath(); ctx.ellipse(82, PIER.deckY - 96, Math.abs(off) + 3, 17, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#4c3626'; ctx.fillRect(74, PIER.deckY - 116, 16, 5);
}

function drawFisher(ctx, state) {
  const x = PIER.fisherX, deck = PIER.deckY - 12;
  const lean = state.fight ? state.fight.tension / 100 * -7
    : state.phase === 'charging' ? -state.power * 0.05 : Math.sin(state.time * 1.1) * 1.4;
  ctx.save();
  ctx.translate(x, deck); ctx.rotate(lean * Math.PI / 180);
  // legs + boots
  ctx.strokeStyle = '#33566e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-24, -7, 20, 7); ctx.fillRect(10, -7, 20, 7);
  // coat
  ctx.fillStyle = '#d96a3c';
  ctx.beginPath();
  ctx.moveTo(-17, -108); ctx.quadraticCurveTo(16, -116, 19, -100);
  ctx.lineTo(15, -46); ctx.quadraticCurveTo(0, -38, -15, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8502e'; ctx.fillRect(-15, -62, 32, 6);
  // arms reaching to the rod handle
  ctx.strokeStyle = '#c95f34'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -100); ctx.quadraticCurveTo(30, -92, 42, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -88); ctx.quadraticCurveTo(24, -80, 34, -72); ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(43, -84, 6, 0, Math.PI * 2); ctx.fill();
  // head, hat, scarf
  ctx.beginPath(); ctx.arc(3, -126, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath(); ctx.ellipse(3, -136, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -138, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#3f7f8c'; ctx.fillRect(-9, -114, 26, 9);
  ctx.restore();

  // rod, bending with the fight
  const tip = rodTip(state);
  ctx.strokeStyle = '#4c3626'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(PIER.handX - 26, PIER.handY + 18);
  ctx.quadraticCurveTo(PIER.handX + 62, PIER.handY - 62, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(PIER.handX - 26, PIER.handY + 16);
  ctx.quadraticCurveTo(PIER.handX + 62, PIER.handY - 64, tip.x, tip.y - 1);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#8c93a0';
  ctx.beginPath(); ctx.arc(PIER.handX + 2, PIER.handY + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565d68';
  ctx.beginPath(); ctx.arc(PIER.handX + 2, PIER.handY + 12, 3.4, 0, Math.PI * 2); ctx.fill();
}

// The line from rod tip to bobber (or to the hooked fish), sagging when slack.
export function drawLine(ctx, state, target, tension01) {
  const tip = rodTip(state);
  const sag = (1 - tension01) * 90;
  ctx.strokeStyle = tension01 > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,252,0.9)';
  ctx.lineWidth = tension01 > 0.5 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dipped) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#e84c3c';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fdf6ec';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#2c2c34'; ctx.fillRect(-1.4, -15, 2.8, 8);
  ctx.fillStyle = dipped ? '#ffe14d' : '#e84c3c';
  ctx.beginPath(); ctx.arc(0, -16, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    ctx.font = `800 ${f.size}px system-ui, sans-serif`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,32,48,0.75)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHookedFish(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const { x, y } = fight.fishPos;
  const nearSurface = y < WATER_Y + 90;
  if (nearSurface || fight.progress > 62) {
    drawFish(ctx, x, y, fight.fishSize, fight.species, fight.fishDir,
      state.time * 2.2, nearSurface ? 1 : 0.82);
  } else {
    drawFishShadow(ctx, x, y, fight.fishSize, fight.fishDir, state.time * 2.2);
  }
}
