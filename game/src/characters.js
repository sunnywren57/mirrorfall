// The four neighbours: full-body figures caught mid-action, planted in the
// scene with contact shadows, shared warm rim light and a gentle idle sway.
// Both panels call this with the same clock, so the twins never drift apart.


// Painterly neighbour plates (generated illustration, magenta-keyed, local
// files only). The flat vector figures remain as a loading fallback.
const SPRITES = {};
for (const name of ['runner', 'carrier', 'reacher', 'child', 'cat', 'duck', 'float-door', 'float-keyfish', 'float-cup', 'float-stair', 'float-crystal', 'float-jelly']) {
  const img = new Image();
  img.src = new URL(`../assets/${name}.png`, import.meta.url).href;
  SPRITES[name] = img;
}
export function spritesLoaded() {
  return ['runner','carrier','reacher','child','cat','duck','float-door','float-keyfish','float-cup','float-stair','float-crystal','float-jelly'].every((n) => spriteReady(n));
}
export function spriteReady(name) {
  const img = SPRITES[name];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}
// pose -> [sprite, drawn height at scale 1, body-centre x fraction]
const POSE_SPRITE = {
  run: ['runner', 126, 0.52],
  carry: ['carrier', 142, 0.46],
  reach: ['reacher', 152, 0.5],
  jump: ['child', 126, 0.5],
};

function limb(ctx, x1, y1, x2, y2, x3, y3, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(x2, y2, x3, y3);
  ctx.stroke();
}

function shoe(ctx, x, y, flip, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x + 6 * flip, y, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 8 * flip, y - 2, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawNeighbour(ctx, person, time) {
  const sway = Math.sin(time * 2.1 + person.x * 0.05) * 1.6;
  const jumpLift = person.pose === 'jump' ? Math.abs(Math.sin(time * 2.6)) * 7 : 0;
  const plate = POSE_SPRITE[person.pose];
  const img = plate && spriteReady(plate[0]);
  if (img) {
    const h = plate[1] * person.scale;
    const w = h * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    ctx.translate(person.x, person.y - jumpLift);
    // Contact shadow planted under the feet, shared warm pool of light.
    const pool = ctx.createRadialGradient(0, 2, 2, 0, 2, 52 * person.scale);
    pool.addColorStop(0, 'rgba(255,205,130,0.28)');
    pool.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(0, 2, 52 * person.scale, 13 * person.scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,24,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 4 + jumpLift * 0.7, (34 - jumpLift) * person.scale, 7.5 * person.scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(time * 2.1 + person.x * 0.05) * 0.012);
    ctx.scale(person.flip, 1);
    ctx.drawImage(img, -w * plate[2], -h + 4, w, h);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(person.x, person.y - jumpLift);
  ctx.scale(person.scale * person.flip, person.scale);

  // Contact shadow: wide, soft, darkest under the planted foot.
  ctx.fillStyle = 'rgba(10,8,24,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 4 + jumpLift * 0.7, 30 - jumpLift, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,8,24,0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 5 + jumpLift * 0.7, 42 - jumpLift, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -38;
  const shoulderY = -70 + sway * 0.4;
  const lean = person.pose === 'run' ? 7 : person.pose === 'reach' ? -3 : 2;

  // Legs in stride / tiptoe / tucked, trousers shaded darker than the coat.
  if (person.pose === 'run') {
    limb(ctx, 0, hipY, -20, -20, -30, -2, 11, person.cloth2);
    limb(ctx, 0, hipY, 18, -24, 30, -12, 11, person.cloth2);
    shoe(ctx, -30, -1, -1, '#f4ead8');
    shoe(ctx, 30, -11, 1, '#f4ead8');
  } else if (person.pose === 'jump') {
    limb(ctx, 0, hipY, -16, -18, -10, -4, 11, person.cloth2);
    limb(ctx, 0, hipY, 16, -20, 24, -8, 11, person.cloth2);
    shoe(ctx, -10, -3, -1, '#ffd166');
    shoe(ctx, 24, -7, 1, '#ffd166');
  } else if (person.pose === 'reach') {
    limb(ctx, 0, hipY, -8, -18, -12, -1, 11, person.cloth2);
    limb(ctx, 0, hipY, 12, -20, 18, -6, 11, person.cloth2);
    shoe(ctx, -12, 0, -1, '#5a3418');
    shoe(ctx, 18, -5, 1, '#5a3418');
  } else {
    limb(ctx, 0, hipY, -14, -18, -20, -1, 12, person.cloth2);
    limb(ctx, 0, hipY, 14, -20, 22, -2, 12, person.cloth2);
    shoe(ctx, -20, 0, -1, '#3a2a1a');
    shoe(ctx, 22, -1, 1, '#3a2a1a');
  }

  // Coat: tapered, gradient-lit, with a flowing tail that catches the wind.
  const coat = ctx.createLinearGradient(-16, shoulderY, 18, hipY + 8);
  coat.addColorStop(0, person.cloth);
  coat.addColorStop(1, person.cloth2);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-13 + lean, shoulderY);
  ctx.quadraticCurveTo(0 + lean, shoulderY - 7, 14 + lean, shoulderY);
  ctx.quadraticCurveTo(17, hipY + 2, 12, hipY + 10);
  ctx.quadraticCurveTo(-2 - sway * 2, hipY + 16, -18 - sway * 2, hipY + 8);
  ctx.quadraticCurveTo(-15, shoulderY + 16, -13 + lean, shoulderY);
  ctx.fill();
  // Warm rim light on the lit edge, belt and buttons for the close look.
  ctx.strokeStyle = 'rgba(255,214,150,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14 + lean, shoulderY + 2);
  ctx.quadraticCurveTo(17, hipY, 12, hipY + 9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,14,30,0.55)';
  ctx.fillRect(-13, hipY - 3, 27, 5);
  ctx.fillStyle = '#ffe29a';
  ctx.beginPath(); ctx.arc(2 + lean, shoulderY + 14, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2 + lean, shoulderY + 23, 2.2, 0, Math.PI * 2); ctx.fill();

  // Arms doing something: pumping, carrying a crate, reaching, thrown up.
  const hand = (x, y) => {
    ctx.fillStyle = person.skin;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  };
  if (person.pose === 'run') {
    limb(ctx, 10 + lean, shoulderY + 5, 26, shoulderY + 18, 20, shoulderY + 32, 9, person.cloth);
    limb(ctx, -10 + lean, shoulderY + 5, -24, shoulderY + 20, -14, shoulderY + 34, 9, person.cloth2);
    hand(20, shoulderY + 33); hand(-14, shoulderY + 35);
  } else if (person.pose === 'carry') {
    limb(ctx, 11, shoulderY + 6, 24, shoulderY + 24, 18, shoulderY + 36, 9, person.cloth);
    limb(ctx, -11, shoulderY + 6, -22, shoulderY + 24, -14, shoulderY + 36, 9, person.cloth2);
    // Wooden crate of glowing lanterns, held against the chest.
    const crate = ctx.createLinearGradient(-20, shoulderY + 22, 20, shoulderY + 48);
    crate.addColorStop(0, '#a9713f'); crate.addColorStop(1, '#6e4525');
    ctx.fillStyle = crate;
    ctx.beginPath(); ctx.roundRect(-20, shoulderY + 22, 40, 27, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(58,34,16,0.8)'; ctx.lineWidth = 2;
    ctx.strokeRect(-20, shoulderY + 22, 40, 27);
    ctx.beginPath();
    ctx.moveTo(-20, shoulderY + 35); ctx.lineTo(20, shoulderY + 35);
    ctx.moveTo(0, shoulderY + 22); ctx.lineTo(0, shoulderY + 49);
    ctx.stroke();
    for (const [lx, lc] of [[-11, '#ffd166'], [2, '#ff8ab0'], [13, '#7ee0d2']]) {
      const glow = ctx.createRadialGradient(lx, shoulderY + 18, 1, lx, shoulderY + 18, 13);
      glow.addColorStop(0, lc); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, shoulderY + 18, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lc;
      ctx.beginPath(); ctx.ellipse(lx, shoulderY + 18, 5.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    hand(18, shoulderY + 37); hand(-14, shoulderY + 37);
  } else if (person.pose === 'reach') {
    limb(ctx, 10 + lean, shoulderY + 4, 26, shoulderY - 16, 34, shoulderY - 34, 9, person.cloth);
    limb(ctx, -10 + lean, shoulderY + 5, -22, shoulderY + 22, -16, shoulderY + 36, 9, person.cloth2);
    hand(34, shoulderY - 35); hand(-16, shoulderY + 37);
  } else {
    limb(ctx, 10, shoulderY + 4, 26, shoulderY - 14, 32, shoulderY - 30, 9, person.cloth);
    limb(ctx, -10, shoulderY + 4, -26, shoulderY - 12, -30, shoulderY - 28, 9, person.cloth2);
    hand(32, shoulderY - 31); hand(-30, shoulderY - 29);
  }

  // Head: skin gradient, hair with a swinging tail, a face that is enjoying it.
  const headX = lean + sway * 0.5;
  const headY = -84 + sway * 0.3;
  const skinGrad = ctx.createRadialGradient(headX - 5, headY - 6, 3, headX, headY, 17);
  skinGrad.addColorStop(0, person.skin);
  skinGrad.addColorStop(1, shade(person.skin, -28));
  ctx.fillStyle = skinGrad;
  ctx.beginPath(); ctx.arc(headX, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = person.hair;
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 4, 15.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(headX + 13, headY - 12, headX + 6, headY - 15);
  ctx.quadraticCurveTo(headX - 8, headY - 19, headX - 15, headY - 6);
  ctx.fill();
  // Ponytail / bun swinging behind the motion.
  ctx.beginPath();
  ctx.ellipse(headX - 16 - sway, headY - 2, 6, 11, 0.5 + sway * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1c14';
  ctx.beginPath(); ctx.arc(headX + 6, headY - 1, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(headX + 5, headY + 4, 5, 0.25, Math.PI * 0.72); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,130,0.4)';
  ctx.beginPath(); ctx.ellipse(headX + 10, headY + 4, 4, 2.6, 0, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

// Darken/lighten a #rrggbb colour by an amount per channel.
export function shade(hex, amount) {
  const clamp = (v) => Math.max(0, Math.min(255, v));
  let r; let g; let b;
  if (hex.startsWith('rgb')) {
    [r, g, b] = hex.match(/\d+/g).map(Number);
  } else {
    const n = parseInt(hex.slice(1), 16);
    r = n >> 16; g = (n >> 8) & 255; b = n & 255;
  }
  return `rgb(${clamp(r + amount)},${clamp(g + amount)},${clamp(b + amount)})`;
}
