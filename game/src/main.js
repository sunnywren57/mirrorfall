// MIRRORFALL: 12 Paintings, 180 Differences, 36 Secrets.
// A spot-the-difference gallery: twin painterly scenes side by side, 15
// measured differences per painting, found-rings on both panels, a remain
// counter that never lies, hint lens, magnifier, streaks and star ratings.

import { PAINTINGS, PAINT_W, PAINT_H, differencesFor, dailyPaintingIndex, dailySeedSalt } from './paintings.js';
import { drawPainting } from './painter.js';
import { spritesLoaded } from './characters.js';
import { playFind, playWrong, playHint, playComplete, playClick, toggleMute, isMuted } from './audio.js';

const W = 1280;
const H = 720;
const PANEL_Y = 86;
const LEFT_X = 22;
const RIGHT_X = W - 22 - PAINT_W;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

const state = {
  screen: 'menu', // menu | play | map
  mode: 'campaign', // campaign | daily | endless
  paintingIndex: 0,
  seedSalt: 0,
  differences: differencesFor(0),
  found: new Set(),
  hearts: 5,
  hints: 3,
  streak: 0,
  bestStreak: 0,
  score: 0,
  secondsLeft: PAINTINGS[0].seconds,
  paused: false,
  finished: null, // 'complete' | 'fail'
  toast: 'Tap a spot that differs between the twins.',
  toastAt: 0,
  hintDiff: null,
  hintUntil: 0,
  zoom: false,
  mouse: { x: W / 2, y: H / 2, inside: false },
  crosshair: { x: LEFT_X + 280, y: PANEL_Y + 215, active: false },
  wrongMarks: [],
  particles: [],
  ringPops: new Map(),
  shakeUntil: 0,
  endlessRound: 1,
  stars: loadStars(),
  startedAt: performance.now(),
};

let buttons = [];
let mapThumbs = null;
let lastFrame = performance.now();

function loadStars() {
  try {
    const raw = localStorage.getItem('mirrorfall-stars');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.from({ length: PAINTINGS.length }, (_, i) => parsed[i] || 0);
  } catch {
    return Array.from({ length: PAINTINGS.length }, () => 0);
  }
}

function saveStars() {
  try {
    localStorage.setItem('mirrorfall-stars', JSON.stringify(state.stars));
  } catch {
    // Private mode: stars simply live for this session.
  }
}

function painting() {
  return PAINTINGS[state.paintingIndex];
}

function remainCount() {
  return state.differences.length - state.found.size;
}

function secretFoundCount() {
  return state.differences.filter((d) => d.secret && state.found.has(d.id)).length;
}

function startPainting(index, mode, seedSalt = 0) {
  state.screen = 'play';
  state.mode = mode;
  state.paintingIndex = index;
  state.seedSalt = seedSalt;
  state.differences = differencesFor(index, seedSalt);
  state.found = new Set();
  state.hearts = 5;
  state.hints = 3;
  state.streak = 0;
  state.bestStreak = 0;
  state.score = 0;
  const shrink = mode === 'endless' ? Math.min(70, (state.endlessRound - 1) * 12) : 0;
  state.secondsLeft = Math.max(75, painting().seconds - shrink);
  state.paused = false;
  state.finished = null;
  state.hintDiff = null;
  state.wrongMarks = [];
  state.particles = [];
  state.ringPops = new Map();
  state.toast = `${painting().name}: find all 15 differences. 3 are golden secrets.`;
  announce(state.toast);
}

function announce(text) {
  statusLine.textContent = text;
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---- marking a difference ------------------------------------------------

function markAt(canvasX, canvasY, now) {
  if (state.screen !== 'play' || state.paused || state.finished) return;
  const panel = panelAt(canvasX, canvasY);
  if (!panel) return;
  const localX = canvasX - panel.x;
  const localY = canvasY - PANEL_Y;
  let best = null;
  let bestDist = Infinity;
  for (const diff of state.differences) {
    if (state.found.has(diff.id)) continue;
    const dist = Math.hypot(diff.x - localX, diff.y - localY);
    if (dist < bestDist) { bestDist = dist; best = diff; }
  }
  if (best && bestDist <= best.r + 12) {
    state.found.add(best.id);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = (best.secret ? 300 : 150) + state.streak * 25;
    state.score += gained;
    state.ringPops.set(best.id, now);
    state.toast = `${best.secret ? 'Golden secret! ' : ''}${best.label}  +${gained}`;
    if (state.hintDiff && state.hintDiff.id === best.id) state.hintDiff = null;
    burst(LEFT_X + best.x, PANEL_Y + best.y, best.secret);
    burst(RIGHT_X + best.x, PANEL_Y + best.y, best.secret);
    playFind(state.streak, best.secret);
    announce(`${state.toast}. ${remainCount()} remain.`);
    if (remainCount() === 0) finishPainting(true, now);
  } else {
    state.hearts -= 1;
    state.streak = 0;
    state.secondsLeft = Math.max(0, state.secondsLeft - 5);
    state.shakeUntil = now + 320;
    state.wrongMarks.push({ x: canvasX, y: canvasY, at: now });
    state.toast = `Not a difference. -5 seconds, ${state.hearts} hearts left.`;
    playWrong();
    announce(state.toast);
    if (state.hearts <= 0 || state.secondsLeft <= 0) finishPainting(false, now);
  }
}

function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PAINT_H) return null;
  if (x >= LEFT_X && x <= LEFT_X + PAINT_W) return { side: 0, x: LEFT_X };
  if (x >= RIGHT_X && x <= RIGHT_X + PAINT_W) return { side: 1, x: RIGHT_X };
  return null;
}

function burst(x, y, secret) {
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const speed = 42 + (i % 5) * 17;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 26,
      born: performance.now(),
      colour: secret ? '#ffd166' : ['#ffe29a', '#ff8ab0', '#7ee0d2'][i % 3],
    });
  }
}

function finishPainting(won, now) {
  state.finished = won ? 'complete' : 'fail';
  if (won) {
    const timeBonus = Math.round(state.secondsLeft) * 4;
    state.score += timeBonus;
    const stars = state.hearts >= 4 && state.hints >= 1 ? 3 : state.hearts >= 2 ? 2 : 1;
    state.earnedStars = stars;
    if (state.mode === 'campaign' && stars > state.stars[state.paintingIndex]) {
      state.stars[state.paintingIndex] = stars;
      saveStars();
    }
    state.toast = `Painting complete! Time bonus +${timeBonus}.`;
    playComplete(stars);
  } else {
    state.earnedStars = 0;
    state.toast = `${remainCount()} differences stayed hidden. The twins keep their secrets... for now.`;
  }
  announce(state.toast);
  void now;
}

function useHint(now) {
  if (state.screen !== 'play' || state.paused || state.finished) return;
  if (state.hints <= 0) {
    state.toast = 'No hint lenses left. Trust your eyes.';
    announce(state.toast);
    return;
  }
  const unfound = state.differences.filter((d) => !state.found.has(d.id));
  if (!unfound.length) return;
  state.hints -= 1;
  state.score = Math.max(0, state.score - 100);
  state.hintDiff = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintUntil = now + 3200;
  state.toast = `Hint lens: something differs inside the dashed circle. (${state.hints} left)`;
  playHint();
  announce(state.toast);
}

// ---- drawing -------------------------------------------------------------

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panelFrame(x, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  const frame = ctx.createLinearGradient(x, PANEL_Y, x + PAINT_W, PANEL_Y + PAINT_H);
  frame.addColorStop(0, '#8a6a34');
  frame.addColorStop(0.5, '#e8c87a');
  frame.addColorStop(1, '#7a5a2a');
  ctx.fillStyle = frame;
  roundRect(x - 9, PANEL_Y - 9, PAINT_W + 18, PAINT_H + 18, 14);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(58,40,14,0.85)';
  ctx.lineWidth = 2;
  roundRect(x - 9, PANEL_Y - 9, PAINT_W + 18, PAINT_H + 18, 14);
  ctx.stroke();
  void label;
}

function panelLabel(x, label) {
  ctx.fillStyle = 'rgba(24,16,44,0.82)';
  roundRect(x + PAINT_W / 2 - 62, PANEL_Y + PAINT_H - 30, 124, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + PAINT_W / 2, PANEL_Y + PAINT_H - 14);
}

function drawTwins(time, now) {
  const shake = now < state.shakeUntil ? Math.sin(now * 0.09) * 4 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  for (const [side, x, label] of [[0, LEFT_X, 'ORIGINAL'], [1, RIGHT_X, 'THE TWIN']]) {
    panelFrame(x, label); // gilt frame first: the painting hangs inside it
    ctx.save();
    ctx.translate(x, PANEL_Y);
    drawPainting(ctx, painting(), state.paintingIndex, state.differences, side, time);
    ctx.restore();
    panelLabel(x, label);
    drawFoundRings(x, now);
    if (state.hintDiff && now < state.hintUntil) drawHintRing(x, now);
  }
  ctx.restore();
}

function drawFoundRings(panelX, now) {
  for (const diff of state.differences) {
    if (!state.found.has(diff.id)) continue;
    const x = panelX + diff.x;
    const y = PANEL_Y + diff.y;
    const popAge = now - (state.ringPops.get(diff.id) || 0);
    const pop = popAge < 420 ? 1 + Math.sin((popAge / 420) * Math.PI) * 0.45 : 1;
    const r = Math.min(35, diff.r + 5) * pop;
    ctx.save();
    ctx.shadowColor = diff.secret ? 'rgba(255,209,102,0.95)' : 'rgba(255,120,160,0.8)';
    ctx.shadowBlur = 7;
    ctx.strokeStyle = diff.secret ? 'rgba(255,209,102,0.92)' : 'rgba(255,110,155,0.88)';
    ctx.lineWidth = 2.7;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,226,0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(x, y, r + 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // Check badge on the ring's shoulder.
    const bx = x + r * 0.72;
    const by = y - r * 0.72;
    ctx.fillStyle = diff.secret ? '#b8860b' : '#c94f6d';
    ctx.beginPath(); ctx.arc(bx, by, 8.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6e2'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 4.6, by + 0.4);
    ctx.lineTo(bx - 1.2, by + 4);
    ctx.lineTo(bx + 5, by - 4.2);
    ctx.stroke();
    if (diff.secret) drawStar(x, y - r - 13, 8, '#ffd166');
  }
}

function drawStar(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.46;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHintRing(panelX, now) {
  const diff = state.hintDiff;
  const pulse = 66 + Math.sin(now * 0.008) * 7;
  ctx.save();
  ctx.strokeStyle = 'rgba(126,224,210,0.95)';
  ctx.lineWidth = 3.4;
  ctx.setLineDash([11, 8]);
  ctx.lineDashOffset = -now * 0.03;
  ctx.beginPath();
  ctx.arc(panelX + diff.x, PANEL_Y + diff.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(126,224,210,0.10)';
  ctx.beginPath();
  ctx.arc(panelX + diff.x, PANEL_Y + diff.y, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(now) {
  // Top bar: title, painting, counter, clock, hearts, streak, score.
  const bar = ctx.createLinearGradient(0, 0, 0, 74);
  bar.addColorStop(0, 'rgba(34,22,64,0.96)');
  bar.addColorStop(1, 'rgba(24,16,48,0.92)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  ctx.fillRect(0, 73, W, 1.6);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('MIRRORFALL', 24, 34);
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 14.5px Georgia, serif';
  const modeLabel = state.mode === 'daily' ? 'Daily painting' : state.mode === 'endless' ? `Endless remix · round ${state.endlessRound}` : `Painting ${state.paintingIndex + 1} of 12`;
  ctx.fillText(`${painting().name}  ·  ${modeLabel}`, 24, 58);

  // The counter the whole game turns on.
  const found = state.found.size;
  const remain = remainCount();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,209,102,0.14)';
  roundRect(W / 2 - 196, 9, 392, 56, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 1.8;
  roundRect(W / 2 - 196, 9, 392, 56, 16);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 29px Georgia, serif';
  ctx.fillText(`FOUND ${found}/15   ·   ${remain} REMAIN`, W / 2, 47);

  // Clock with a draining bar; it blushes red under thirty seconds.
  const total = painting().seconds;
  const frac = Math.max(0, Math.min(1, state.secondsLeft / total));
  ctx.textAlign = 'left';
  ctx.fillStyle = state.secondsLeft < 30 ? '#ff8a8a' : '#ffe9b8';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText(formatClock(state.secondsLeft), 876, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(876, 46, 112, 9, 5);
  ctx.fill();
  ctx.fillStyle = state.secondsLeft < 30 ? '#ff5c6d' : '#7ee0d2';
  roundRect(876, 46, 112 * frac, 9, 5);
  ctx.fill();

  // Hearts.
  for (let i = 0; i < 5; i++) drawHeart(1018 + i * 27, 26, 10.5, i < state.hearts ? '#ff5c8a' : 'rgba(255,255,255,0.18)');
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 13.5px Georgia, serif';
  ctx.fillText('mistakes left', 1018, 58);

  // Streak flame and score.
  ctx.fillStyle = state.streak >= 3 ? '#ffb347' : '#cfc4ee';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(state.streak >= 2 ? `STREAK x${state.streak}` : `SCORE ${state.score}`, 1160, 34);
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 13.5px Georgia, serif';
  ctx.fillText(state.streak >= 2 ? `score ${state.score}` : `best streak x${state.bestStreak}`, 1160, 58);

  drawCentreMedallion(now);
  drawBottomBar(now);
}

function drawHeart(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.72, y - r * 1.25, x, y - r * 0.42);
  ctx.bezierCurveTo(x + r * 0.72, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.95);
  ctx.fill();
}

function drawCentreMedallion(now) {
  // Between the twins: the remain count again, big enough to read at a glance.
  const cx = W / 2;
  const cy = PANEL_Y + PAINT_H / 2;
  const pulse = 1 + Math.sin(now * 0.004) * 0.03;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(-14, -18, 6, 0, 0, 54);
  g.addColorStop(0, '#5a3e8e');
  g.addColorStop(1, '#2a1c52');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8c87a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,184,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(String(remainCount()), 0, 9);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('TO FIND', 0, 30);
  ctx.restore();
  // Golden secrets tally under the medallion.
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    drawStar(cx - 24 + i * 24, cy + 84, 10, i < secretFoundCount() ? '#ffd166' : 'rgba(255,255,255,0.22)');
  }
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText('secrets', cx, cy + 108);
}

function addButton(x, y, w, h, label, action, primary = false) {
  buttons.push({ x, y, w, h, label, action });
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) {
    g.addColorStop(0, hover ? '#ffd98a' : '#f2b84b');
    g.addColorStop(1, hover ? '#e8a83c' : '#c98a26');
  } else {
    g.addColorStop(0, hover ? 'rgba(110,86,170,0.95)' : 'rgba(74,56,128,0.92)');
    g.addColorStop(1, hover ? 'rgba(84,62,142,0.95)' : 'rgba(52,38,96,0.92)');
  }
  ctx.fillStyle = g;
  roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = primary ? 'rgba(120,78,18,0.8)' : 'rgba(232,200,122,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(x, y, w, h, h / 2);
  ctx.stroke();
  ctx.fillStyle = primary ? '#3a2808' : '#f2ead8';
  ctx.font = `700 ${h > 44 ? 19 : 15.5}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + (h > 44 ? 7 : 5.5));
}

function drawBottomBar(now) {
  const y = PANEL_Y + PAINT_H + 26;
  ctx.fillStyle = 'rgba(24,16,48,0.88)';
  roundRect(22, y, W - 44, 118, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,122,0.4)';
  ctx.lineWidth = 1.6;
  roundRect(22, y, W - 44, 118, 18);
  ctx.stroke();

  // Fifteen pips: pink when found, gold for the three secrets.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('DIFFERENCES', 44, y + 28);
  state.differences.forEach((diff, i) => {
    const px = 44 + i * 34;
    const py = y + 52;
    const isFound = state.found.has(diff.id);
    ctx.fillStyle = isFound ? (diff.secret ? '#ffd166' : '#ff5c8a') : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(px + 11, py, 11.5, 0, Math.PI * 2); ctx.fill();
    if (diff.secret && !isFound) drawStar(px + 11, py, 6.4, 'rgba(255,209,102,0.85)');
    if (isFound) {
      ctx.strokeStyle = '#fff6e2'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 0.6);
      ctx.lineTo(px + 9.6, py + 4.2);
      ctx.lineTo(px + 16.4, py - 4.4);
      ctx.stroke();
    }
  });
  ctx.fillStyle = '#fff3d6';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(state.toast, 44, y + 96);

  addButton(812, y + 18, 132, 40, `Hint lens (${state.hints})`, () => useHint(now));
  addButton(956, y + 18, 112, 40, state.zoom ? 'Zoom: on' : 'Zoom (Z)', () => { state.zoom = !state.zoom; });
  addButton(1080, y + 18, 76, 40, state.paused ? 'Resume' : 'Pause', () => { state.paused = !state.paused; });
  addButton(1166, y + 18, 70, 40, 'Map', () => { state.screen = 'map'; });
  ctx.fillStyle = '#a99ad6';
  ctx.font = '600 13.5px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Click either twin · Arrows + Enter mark · H hint · M mute', W - 44, y + 96);
  ctx.textAlign = 'left';
}

function drawParticles(now) {
  state.particles = state.particles.filter((p) => now - p.born < 760);
  for (const p of state.particles) {
    const age = (now - p.born) / 1000;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 130 * age * age;
    ctx.globalAlpha = Math.max(0, 1 - age / 0.76);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(x, y, 3.6 - age * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.at < 900);
  for (const mark of state.wrongMarks) {
    const age = (now - mark.at) / 900;
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = '#ff5c6d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const r = 13 + age * 7;
    ctx.beginPath();
    ctx.moveTo(mark.x - r, mark.y - r); ctx.lineTo(mark.x + r, mark.y + r);
    ctx.moveTo(mark.x + r, mark.y - r); ctx.lineTo(mark.x - r, mark.y + r);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawMagnifier() {
  if (!state.zoom || !state.mouse.inside || state.screen !== 'play') return;
  const { x, y } = state.mouse;
  if (!panelAt(x, y)) return;
  const r = 96;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(canvas, x - 58, y - 58, 116, 116, x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = '#e8c87a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,92,138,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y);
  ctx.moveTo(x, y - 13); ctx.lineTo(x, y + 13);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.72, y + r * 0.72);
  ctx.lineTo(x + r * 0.72 + 34, y + r * 0.72 + 34);
  ctx.stroke();
}

function drawCrosshair() {
  if (!state.crosshair.active || state.screen !== 'play') return;
  const { x, y } = state.crosshair;
  ctx.strokeStyle = '#7ee0d2';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 24, y); ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y); ctx.lineTo(x + 24, y);
  ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 24);
  ctx.stroke();
}

function overlayPanel(w, h) {
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.fillStyle = 'rgba(14,9,34,0.62)';
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(52,36,96,0.97)');
  g.addColorStop(1, 'rgba(30,20,64,0.97)');
  ctx.fillStyle = g;
  roundRect(x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = '#e8c87a';
  ctx.lineWidth = 2.6;
  roundRect(x, y, w, h, 24);
  ctx.stroke();
  return { x, y };
}

function drawMenu() {
  const { x, y } = overlayPanel(620, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 54px Georgia, serif';
  ctx.fillText('MIRRORFALL', W / 2, y + 78);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('12 Paintings · 180 Differences · 36 Secrets', W / 2, y + 114);
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Two near-identical paintings. Fifteen things quietly changed.', W / 2, y + 150);
  ctx.fillText('Tap either twin to ring a difference before the clock runs out.', W / 2, y + 176);
  const totalStars = state.stars.reduce((a, b) => a + b, 0);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(totalStars ? `Gallery stars earned: ${totalStars} of 36` : 'Earn up to 3 stars on every painting.', W / 2, y + 208);
  addButton(x + 150, y + 232, 320, 54, 'Play the gallery', () => startPainting(0, 'campaign'), true);
  addButton(x + 60, y + 302, 240, 48, 'Daily painting', () => startPainting(dailyPaintingIndex(), 'daily', dailySeedSalt()));
  addButton(x + 320, y + 302, 240, 48, 'Endless remix', () => { state.endlessRound = 1; startPainting(Math.floor(Math.random() * 12), 'endless', Math.floor(Math.random() * 999)); });
  addButton(x + 190, y + 364, 240, 48, 'Painting map', () => { state.screen = 'map'; });
  ctx.fillStyle = '#a99ad6';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText('Hint lens H · Magnifier Z · Pause P · Mute M', W / 2, y + 442);
}

function buildMapThumbs() {
  mapThumbs = PAINTINGS.map((p, i) => {
    const thumb = document.createElement('canvas');
    thumb.width = PAINT_W;
    thumb.height = PAINT_H;
    const tctx = thumb.getContext('2d');
    drawPainting(tctx, p, i, differencesFor(i), 0, 1.35);
    return thumb;
  });
}

function drawMap() {
  ctx.fillStyle = gradientBg();
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 36px Georgia, serif';
  ctx.fillText('THE GALLERY MAP', 36, 54);
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Twelve twin paintings, fifteen differences each. Later rooms hide them better and give you less time.', 36, 82);
  addButton(W - 196, 26, 160, 44, 'Back', () => { state.screen = state.found.size || state.finished ? 'play' : 'menu'; });
  if (!mapThumbs || (!mapThumbs.painterly && spritesLoaded())) {
    buildMapThumbs();
    mapThumbs.painterly = spritesLoaded();
  }
  PAINTINGS.forEach((p, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 30 + col * 312;
    const y = 104 + row * 202;
    const w = 292;
    const h = 186;
    const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = hover ? 20 : 10;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = hover ? '#e8c87a' : '#8a6a34';
    roundRect(x, y, w, h, 13);
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(x + 6, y + 6, w - 12, h - 48, 9);
    ctx.clip();
    ctx.drawImage(mapThumbs[i], x + 6, y + 6, w - 12, h - 48);
    ctx.restore();
    ctx.fillStyle = 'rgba(24,16,48,0.94)';
    roundRect(x + 6, y + h - 40, w - 12, 34, 9);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff3d6';
    ctx.font = '700 16.5px Georgia, serif';
    ctx.fillText(`${i + 1}. ${p.name}`, x + 16, y + h - 17);
    for (let s = 0; s < 3; s++) {
      drawStar(x + w - 76 + s * 26, y + h - 23, 10, s < state.stars[i] ? '#ffd166' : 'rgba(255,255,255,0.25)');
    }
    ctx.fillStyle = 'rgba(20,14,42,0.82)';
    roundRect(x + 12, y + 12, 148, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 12.5px Georgia, serif';
    ctx.fillText(`15 differences · ${formatClock(p.seconds)}`, x + 22, y + 27);
    buttons.push({ x, y, w, h, label: p.name, action: () => startPainting(i, 'campaign') });
  });
}

function gradientBg() {
  const g = ctx.createRadialGradient(W / 2, H * 0.32, 120, W / 2, H / 2, 880);
  g.addColorStop(0, '#3a2a6e');
  g.addColorStop(0.55, '#241847');
  g.addColorStop(1, '#140e2e');
  return g;
}

function drawEndOverlay() {
  const won = state.finished === 'complete';
  const { x, y } = overlayPanel(560, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd166' : '#ff8a8a';
  ctx.font = '800 42px Georgia, serif';
  ctx.fillText(won ? 'PAINTING COMPLETE!' : 'THE TWINS WIN THIS TIME', W / 2, y + 68);
  if (won) {
    for (let s = 0; s < 3; s++) {
      const sx = W / 2 - 64 + s * 64;
      drawStar(sx, y + 122, s === 1 ? 34 : 27, s < state.earnedStars ? '#ffd166' : 'rgba(255,255,255,0.22)');
    }
  }
  ctx.fillStyle = '#f2ead8';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(`${painting().name} · Found ${state.found.size}/15 · Secrets ${secretFoundCount()}/3`, W / 2, y + (won ? 182 : 122));
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 17.5px Georgia, serif';
  ctx.fillText(`Score ${state.score} · Best streak x${state.bestStreak} · Time left ${formatClock(state.secondsLeft)}`, W / 2, y + (won ? 214 : 154));
  ctx.fillText(state.toast, W / 2, y + (won ? 244 : 186));
  const by = y + 272;
  if (state.mode === 'endless' && won) {
    addButton(x + 40, by, 230, 52, 'Next remix', () => { state.endlessRound += 1; startPainting(Math.floor(Math.random() * 12), 'endless', Math.floor(Math.random() * 999)); }, true);
  } else if (state.paintingIndex < PAINTINGS.length - 1) {
    addButton(x + 40, by, 230, 52, won ? 'Next painting' : 'Try again', () => {
      if (won) startPainting(state.paintingIndex + 1, state.mode === 'daily' ? 'campaign' : state.mode);
      else startPainting(state.paintingIndex, state.mode, state.seedSalt);
    }, true);
  } else {
    addButton(x + 40, by, 230, 52, 'Play again', () => startPainting(state.paintingIndex, state.mode, state.seedSalt), true);
  }
  addButton(x + 290, by, 230, 52, 'Painting map', () => { state.screen = 'map'; });
}

function drawPause() {
  const { x, y } = overlayPanel(440, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText('PAUSED', W / 2, y + 72);
  ctx.fillStyle = '#cfc4ee';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(`${remainCount()} differences still hiding in ${painting().name}.`, W / 2, y + 110);
  addButton(x + 90, y + 140, 260, 52, 'Resume', () => { state.paused = false; }, true);
  addButton(x + 90, y + 208, 260, 48, 'Painting map', () => { state.screen = 'map'; state.paused = false; });
}

// ---- shot states (real renders for the dossier screenshots) --------------

function applyShotState() {
  if (!shot) return;
  const now = performance.now();
  if (shot === 'cover') {
    startPainting(11, 'campaign');
    state.differences.slice(0, 9).forEach((d, i) => {
      state.found.add(d.id);
      state.ringPops.set(d.id, now - 900 - i * 40);
    });
    state.streak = 5;
    state.bestStreak = 5;
    state.score = 2140;
    state.secondsLeft = 84;
    state.toast = 'The stair-beast changed colour  +275';
  } else if (shot === 'zoom') {
    startPainting(4, 'campaign');
    state.differences.slice(0, 6).forEach((d) => {
      state.found.add(d.id);
      state.ringPops.set(d.id, now - 900);
    });
    state.streak = 3;
    state.bestStreak = 4;
    state.score = 1325;
    state.secondsLeft = 126;
    state.zoom = true;
    const target = state.differences[8];
    state.mouse = { x: RIGHT_X + target.x, y: PANEL_Y + target.y, inside: true };
    state.toast = 'Magnifier on: compare the market umbrella.';
  } else if (shot === 'hint') {
    startPainting(0, 'campaign');
    state.differences.slice(0, 11).forEach((d) => {
      state.found.add(d.id);
      state.ringPops.set(d.id, now - 900);
    });
    state.streak = 6;
    state.bestStreak = 6;
    state.score = 2890;
    state.secondsLeft = 67;
    state.hints = 2;
    state.hintDiff = state.differences[13];
    state.hintUntil = now + 60000;
    state.toast = 'Hint lens: something differs inside the dashed circle. (2 left)';
  } else if (shot === 'map') {
    state.screen = 'map';
    state.stars = [3, 3, 2, 3, 2, 1, 0, 0, 0, 0, 0, 0];
  } else if (shot === 'complete') {
    startPainting(2, 'campaign');
    state.differences.forEach((d) => {
      state.found.add(d.id);
      state.ringPops.set(d.id, now - 900);
    });
    state.hearts = 4;
    state.hints = 2;
    state.bestStreak = 9;
    state.secondsLeft = 58;
    state.score = 3410;
    state.finished = 'complete';
    state.earnedStars = 3;
    state.toast = 'Painting complete! Time bonus +232.';
  }
}

// ---- frame loop ------------------------------------------------------------

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const time = shot ? 1.35 : now / 1000;
  buttons = [];

  if (state.screen === 'play' && !state.paused && !state.finished && !shot) {
    state.secondsLeft -= dt;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      finishPainting(false, now);
    }
  }

  ctx.fillStyle = gradientBg();
  ctx.fillRect(0, 0, W, H);
  // Gallery wall sparkles behind the frames.
  ctx.fillStyle = 'rgba(255,233,184,0.16)';
  for (let i = 0; i < 46; i++) {
    const x = ((i * 173) % W) + Math.sin(time + i) * 3;
    const y = ((i * 97) % H);
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }

  if (state.screen === 'map') {
    drawMap();
  } else {
    drawTwins(time, now);
    drawHud(now);
    drawParticles(now);
    drawCrosshair();
    drawMagnifier();
    if (state.screen === 'menu') drawMenu();
    else if (state.paused) drawPause();
    else if (state.finished) drawEndOverlay();
  }
  requestAnimationFrame(frame);
}

// ---- input -----------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  state.mouse = { x: p.x, y: p.y, inside: true };
});

canvas.addEventListener('pointerleave', () => {
  state.mouse.inside = false;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  state.mouse = { x: p.x, y: p.y, inside: true };
  state.crosshair.active = false;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      playClick();
      b.action();
      return;
    }
  }
  markAt(p.x, p.y, performance.now());
});

window.addEventListener('keydown', (event) => {
  const now = performance.now();
  const key = event.key.toLowerCase();
  if (key === 'm') {
    state.toast = toggleMute() ? 'Sound off.' : 'Sound on.';
    announce(state.toast);
    return;
  }
  if (state.screen === 'menu' && (key === 'enter' || key === ' ')) {
    startPainting(0, 'campaign');
    event.preventDefault();
    return;
  }
  if (state.screen !== 'play') return;
  const step = event.shiftKey ? 42 : 16;
  if (key.startsWith('arrow')) {
    state.crosshair.active = true;
    if (key === 'arrowleft') state.crosshair.x -= step;
    if (key === 'arrowright') state.crosshair.x += step;
    if (key === 'arrowup') state.crosshair.y -= step;
    if (key === 'arrowdown') state.crosshair.y += step;
    state.crosshair.x = Math.max(LEFT_X, Math.min(RIGHT_X + PAINT_W, state.crosshair.x));
    state.crosshair.y = Math.max(PANEL_Y, Math.min(PANEL_Y + PAINT_H, state.crosshair.y));
    event.preventDefault();
  } else if (key === 'enter' || key === ' ') {
    if (state.crosshair.active) markAt(state.crosshair.x, state.crosshair.y, now);
    event.preventDefault();
  } else if (key === 'h') {
    useHint(now);
  } else if (key === 'z') {
    state.zoom = !state.zoom;
    state.mouse = { x: state.crosshair.x, y: state.crosshair.y, inside: true };
  } else if (key === 'p' || key === 'escape') {
    state.paused = !state.paused;
  } else if (key === 'r') {
    startPainting(state.paintingIndex, state.mode, state.seedSalt);
  }
});

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}

window.addEventListener('resize', resize);
canvas.width = W;
canvas.height = H;
resize();
applyShotState();
announce('Mirrorfall. Twelve twin paintings, fifteen differences each. Press Enter or tap Play the gallery.');
requestAnimationFrame(frame);

// Exposed for the headless play-test: state checks without touching pixels.
window.__mirrorfall = { state, startPainting, markAt, remainCount, isMuted };
