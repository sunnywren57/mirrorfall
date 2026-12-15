// Invented floating objects of the monster world: door-islands, key-fish,
// moon-teacups, stair fragments, singing crystals and bubble aquariums.
import { shade } from './characters.js';

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function glowDot(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function doorIsland(ctx, x, y, s, open, colour) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glowDot(ctx, 0, -4, 44, 'rgba(255,220,160,0.55)');
  ctx.fillStyle = gradient(ctx, -30, 4, 30, 34, [[0, '#8a6a8e'], [1, '#46325e']]);
  ctx.beginPath();
  ctx.moveTo(-34, 2); ctx.quadraticCurveTo(0, 14, 34, 2);
  ctx.quadraticCurveTo(20, 26, 0, 38); ctx.quadraticCurveTo(-20, 26, -34, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 3, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a4e';
  ctx.beginPath();
  ctx.moveTo(-13, 4); ctx.lineTo(-13, -22); ctx.quadraticCurveTo(0, -36, 13, -22);
  ctx.lineTo(13, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = open
    ? gradient(ctx, 0, -30, 0, 4, [[0, '#fff3b0'], [1, '#ff9a3c']])
    : gradient(ctx, -11, -28, 11, 4, [[0, shade(colour, 40)], [1, shade(colour, -36)]]);
  ctx.beginPath();
  ctx.moveTo(-10, 3); ctx.lineTo(-10, -20); ctx.quadraticCurveTo(0, -32, 10, -20);
  ctx.lineTo(10, 3); ctx.closePath(); ctx.fill();
  if (!open) {
    ctx.strokeStyle = 'rgba(40,24,50,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, 3); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(6, -8, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,230,0.9)';
    ctx.beginPath(); ctx.arc(0, -14, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const [dx, c] of [[-24, '#7ee0d2'], [24, '#ff8ab0']]) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(dx, 2); ctx.lineTo(dx + 4, -10); ctx.lineTo(dx + 8, 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function keyFish(ctx, x, y, s, colour, time) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 3 + x) * 2); ctx.scale(s, s);
  glowDot(ctx, 0, 0, 26, 'rgba(255,220,150,0.45)');
  ctx.fillStyle = gradient(ctx, -16, -8, 18, 10, [[0, shade(colour, 55)], [1, shade(colour, -35)]]);
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, 0); ctx.lineTo(-26, -9); ctx.quadraticCurveTo(-21, 0, -26, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(colour, -30); ctx.fillRect(-29, -3, 6, 6);
  ctx.strokeStyle = shade(colour, -45); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(15, 0, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#241c38';
  ctx.beginPath(); ctx.arc(8, -2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.ellipse(-3, -4, 7, 2.6, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function moonTeacup(ctx, x, y, s, colour, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2 + x * 0.1) * 2.4);
  ctx.rotate(Math.sin(time * 1.8 + x) * 0.05);
  ctx.scale(s, s);
  glowDot(ctx, 0, 0, 34, 'rgba(255,220,160,0.6)');
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(0, 14, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = gradient(ctx, -18, -12, 18, 14, [[0, shade(colour, 58)], [1, shade(colour, -38)]]);
  ctx.beginPath();
  ctx.moveTo(-18, -10); ctx.quadraticCurveTo(-16, 12, 0, 13);
  ctx.quadraticCurveTo(16, 12, 18, -10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(colour, -30); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(21, 0, 7, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath(); ctx.ellipse(0, -10, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a8e';
  ctx.beginPath(); ctx.ellipse(0, -10, 14, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,200,0.95)';
  ctx.beginPath(); ctx.arc(-4, -11, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -16); ctx.quadraticCurveTo(-10, -24, -5, -30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -16); ctx.quadraticCurveTo(2, -24, 7, -30); ctx.stroke();
  ctx.restore();
}

export function stairFragment(ctx, x, y, s, colour, time) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 1.7 + x) * 2); ctx.scale(s, s);
  glowDot(ctx, 0, 0, 36, 'rgba(255,220,160,0.45)');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = gradient(ctx, -26 + i * 13, -16 + i * 10, -8 + i * 13, -4 + i * 10,
      [[0, '#9a7ab0'], [1, '#55406e']]);
    ctx.beginPath(); ctx.roundRect(-28 + i * 14, -18 + i * 11, 22, 9, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.35)';
    ctx.fillRect(-28 + i * 14, -18 + i * 11, 22, 2.6);
  }
  ctx.fillStyle = gradient(ctx, 8, -30, 30, 8, [[0, shade(colour, 48)], [1, shade(colour, -36)]]);
  ctx.beginPath();
  ctx.moveTo(10, -32); ctx.lineTo(32, -28); ctx.lineTo(28, 4);
  ctx.lineTo(19, -4); ctx.lineTo(12, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,0.95)';
  ctx.beginPath(); ctx.arc(21, -16, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function singingCrystals(ctx, x, y, s, variant, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glowDot(ctx, 0, 0, 40, 'rgba(180,220,255,0.55)');
  const cols = variant === 'a' ? ['#7ee0d2', '#b388ff', '#ffd166'] : ['#ff8ab0', '#3aa6ff', '#7ee08a'];
  const hs = variant === 'a' ? [30, 42, 26] : [24, 34, 44];
  cols.forEach((c, i) => {
    const dx = (i - 1) * 15;
    ctx.fillStyle = gradient(ctx, dx - 8, -hs[i], dx + 8, 16, [[0, shade(c, 62)], [1, shade(c, -34)]]);
    ctx.beginPath();
    ctx.moveTo(dx - 8, 16); ctx.lineTo(dx - 4, -hs[i] + 10); ctx.lineTo(dx, -hs[i]);
    ctx.lineTo(dx + 5, -hs[i] + 12); ctx.lineTo(dx + 8, 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(dx, -hs[i]); ctx.lineTo(dx + 2, 14); ctx.stroke();
  });
  ctx.fillStyle = '#4a3862';
  ctx.beginPath(); ctx.ellipse(0, 17, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,200,0.95)';
  ctx.font = 'bold 15px serif';
  ctx.fillText(variant === 'a' ? '♪' : '♫', -24, -30 + Math.sin(time * 3) * 2);
  ctx.fillText(variant === 'a' ? '♫' : '♪', 14, -40 + Math.cos(time * 2.6) * 2);
  ctx.restore();
}

export function bubbleOrb(ctx, x, y, s, colour, time) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 2.2) * 3); ctx.scale(s, s);
  glowDot(ctx, 0, 0, 36, 'rgba(200,230,255,0.55)');
  const g = ctx.createRadialGradient(-8, -10, 2, 0, 0, 26);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.45, shade(colour, 30));
  g.addColorStop(1, shade(colour, -40));
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(20,60,90,0.55)';
  ctx.beginPath(); ctx.ellipse(0, 8, 19, 13, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(-4, 6, 7, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-15, 2); ctx.lineTo(-15, 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e9e7a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(10, 16); ctx.quadraticCurveTo(6, 6, 11, -2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(-8, -11, 6, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
