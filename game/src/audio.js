// Tiny WebAudio synth: find chimes that climb with the streak, a soft thud
// for a wrong tap, and a little arpeggio when a painting is complete.
// No audio files, no network; created lazily on the first user gesture.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type, gainPeak) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function playFind(streak, secret) {
  const base = 523.25 * Math.pow(2, Math.min(streak, 10) / 12);
  tone(base, 0, 0.22, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.26, 'sine', 0.13);
  if (secret) {
    tone(base * 2, 0.14, 0.34, 'triangle', 0.14);
    tone(base * 2.5, 0.21, 0.4, 'sine', 0.1);
  }
}

export function playWrong() {
  tone(146.83, 0, 0.2, 'triangle', 0.16);
  tone(110, 0.05, 0.26, 'sine', 0.14);
}

export function playHint() {
  tone(880, 0, 0.18, 'sine', 0.08);
  tone(1174.66, 0.09, 0.24, 'sine', 0.08);
}

export function playComplete(stars) {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.slice(0, 3 + stars).forEach((freq, i) => tone(freq, i * 0.13, 0.42, 'triangle', 0.14));
}

export function playClick() {
  tone(659.25, 0, 0.09, 'sine', 0.07);
}
