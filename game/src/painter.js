// The twin-painting painter. One seeded scene is drawn twice; the only
// differences between the panels are the 15 measured variants from
// paintings.js, drawn last so each sits exactly on its anchor.

import { PAINT_W, PAINT_H, NEIGHBOURS, seededRandom } from './paintings.js';
import { drawNeighbour, shade, spriteReady } from './characters.js';
import { doorIsland, keyFish, moonTeacup, stairFragment, singingCrystals, bubbleOrb } from './objects.js';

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

function drawSky(ctx, painting, rng, time) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, PAINT_H, [[0, painting.sky[0]], [0.55, painting.sky[1]], [1, painting.sky[2]]]);
  ctx.fillRect(0, 0, PAINT_W, PAINT_H);
  // Stars / pollen sparkles, identical on both panels.
  for (let i = 0; i < 130; i++) {
    const x = rng() * PAINT_W;
    const y = rng() * 190;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 1.3));
    ctx.fillStyle = `rgba(255,246,214,${0.75 * tw})`;
    ctx.beginPath(); ctx.arc(x, y, rng() * 1.7 + 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // Layered clouds with lit undersides.
  for (let i = 0; i < 6; i++) {
    const x = 40 + rng() * 480;
    const y = 26 + rng() * 90;
    const w = 60 + rng() * 80;
    ctx.fillStyle = 'rgba(255,235,220,0.20)';
    for (const [dx, dy, r] of [[0, 0, 0.32], [-0.3, 4, 0.24], [0.3, 5, 0.26], [0.05, -8, 0.22]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * w, y + dy, w * r, w * r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,190,140,0.16)';
    ctx.beginPath(); ctx.ellipse(x, y + 9, w * 0.4, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFarLayer(ctx, painting, rng) {
  // Distant hills / rooftops silhouette with atmospheric haze.
  ctx.fillStyle = painting.far;
  ctx.beginPath();
  ctx.moveTo(0, 235);
  for (let x = 0; x <= PAINT_W; x += 40) ctx.lineTo(x, 205 - rng() * 55 - Math.sin(x * 0.02) * 14);
  ctx.lineTo(PAINT_W, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,190,0.10)';
  ctx.fillRect(0, 190, PAINT_W, 60);
  if (painting.motif === 'balloon' || painting.motif === 'festival') {
    for (let i = 0; i < 1; i++) {
      const x = 60 + rng() * 440;
      const y = 40 + rng() * 80;
      doorIsland(ctx, x, y, 0.42 + rng() * 0.22, i % 2 === 0, [painting.accent, painting.accent2, '#7ee0d2'][i % 3], 0);
    }
  }
  if (painting.motif === 'lighthouse') {
    // Striped lighthouse on the far headland, beam sweeping the bay.
    const x = 478; const y = 128;
    ctx.fillStyle = 'rgba(255,236,170,0.20)';
    ctx.beginPath(); ctx.moveTo(x + 8, y + 6); ctx.lineTo(PAINT_W, y - 26); ctx.lineTo(PAINT_W, y + 44); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f6d';
      ctx.fillRect(x - 9 + i * 0.8, y + 14 + i * 17, 18 - i * 1.6, 17);
    }
    glowDot(ctx, x, y + 6, 26, 'rgba(255,226,154,0.9)');
    ctx.fillStyle = '#2c2440'; ctx.fillRect(x - 8, y - 2, 16, 14);
    ctx.fillStyle = '#ffe29a'; ctx.fillRect(x - 5, y + 1, 10, 8);
  }
  if (painting.motif === 'desert') {
    for (const x of [70, 470]) drawPalm(ctx, x, 258, 1.1);
  }
  if (painting.motif === 'forest' || painting.motif === 'garden') {
    for (let i = 0; i < 9; i++) drawPine(ctx, 26 + i * 64 + rng() * 18, 262, 0.9 + rng() * 0.5, painting.mid);
  }
}

function drawPine(ctx, x, baseY, s, colour) {
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(x - 3 * s, baseY - 16 * s, 6 * s, 16 * s);
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s;
    const y = baseY - 14 * s - i * 24 * s;
    ctx.fillStyle = shade(colour.startsWith('#') ? colour : '#2e5e4a', i * 12 - 8);
    ctx.beginPath();
    ctx.moveTo(x - w, y); ctx.lineTo(x, y - 34 * s); ctx.lineTo(x + w, y);
    ctx.quadraticCurveTo(x, y - 8 * s, x - w, y);
    ctx.fill();
  }
}

function drawPalm(ctx, x, baseY, s) {
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x + 8 * s, baseY - 44 * s, x + 20 * s, baseY - 72 * s); ctx.stroke();
  ctx.strokeStyle = '#2e8e5e'; ctx.lineWidth = 5 * s;
  for (let i = 0; i < 6; i++) {
    const a = -0.4 - i * 0.5;
    ctx.beginPath();
    ctx.moveTo(x + 20 * s, baseY - 72 * s);
    ctx.quadraticCurveTo(x + 20 * s + Math.cos(a) * 34 * s, baseY - 72 * s + Math.sin(a) * 22 * s - 8,
      x + 20 * s + Math.cos(a) * 52 * s, baseY - 72 * s + Math.sin(a) * 34 * s + 12);
    ctx.stroke();
  }
}

function drawBalloonShape(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r * 1.25);
  g.addColorStop(0, shade(colour, 55)); g.addColorStop(1, shade(colour, -35));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.4, r * 0.96, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,30,50,0.7)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y + r * 0.85); ctx.lineTo(x - 4, y + r + 9);
  ctx.moveTo(x + r * 0.4, y + r * 0.85); ctx.lineTo(x + 4, y + r + 9);
  ctx.stroke();
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 5, y + r + 9, 10, 7);
}

function drawHouses(ctx, painting, rng, time) {
  // A row of storybook houses: the anchors for window, cat, clock, smoke.
  // Walls take each painting's own palette, so no two rooms share a street.
  const houses = [
    { x: 18, w: 118, h: 118, wall: shade(painting.mid, 34) },
    { x: 142, w: 132, h: 142, wall: shade(painting.far, 46) },
    { x: 282, w: 124, h: 126, wall: shade(painting.accent2, -52) },
    { x: 414, w: 128, h: 150, wall: shade(painting.mid, 8) },
  ];
  for (const house of houses) {
    const top = 300 - house.h;
    // Sculpted diorama wall: rounded corners, lit face, shaded side return.
    ctx.fillStyle = 'rgba(12,8,28,0.35)';
    ctx.beginPath(); ctx.ellipse(house.x + house.w / 2, 302, house.w * 0.56, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = gradient(ctx, house.x, top, house.x + house.w, 300,
      [[0, shade(house.wall, 38)], [0.72, shade(house.wall, 4)], [1, shade(house.wall, -42)]]);
    ctx.beginPath(); ctx.roundRect(house.x, top, house.w, house.h, 14); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,200,0.20)';
    ctx.beginPath(); ctx.roundRect(house.x + 5, top + 5, house.w - 10, 12, 6); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,30,0.28)';
    ctx.beginPath(); ctx.roundRect(house.x + house.w - 20, top + 8, 15, house.h - 12, 7); ctx.fill();
    // Roof with shingle rows and a snow / moss cap by motif.
    ctx.fillStyle = shade(painting.mid, -18);
    ctx.beginPath();
    ctx.moveTo(house.x - 10, top + 4);
    ctx.lineTo(house.x + house.w / 2, top - 42);
    ctx.lineTo(house.x + house.w + 10, top + 4);
    ctx.closePath(); ctx.fill();
    // Mushroom-cap roof spots: this is a monster village, not a human street.
    ctx.fillStyle = 'rgba(255,240,210,0.5)';
    for (const [fx, fy, fr] of [[0.3, -16, 7], [0.55, -28, 9], [0.74, -13, 6]]) {
      ctx.beginPath(); ctx.ellipse(house.x + house.w * fx, top + fy, fr, fr * 0.55, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,224,180,0.28)';
    ctx.beginPath();
    ctx.moveTo(house.x - 10, top + 4); ctx.lineTo(house.x + house.w / 2, top - 42);
    ctx.lineTo(house.x + house.w / 2, top - 34); ctx.lineTo(house.x - 2, top + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,30,0.30)';
    ctx.fillRect(house.x - 6, top + 2, house.w + 12, 9);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(house.x - 10 + i * 12, top + 4 - i * 9);
      ctx.lineTo(house.x + house.w + 10 - i * 12, top + 4 - i * 9);
      ctx.stroke();
    }
    if (painting.motif === 'snow') {
      ctx.fillStyle = 'rgba(245,250,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(house.x - 8, top + 2);
      ctx.lineTo(house.x + house.w / 2, top - 42);
      ctx.lineTo(house.x + house.w + 8, top + 2);
      ctx.quadraticCurveTo(house.x + house.w / 2, top - 12, house.x - 8, top + 2);
      ctx.fill();
    }
    // Chimney (smoke difference curls from the right-hand one).
    ctx.fillStyle = '#6e4a44';
    ctx.fillRect(house.x + house.w - 30, top - 34, 15, 30);
    ctx.fillStyle = '#8a5f57';
    ctx.fillRect(house.x + house.w - 33, top - 38, 21, 7);
    // Lit windows with mullions and flower boxes.
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = house.x + 16 + col * ((house.w - 32) / 2) - 11;
        const wy = top + 24 + row * 46;
        const lit = rng() > 0.3;
        ctx.fillStyle = '#2c2440';
        ctx.beginPath(); ctx.roundRect(wx - 2, wy - 2, 26, 34, 8); ctx.fill();
        ctx.fillStyle = lit ? gradient(ctx, wx, wy, wx, wy + 30, [[0, '#ffe9a8'], [1, '#f2a65a']]) : '#33405e';
        ctx.beginPath(); ctx.roundRect(wx, wy, 22, 30, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(44,36,64,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 11, wy); ctx.lineTo(wx + 11, wy + 30);
        ctx.moveTo(wx, wy + 15); ctx.lineTo(wx + 22, wy + 15);
        ctx.stroke();
        ctx.fillStyle = painting.accent2;
        for (let f = 0; f < 4; f++) {
          ctx.beginPath(); ctx.arc(wx + 3 + f * 6, wy + 33, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    // Arched door with a glowing fanlight.
    const dx = house.x + house.w / 2 - 14;
    ctx.fillStyle = '#3e2a3a';
    ctx.beginPath();
    ctx.moveTo(dx, 300); ctx.lineTo(dx, 262);
    ctx.quadraticCurveTo(dx + 14, 248, dx + 28, 262);
    ctx.lineTo(dx + 28, 300); ctx.closePath(); ctx.fill();
    glowDot(ctx, dx + 14, 260, 15, 'rgba(255,214,130,0.55)');
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(dx + 21, 282, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Clock tower rising behind the right houses (clock difference on its face).
  const tx = 420;
  ctx.fillStyle = gradient(ctx, tx - 24, 96, tx + 24, 300, [[0, '#7a6a9e'], [1, '#4a3e66']]);
  ctx.fillRect(tx - 24, 128, 48, 172);
  ctx.fillStyle = '#3a2e5e';
  ctx.beginPath(); ctx.moveTo(tx - 30, 130); ctx.lineTo(tx, 82); ctx.lineTo(tx + 30, 130); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2c2440'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(tx, 82); ctx.lineTo(tx, 58); ctx.stroke();
  // Flag pole on the tower (flag difference flies from it).
  ctx.strokeStyle = '#241c38'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(452, 118); ctx.lineTo(452, 62); ctx.stroke();
  void time;
}

function drawGround(ctx, painting, rng, time) {
  ctx.fillStyle = gradient(ctx, 0, 296, 0, PAINT_H, [[0, shade(painting.ground, 18)], [1, shade(painting.ground, -34)]]);
  ctx.fillRect(0, 296, PAINT_W, PAINT_H - 296);
  // Sculpted plaza cobbles in perspective rows, each with a lit top edge.
  for (let row = 0; row < 7; row++) {
    const y = 308 + row * 18;
    const w = 34 + row * 9;
    for (let x = -20 + (row % 2) * w * 0.5; x < PAINT_W + w; x += w) {
      ctx.fillStyle = row % 2 ? 'rgba(255,240,210,0.07)' : 'rgba(12,10,34,0.13)';
      ctx.beginPath(); ctx.ellipse(x + w / 2, y, w * 0.46, 6 + row * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,238,205,0.13)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x + w / 2, y - 1.5, w * 0.4, 4.6 + row, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
  }
  for (let i = 0; i < 55; i++) {
    const x = rng() * PAINT_W;
    const y = 302 + rng() * 122;
    ctx.strokeStyle = `rgba(255,240,210,${0.05 + rng() * 0.09})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 9, y - 3, x + 19, y);
    ctx.stroke();
  }
  // Pond in the lower-left (duck difference paddles here) with reflections.
  const pond = ctx.createRadialGradient(96, 404, 6, 96, 406, 92);
  pond.addColorStop(0, shade(painting.water, 42));
  pond.addColorStop(1, shade(painting.water, -26));
  ctx.fillStyle = pond;
  ctx.beginPath(); ctx.ellipse(96, 406, 94, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,190,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 394 + i * 6;
    const wob = Math.sin(time * 2 + i * 2.2) * 5;
    ctx.beginPath();
    ctx.moveTo(38 + i * 9 + wob, y);
    ctx.quadraticCurveTo(96, y - 4, 154 - i * 9 + wob, y);
    ctx.stroke();
  }
  if (painting.motif === 'harbor' || painting.motif === 'cove' || painting.motif === 'lighthouse') {
    // Little boat bobbing at the right edge, sail catching the light.
    const bx = 486; const by = 392 + Math.sin(time * 1.8) * 2.4;
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath();
    ctx.moveTo(bx - 36, by); ctx.lineTo(bx + 38, by); ctx.lineTo(bx + 26, by + 17); ctx.lineTo(bx - 24, by + 17);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 52); ctx.stroke();
    ctx.fillStyle = gradient(ctx, bx, by - 52, bx + 30, by, [[0, '#fff4dc'], [1, '#e8c9a0']]);
    ctx.beginPath();
    ctx.moveTo(bx + 3, by - 50); ctx.quadraticCurveTo(bx + 32, by - 26, bx + 3, by - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = painting.accent2;
    ctx.beginPath();
    ctx.moveTo(bx - 3, by - 44); ctx.quadraticCurveTo(bx - 26, by - 24, bx - 3, by - 6);
    ctx.closePath(); ctx.fill();
  }
  if (painting.motif === 'station') {
    // Platform edge and rails glinting in the rain.
    ctx.fillStyle = '#454f63'; ctx.fillRect(0, 384, PAINT_W, 10);
    ctx.strokeStyle = 'rgba(220,232,245,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 404); ctx.lineTo(PAINT_W, 404); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 418); ctx.lineTo(PAINT_W, 418); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,214,240,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 70; i++) {
      const x = rng() * PAINT_W; const y = rng() * 300;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13); ctx.stroke();
    }
  }
  if (painting.motif === 'snow') {
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(rng() * PAINT_W, rng() * PAINT_H, rng() * 2.2 + 0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawFestoon(ctx, painting, time) {
  // Strings of invented floating objects sagging across the monster square:
  // moon-teacups, key-fish, bubble aquariums and singing crystals.
  for (const [y0, sag, count] of [[66, 44, 5], [118, 36, 4]]) {
    ctx.strokeStyle = 'rgba(24,18,40,0.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, y0);
    ctx.quadraticCurveTo(PAINT_W / 2, y0 + sag * 2, PAINT_W + 6, y0 - 8);
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = -6 + (PAINT_W + 12) * t;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * (y0 - 8);
      const colour = [painting.accent, painting.accent2, '#7ee0d2', '#b388ff'][i % 4];
      const kind = (i + (y0 > 100 ? 1 : 0)) % 4;
      if (kind === 0) moonTeacup(ctx, x, y + 16, y0 > 100 ? 0.3 : 0.38, colour, time + i);
      else if (kind === 1) keyFish(ctx, x, y + 14, y0 > 100 ? 0.36 : 0.46, colour, time + i);
      else if (kind === 2) bubbleOrb(ctx, x, y + 16, y0 > 100 ? 0.28 : 0.36, colour, time + i);
      else singingCrystals(ctx, x, y + 16, y0 > 100 ? 0.3 : 0.38, i % 2 ? 'a' : 'b', time + i);
    }
  }
}

function drawStallsAndTrees(ctx, painting, rng) {
  // Market stall left of centre (umbrella difference shades it).
  const sx = 196; const sy = 300;
  ctx.fillStyle = '#5e3a2a'; ctx.fillRect(sx - 44, sy - 26, 88, 26);
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(sx - 48, sy - 32, 96, 9);
  for (let i = 0; i < 7; i++) {
    const colour = [painting.accent, painting.accent2, '#7ee08a', '#ffd166'][i % 4];
    ctx.fillStyle = gradient(ctx, sx - 40 + i * 13, sy - 44, sx - 28 + i * 13, sy - 30,
      [[0, shade(colour, 40)], [1, shade(colour, -26)]]);
    ctx.beginPath(); ctx.arc(sx - 34 + i * 13, sy - 38, 7.5, 0, Math.PI * 2); ctx.fill();
  }
  // Round trees framing the square, fruit dots in the canopy.
  for (const [x, s] of [[36, 1.05], [528, 0.95], [352, 0.7]]) {
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 306); ctx.quadraticCurveTo(x + 6 * s, 268, x - 2 * s, 238); ctx.stroke();
    for (const [dx, dy, r] of [[0, -66, 36], [-26, -46, 27], [26, -48, 28], [0, -38, 30]]) {
      const g = ctx.createRadialGradient(x + dx * s - 8, 306 + dy * s - 10, 4, x + dx * s, 306 + dy * s, r * s);
      g.addColorStop(0, shade(painting.mid, 52));
      g.addColorStop(1, shade(painting.mid, -22));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + dx * s, 306 + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = painting.accent;
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * 62 * s, 252 + (rng() - 0.5) * 52 * s, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flower bed along the bottom centre (flowers difference blooms here).
  ctx.fillStyle = 'rgba(24,16,34,0.4)';
  ctx.beginPath(); ctx.ellipse(384, 406, 100, 16, 0, 0, Math.PI * 2); ctx.fill();
}

// ---- the 15 measured variants -------------------------------------------

function drawDifference(ctx, diff, side, painting, time) {
  const { x, y } = diff;
  const variant = side === 0 ? 'a' : 'b';
  ctx.save();
  switch (diff.kind) {
    case 'moon': {
      doorIsland(ctx, x, y, 1.05, variant === 'b', '#2e9eb8');
      break;
    }
    case 'bird': {
      if (variant === 'a') { keyFish(ctx, x, y, 1, '#ffd166', time); keyFish(ctx, x + 38, y + 14, 0.68, '#7ee0d2', time + 1); keyFish(ctx, x - 38, y + 16, 0.6, '#ff8ab0', time + 2); }
      break;
    }
    case 'lantern': {
      ctx.strokeStyle = 'rgba(24,18,40,0.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 16); ctx.stroke();
      moonTeacup(ctx, x, y, 1.05, variant === 'a' ? diff.a : diff.b, time);
      break;
    }
    case 'flag': {
      stairFragment(ctx, x, y, 1.05, variant === 'a' ? diff.a : diff.b, time);
      break;
    }
    case 'window': {
      ctx.fillStyle = '#2c2440';
      ctx.beginPath(); ctx.roundRect(x - 14, y - 19, 28, 38, 9); ctx.fill();
      if (variant === 'a') {
        ctx.fillStyle = gradient(ctx, x, y - 17, x, y + 17, [[0, '#fff0b0'], [1, '#f28a4a']]);
        glowDot(ctx, x, y, 30, 'rgba(255,205,120,0.55)');
      } else {
        ctx.fillStyle = gradient(ctx, x, y - 17, x, y + 17, [[0, '#2e3c5c'], [1, '#1c2742']]);
      }
      ctx.beginPath(); ctx.roundRect(x - 11, y - 16, 22, 32, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(44,36,64,0.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 16);
      ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y);
      ctx.stroke();
      if (variant === 'a') { // tiny silhouette reading by the light
        ctx.fillStyle = 'rgba(70,38,44,0.85)';
        ctx.beginPath(); ctx.arc(x + 4, y + 2, 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + 4, y + 11, 6, 6, 0, Math.PI, 0); ctx.fill();
      }
      break;
    }
    case 'cat': {
      const catImg = variant === 'a' ? spriteReady('cat') : null;
      if (catImg) {
        ctx.strokeStyle = 'rgba(20,14,34,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 36, y + 19); ctx.lineTo(x + 36, y + 19); ctx.stroke();
        ctx.fillStyle = 'rgba(10,8,24,0.35)';
        ctx.beginPath(); ctx.ellipse(x, y + 19, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
        const ch = 94; const cw = ch * (catImg.naturalWidth / catImg.naturalHeight);
        ctx.drawImage(catImg, x - cw / 2, y + 19 - ch, cw, ch);
      } else if (variant === 'a') {
        // Roof line the cat sits on, tail curled, eyes half closed.
        ctx.strokeStyle = 'rgba(20,14,34,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 34, y + 17); ctx.lineTo(x + 34, y + 17); ctx.stroke();
        ctx.fillStyle = '#241c30';
        ctx.beginPath(); ctx.ellipse(x, y + 6, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 13, y - 6, 10, 0, Math.PI * 2); ctx.fill();
        for (const dx of [6, 19]) {
          ctx.beginPath();
          ctx.moveTo(x + dx - 4, y - 13); ctx.lineTo(x + dx, y - 22); ctx.lineTo(x + dx + 5, y - 12);
          ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = '#241c30'; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x - 15, y + 12);
        ctx.quadraticCurveTo(x - 30, y + 8, x - 27, y - 8 + Math.sin(time * 2.4) * 2.4);
        ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 9, y - 6); ctx.lineTo(x + 13, y - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 17, y - 6); ctx.lineTo(x + 21, y - 6); ctx.stroke();
        ctx.fillStyle = '#ff8ab0';
        ctx.beginPath(); ctx.arc(x + 22, y - 2, 1.9, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'clock': {
      singingCrystals(ctx, x, y + 8, 0.92, variant, time);
      break;
    }
    case 'sign': {
      ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 3.5, y - 6, 7, 52);
      const board = gradient(ctx, x - 26, y - 30, x + 26, y + 2, [[0, '#a9713f'], [1, '#6e4525']]);
      ctx.fillStyle = board;
      ctx.beginPath();
      ctx.moveTo(x - 27, y - 30); ctx.lineTo(x + 16, y - 30); ctx.lineTo(x + 28, y - 15);
      ctx.lineTo(x + 16, y); ctx.lineTo(x - 27, y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(58,34,16,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#fff2d4';
      if (variant === 'a') { // painted star
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 10.5 : 4.6;
          const px = x - 3 + Math.cos(a) * r;
          const py = y - 15 + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      } else { // painted moon
        ctx.beginPath(); ctx.arc(x - 3, y - 15, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a5a33';
        ctx.beginPath(); ctx.arc(x + 2, y - 18, 8.6, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'umbrella': {
      const colour = variant === 'a' ? diff.a : diff.b;
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y + 46); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a0 = Math.PI + (i / 6) * Math.PI;
        const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
        ctx.fillStyle = i % 2 ? shade(colour, -30) : gradient(ctx, x, y - 34, x, y + 6, [[0, shade(colour, 52)], [1, colour]]);
        ctx.beginPath();
        ctx.moveTo(x, y - 30);
        ctx.quadraticCurveTo(x + Math.cos(a0) * 52, y - 30 + Math.sin(a0) * 30, x + Math.cos(a0) * 54, y + 4);
        ctx.quadraticCurveTo(x + Math.cos((a0 + a1) / 2) * 46, y - 6, x + Math.cos(a1) * 54, y + 4);
        ctx.quadraticCurveTo(x + Math.cos(a1) * 52, y - 30 + Math.sin(a1) * 30, x, y - 30);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(20,60,30,0.55)'; ctx.lineWidth = 2;
      for (const dx of [-36, -18, 0, 18, 36]) { ctx.beginPath(); ctx.moveTo(x, y - 28); ctx.quadraticCurveTo(x + dx * 0.7, y - 16, x + dx * 1.35, y + 2); ctx.stroke(); }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x, y - 33, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'smoke': {
      const dir = variant === 'a' ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const px = x + dir * i * 11 + Math.sin(time * 1.6 + i * 1.4) * 2.4;
        const py = y - i * 13;
        const r = 8 + i * 3.4;
        const g = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, r);
        g.addColorStop(0, 'rgba(245,242,250,0.88)');
        g.addColorStop(1, 'rgba(200,196,220,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'hat': {
      // Knit bobble cap sitting on the runner's head, recoloured per twin.
      const colour = variant === 'a' ? diff.a : diff.b;
      ctx.fillStyle = gradient(ctx, x - 17, y - 20, x + 17, y + 10, [[0, shade(colour, 52)], [1, shade(colour, -36)]]);
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 8);
      ctx.quadraticCurveTo(x - 17, y - 16, x, y - 19);
      ctx.quadraticCurveTo(x + 17, y - 16, x + 16, y + 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,20,40,0.28)'; ctx.lineWidth = 2;
      for (const dx of [-10, -4, 3, 10]) {
        ctx.beginPath(); ctx.moveTo(x + dx, y - 15 + Math.abs(dx) * 0.5); ctx.lineTo(x + dx, y + 6); ctx.stroke();
      }
      ctx.fillStyle = shade(colour, -18);
      ctx.beginPath(); ctx.roundRect(x - 17, y + 5, 34, 8, 4); ctx.fill();
      ctx.fillStyle = gradient(ctx, x - 7, y - 30, x + 7, y - 16, [[0, shade(colour, 66)], [1, shade(colour, -10)]]);
      ctx.beginPath(); ctx.arc(x, y - 23, 7.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'scarf': {
      // The carrier's flat cap, recoloured per twin, brim over the brow.
      const colour = variant === 'a' ? diff.a : diff.b;
      ctx.fillStyle = gradient(ctx, x - 20, y - 14, x + 20, y + 8, [[0, shade(colour, 50)], [1, shade(colour, -38)]]);
      ctx.beginPath();
      ctx.moveTo(x - 19, y + 4);
      ctx.quadraticCurveTo(x - 18, y - 13, x + 2, y - 14);
      ctx.quadraticCurveTo(x + 20, y - 12, x + 19, y + 3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(colour, -30);
      ctx.beginPath(); ctx.ellipse(x + 15, y + 5, 13, 4.6, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(colour, 30);
      ctx.beginPath(); ctx.arc(x + 1, y - 14, 3.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'balloon': {
      ctx.strokeStyle = 'rgba(40,30,50,0.75)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 46); ctx.quadraticCurveTo(x - 14, y + 58, 515, 284); ctx.stroke();
      bubbleOrb(ctx, x, y, 1.05, variant === 'a' ? diff.a : diff.b, time);
      break;
    }
    case 'flowers': {
      const colour = variant === 'a' ? diff.a : diff.b;
      const rng = seededRandom(4242);
      for (let i = 0; i < 26; i++) {
        const fx = x - 78 + rng() * 156;
        const fy = y - 8 + rng() * 17;
        ctx.strokeStyle = '#2e7a4a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx, fy + 8); ctx.lineTo(fx, fy); ctx.stroke();
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.fillStyle = gradient(ctx, fx, fy - 6, fx, fy + 6, [[0, shade(colour, 46)], [1, shade(colour, -26)]]);
          ctx.beginPath();
          ctx.moveTo(fx, fy - 9); ctx.lineTo(fx + 4.6, fy + 3); ctx.lineTo(fx - 4.6, fy + 3); ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#fff2b0';
        ctx.beginPath(); ctx.arc(fx, fy, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'duck': {
      const duckImg = variant === 'a' ? spriteReady('duck') : null;
      if (duckImg) {
        const bob = Math.sin(time * 2.6) * 1.8;
        ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y + 13, 42, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
        const dw = 96; const dh = dw * (duckImg.naturalHeight / duckImg.naturalWidth);
        ctx.drawImage(duckImg, x - dw / 2, y + 17 - dh + bob, dw, dh);
      } else if (variant === 'a') {
        const bob = Math.sin(time * 2.6) * 1.8;
        ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y + 11, 30, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
        const body = gradient(ctx, x - 22, y - 8, x + 22, y + 12, [[0, '#fff6e2'], [1, '#d9c9a8']]);
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(x, y + 2 + bob, 23, 13, -0.06, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = shade('#e8dcc0', -18);
        ctx.beginPath(); ctx.ellipse(x - 4, y + bob, 14, 8, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6e2';
        ctx.beginPath(); ctx.arc(x + 19, y - 10 + bob, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f28a2e';
        ctx.beginPath();
        ctx.moveTo(x + 27, y - 11 + bob); ctx.lineTo(x + 39, y - 7 + bob); ctx.lineTo(x + 27, y - 4 + bob);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2a1c14';
        ctx.beginPath(); ctx.arc(x + 21, y - 12 + bob, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 21, y - 2 + bob); ctx.quadraticCurveTo(x - 30, y - 10 + bob, x - 27, y - 14 + bob); ctx.stroke();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// Draw one panel: base scene, neighbours, then this side's 15 variants.
export function drawPainting(ctx, painting, paintingIndex, differences, side, time) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PAINT_W, PAINT_H); ctx.clip();
  const rng = seededRandom(7000 + paintingIndex * 913);
  drawSky(ctx, painting, rng, time);
  drawFarLayer(ctx, painting, rng);
  drawHouses(ctx, painting, rng, time);
  drawGround(ctx, painting, rng, time);
  drawStallsAndTrees(ctx, painting, rng);
  drawFestoon(ctx, painting, time);
  for (const person of NEIGHBOURS) drawNeighbour(ctx, person, time);
  for (const diff of differences) drawDifference(ctx, diff, side, painting, time);
  // Diorama finish: soft sheen and a gentle vignette.
  const sheen = seededRandom(31337 + paintingIndex);
  for (let i = 0; i < 38; i++) {
    const x = sheen() * PAINT_W;
    const y = sheen() * PAINT_H;
    ctx.strokeStyle = sheen() > 0.45 ? `rgba(255,244,220,${0.03 + sheen() * 0.06})` : `rgba(24,16,48,${0.03 + sheen() * 0.05})`;
    ctx.lineWidth = 3 + sheen() * 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 4, x + 34, y + 2);
    ctx.stroke();
  }
  // Atmospheric depth: haze band over the rooftops, dark foreground
  // foliage framing the lower corners so the monsters sit in a stage.
  const haze = gradient(ctx, 0, 150, 0, 310, [[0, 'rgba(255,220,190,0)'], [0.55, 'rgba(255,220,190,0.10)'], [1, 'rgba(255,220,190,0)']]);
  ctx.fillStyle = haze; ctx.fillRect(0, 150, PAINT_W, 160);
  for (const [fx, flip] of [[0, 1], [PAINT_W, -1]]) {
    ctx.fillStyle = 'rgba(14,10,32,0.55)';
    for (const [dx, dy, r] of [[6, 428, 46], [38, 436, 34], [2, 392, 26]]) {
      ctx.beginPath(); ctx.ellipse(fx + flip * dx, dy, r, r * 0.62, flip * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,214,150,0.16)';
    ctx.beginPath(); ctx.ellipse(fx + flip * 20, 404, 30, 9, flip * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  const vignette = ctx.createRadialGradient(PAINT_W / 2, PAINT_H / 2, PAINT_H * 0.42, PAINT_W / 2, PAINT_H / 2, PAINT_W * 0.72);
  vignette.addColorStop(0, 'rgba(16,10,34,0)');
  vignette.addColorStop(1, 'rgba(16,10,34,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PAINT_W, PAINT_H);
  ctx.restore();
}
