// Living floating monster creatures of the monster world — the same sculpted
// 3D-animation sprite plates as the ground cast, never flat pasted icons.
// Each one bobs and sways on the shared clock, carries a warm moonlight glow,
// and casts a soft shadow onto the roofs/plaza below it, so it sits IN the
// scene. Both panels call with the same clock, so twins never drift apart.
import { spriteReady } from './characters.js';

function glowDot(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function hueDeg(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255; const g = ((n >> 8) & 255) / 255; const b = (n & 255) / 255;
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn;
  if (!d) return 0;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h * 60) + 360) % 360;
}

// Draw one floating creature centred on (x, y). height is its drawn height at
// scale 1. opts: hue (deg rotation for colour differences), alpha (depth),
// glow colour, phase for bob/sway.
function creature(ctx, name, x, y, s, height, time, opts = {}) {
  const bob = Math.sin(time * 2.1 + x * 0.045 + (opts.phase || 0)) * 3.2 * s;
  const sway = Math.sin(time * 1.6 + x * 0.03 + (opts.phase || 0)) * 0.035;
  const h = height * s;
  // Cast shadow far below, soft and offset with the moonlight direction;
  // it shrinks as the creature bobs up, tying height to the ground plane.
  const shadowY = y + h * 0.78;
  const sh = ctx.createRadialGradient(x + 12 * s, shadowY, 2, x + 12 * s, shadowY, h * 0.52);
  sh.addColorStop(0, 'rgba(12,8,28,0.34)');
  sh.addColorStop(1, 'rgba(12,8,28,0)');
  ctx.save();
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(x + 12 * s, shadowY, h * 0.52 * (1 - bob * 0.012), h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm pool of shared moonlight around the body.
  glowDot(ctx, x, y + bob, h * 0.72, opts.glow || 'rgba(255,214,150,0.34)');
  const img = spriteReady(name);
  if (img) {
    const w = h * (img.naturalWidth / img.naturalHeight);
    ctx.translate(x, y + bob);
    ctx.rotate(sway);
    if (opts.alpha) ctx.globalAlpha = opts.alpha;
    if (opts.hue) ctx.filter = `hue-rotate(${opts.hue}deg) saturate(1.15)`;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return { bob, h };
}

// Tortuga-door beast: mossy shell island with a tiny arched door.
export function doorIsland(ctx, x, y, s, open, colour, time = 0) {
  const { bob, h } = creature(ctx, 'float-door', x, y, s, 76, time, { phase: 1.3 });
  if (open) {
    // The shell door swings open: warm light spills from the doorway
    // (measured on the sprite at ~54% width, ~30% height).
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(time * 1.6 + x * 0.03 + 1.3) * 0.035);
    const dx = h * 0.055; const dy = -h * 0.20;
    glowDot(ctx, dx, dy, h * 0.34, 'rgba(255,214,120,0.85)');
    const g = ctx.createLinearGradient(dx, dy - h * 0.13, dx, dy + h * 0.13);
    g.addColorStop(0, '#fff6c0'); g.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(dx - h * 0.075, dy + h * 0.13);
    ctx.lineTo(dx - h * 0.075, dy - h * 0.05);
    ctx.quadraticCurveTo(dx, dy - h * 0.16, dx + h * 0.075, dy - h * 0.05);
    ctx.lineTo(dx + h * 0.075, dy + h * 0.13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// Golden key-fish monster, key teeth for a tail.
export function keyFish(ctx, x, y, s, colour, time) {
  const hue = colour === '#ffd166' ? 0 : hueDeg(colour) - 45;
  creature(ctx, 'float-keyfish', x, y, s, 64, time, { hue, phase: 2.1 });
}

// Moon-teacup monster on its crescent saucer, steam for hair.
export function moonTeacup(ctx, x, y, s, colour, time) {
  creature(ctx, 'float-cup', x, y, s, 82, time, { hue: hueDeg(colour) - 205, phase: 0.6 });
}

// Stair-centipede beast, stone steps for a body, banner on its back.
export function stairFragment(ctx, x, y, s, colour, time) {
  creature(ctx, 'float-stair', x, y, s, 92, time, { hue: hueDeg(colour) - 105, phase: 3.4 });
}

// Singing crystal golem sprite; variant b sings in another colour key.
export function singingCrystals(ctx, x, y, s, variant, time) {
  creature(ctx, 'float-crystal', x, y, s, 82, time, {
    hue: variant === 'b' ? 105 : 0,
    glow: 'rgba(170,220,255,0.36)',
    phase: 4.2,
  });
}

// Jellyfish bubble carrier holding its aquarium.
export function bubbleOrb(ctx, x, y, s, colour, time) {
  creature(ctx, 'float-jelly', x, y, s, 90, time, {
    hue: hueDeg(colour) - 205,
    glow: 'rgba(170,220,255,0.36)',
    phase: 5.0,
  });
}
