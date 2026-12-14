// Lantern Tide — procedural fish drawing. Each species is drawn from its
// colours and pattern, so a Moonfin Koi never looks like a Pale Minnow.

// Draws a fish centred on (x, y), head pointing +x (flip mirrors it).
// size is body length in px; wiggle bends the tail, 0..1.
export function drawFish(ctx, x, y, size, species, flip = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const L = size, H = size * (species.id === 'eel' ? 0.16 : species.id === 'bream' ? 0.52 : 0.38);
  const bend = Math.sin(wiggle * Math.PI * 2) * size * 0.07;

  if (species.pattern === 'glow') {           // lantern glow halo
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(255,214,130,0.55)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.62, -H * 0.75 + bend, -L * 0.66, -H * 0.62 + bend);
  ctx.quadraticCurveTo(-L * 0.52, bend * 0.6, -L * 0.66, H * 0.62 + bend);
  ctx.quadraticCurveTo(-L * 0.62, H * 0.75 + bend, -L * 0.38, 0);
  ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.34, -H * 0.58, -L * 0.12, -H * 0.56, -L * 0.42, -H * 0.1 + bend * 0.4);
  ctx.quadraticCurveTo(-L * 0.46, bend * 0.4, -L * 0.42, H * 0.1 + bend * 0.4);
  ctx.bezierCurveTo(-L * 0.12, H * 0.56, L * 0.34, H * 0.58, L * 0.5, 0);
  ctx.fill();

  ctx.save();                                  // clip patterns to the body
  ctx.clip();
  drawPattern(ctx, L, H, species);
  ctx.restore();

  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -H * 0.44);
  ctx.quadraticCurveTo(L * 0.12, -H * 0.85, L * 0.3, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.12, -H * 0.34, -L * 0.05, -H * 0.44);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.12);
  ctx.quadraticCurveTo(L * 0.02, H * 0.52 + bend * 0.5, -L * 0.1, H * 0.4);
  ctx.quadraticCurveTo(L * 0.04, H * 0.14, L * 0.16, H * 0.12);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // gill curve, eye, mouth; whiskers for the Mudwhisker
  ctx.strokeStyle = 'rgba(20,40,55,0.35)'; ctx.lineWidth = Math.max(1, size * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.12, Math.max(1.6, size * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.16, Math.max(0.7, size * 0.018), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.5)';
  ctx.beginPath(); ctx.arc(L * 0.47, H * 0.06, size * 0.05, 0.4, 2.2); ctx.stroke();
  if (species.id === 'catfish') {
    ctx.lineWidth = Math.max(1.2, size * 0.025);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, H * 0.1 * s);
      ctx.quadraticCurveTo(L * 0.66, H * 0.34 * s, L * 0.6, H * 0.62 * s);
      ctx.stroke();
    }
  }
  if (species.pattern === 'glow') {            // lantern lure dots
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.3 - i * 0.2), H * 0.18, Math.max(1.4, size * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, L, H, species) {
  ctx.fillStyle = species.fin;
  if (species.pattern === 'bars') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) ctx.fillRect(L * (0.28 - i * 0.16), -H / 2, L * 0.07, H);
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha *= 0.7;
    ctx.fillRect(-L * 0.45, -H * 0.09, L * 0.95, H * 0.18);
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha *= 0.75;
    const spots = [[0.2,-0.2],[0.02,0.12],[-0.14,-0.14],[-0.3,0.08],[0.12,0.24],[-0.24,-0.28]];
    for (const [sx, sy] of spots) {
      ctx.beginPath(); ctx.arc(L * sx, H * sy, L * 0.045, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = species.fin; ctx.globalAlpha *= 0.9;
    const patches = [[0.22,-0.16,0.15],[-0.08,0.14,0.18],[-0.32,-0.1,0.12]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath(); ctx.ellipse(L * px, H * py, L * pr, H * pr * 1.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, L * 0.012);
    for (let row = -2; row <= 2; row++) for (let col = 0; col < 6; col++) {
      ctx.beginPath();
      ctx.arc(L * (0.32 - col * 0.13) + (row % 2) * L * 0.05, H * row * 0.2, L * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
}

// Dark silhouette used for fish still under the surface.
export function drawFishShadow(ctx, x, y, size, flip, wiggle) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(8,34,52,0.4)';
  const bend = Math.sin(wiggle * Math.PI * 2) * size * 0.08;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.quadraticCurveTo(0, -size * 0.3, -size * 0.4, bend * 0.4);
  ctx.lineTo(-size * 0.66, -size * 0.3 + bend);
  ctx.lineTo(-size * 0.56, bend);
  ctx.lineTo(-size * 0.66, size * 0.3 + bend);
  ctx.lineTo(-size * 0.4, bend * 0.4);
  ctx.quadraticCurveTo(0, size * 0.3, size * 0.5, 0);
  ctx.fill();
  ctx.restore();
}
