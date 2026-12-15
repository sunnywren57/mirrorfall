// MIRRORFALL painting catalogue: 12 twin paintings, 15 measured differences
// each (180 in all), 3 of them golden secrets per painting (36 in all).
// Every difference carries the exact centre its found-ring must sit on.

export const PAINT_W = 560;
export const PAINT_H = 430;

// The four neighbours who live in every painting. Head centre is
// (x, y - 84*scale); hat and scarf differences anchor to that point.
export const NEIGHBOURS = [
  { x: 118, y: 360, scale: 1.13, pose: 'run', cloth: '#c94f6d', cloth2: '#7a2e4a', hair: '#3a2418', skin: '#f2c49b', flip: 1 },
  { x: 302, y: 372, scale: 1.19, pose: 'carry', cloth: '#2e7f86', cloth2: '#17545e', hair: '#191410', skin: '#c98a5e', flip: 1 },
  { x: 386, y: 358, scale: 1.11, pose: 'reach', cloth: '#e0a83c', cloth2: '#9c6a1e', hair: '#5a3418', skin: '#f6d3ae', flip: -1 },
  { x: 496, y: 376, scale: 0.88, pose: 'jump', cloth: '#6a5acd', cloth2: '#40357f', hair: '#241a12', skin: '#e8b088', flip: -1 },
];

export const PAINTINGS = [
  { name: 'Door-Island Harbor', motif: 'harbor', sky: ['#1d2a5e', '#7a4a7e', '#e88a5a'], far: '#33406e', mid: '#4a3a5e', ground: '#2c3550', accent: '#ffb347', accent2: '#ff6b6b', water: '#1e4a6e', seconds: 240 },
  { name: 'Crystal Egg Market', motif: 'market', sky: ['#3a1e4e', '#9c3d54', '#f2a65a'], far: '#5e2e4a', mid: '#6e3a3a', ground: '#4a2c34', accent: '#ffd166', accent2: '#ef476f', water: '#5e3a4a', seconds: 230 },
  { name: 'Singing Crystal Forest', motif: 'forest', sky: ['#0e2a3a', '#1e5e5a', '#7ec8a9'], far: '#17403e', mid: '#1e5244', ground: '#14342c', accent: '#c8f2c8', accent2: '#ffd166', water: '#174a52', seconds: 225 },
  { name: 'Stair Fragment Square', motif: 'clock', sky: ['#2a3a6e', '#6a6ab0', '#f2c48d'], far: '#3e4470', mid: '#55486e', ground: '#38304e', accent: '#ffe29a', accent2: '#e86a92', water: '#2e4470', seconds: 215 },
  { name: 'Bubble Aquarium Cove', motif: 'cove', sky: ['#14607e', '#3aa6a0', '#f7e3a1'], far: '#1e6e7a', mid: '#2e7a6a', ground: '#e0c48d', accent: '#ff8a5c', accent2: '#ff5c7a', water: '#12809e', seconds: 210 },
  { name: 'Mushroom Roof Village', motif: 'snow', sky: ['#33477e', '#7a9cc4', '#f2d8c9'], far: '#5a7396', mid: '#6a7a94', ground: '#e8eef4', accent: '#ffb347', accent2: '#d94f6d', water: '#7aa6c4', seconds: 200 },
  { name: 'Key-Fish Oasis', motif: 'desert', sky: ['#7a2e4e', '#d96a4a', '#f7c873'], far: '#9c5a44', mid: '#b07a4a', ground: '#e3b878', accent: '#2e9e7a', accent2: '#c94f6d', water: '#2e9eb8', seconds: 195 },
  { name: 'Moon-Teacup Station', motif: 'station', sky: ['#26324e', '#4a5e7e', '#9ab0c4'], far: '#33405c', mid: '#3e4a5e', ground: '#2c3444', accent: '#ffd166', accent2: '#e86a5a', water: '#2e4a66', seconds: 185 },
  { name: 'Bubble Aquarium Festival', motif: 'balloon', sky: ['#2e4a8e', '#7a8ed0', '#f7d8a9'], far: '#4a5e96', mid: '#5e6a8e', ground: '#4a6a52', accent: '#ff6b8a', accent2: '#ffd166', water: '#3a6a9e', seconds: 180 },
  { name: 'Moth Library Garden', motif: 'garden', sky: ['#1e4a3e', '#4a8e6a', '#e8e3a9'], far: '#2e5e4a', mid: '#3a6e52', ground: '#2c5238', accent: '#ffd166', accent2: '#e88ab0', water: '#2e7a7a', seconds: 170 },
  { name: 'Door-Island Bay', motif: 'lighthouse', sky: ['#16264e', '#3a5e8e', '#e8a87a'], far: '#26365e', mid: '#34466a', ground: '#2a3450', accent: '#ffe29a', accent2: '#ff6b6b', water: '#1a4a74', seconds: 165 },
  { name: 'Mirrorfall Festival', motif: 'festival', sky: ['#241243', '#6a2e7e', '#ff9a62'], far: '#3a1e5e', mid: '#4e2a66', ground: '#331e4e', accent: '#ffd166', accent2: '#ff5c8a', water: '#2a2e6e', seconds: 150 },
];

// Deterministic seed so both panels, every replay and the daily painting agree.
export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const LANTERN_PAIRS = [['#ff5c5c', '#2ec4b6'], ['#ffd166', '#7a5af8'], ['#ff8ab0', '#3aa6ff'], ['#7ee08a', '#ff9a3c']];
const FLOWER_PAIRS = [['#ff5c8a', '#ffd166'], ['#b388ff', '#ff8a5c'], ['#ff6b6b', '#7ee0d2']];
const FLAG_PAIRS = [['#e94f6d', '#2e9eb8'], ['#f2a65a', '#6a5acd'], ['#2ec4b6', '#e94f6d']];

// The 15 difference anchors. x/y are the measured centre in painting space;
// the painter draws variant A on the left panel and variant B on the right,
// and the found-ring is centred on exactly this point on both panels.
function differenceTemplates(paintingIndex, seedSalt) {
  const rng = seededRandom(1000 + paintingIndex * 77 + seedSalt * 131);
  const j = (v, amt) => Math.round(v + (rng() - 0.5) * 2 * amt);
  const lp = LANTERN_PAIRS[paintingIndex % LANTERN_PAIRS.length];
  const fp = FLOWER_PAIRS[paintingIndex % FLOWER_PAIRS.length];
  const gp = FLAG_PAIRS[paintingIndex % FLAG_PAIRS.length];
  const runner = NEIGHBOURS[0];
  const carrier = NEIGHBOURS[1];
  const child = NEIGHBOURS[3];
  return [
    { kind: 'moon', x: j(74, 10), y: j(62, 8), r: 30, label: 'The door-beast shell door opened' },
    { kind: 'bird', x: j(196, 16), y: j(58, 8), r: 28, label: 'The key-fish monsters swam away' },
    { kind: 'lantern', x: j(318, 12), y: 96, r: 28, a: lp[0], b: lp[1], label: 'The moon-teacup monster changed colour' },
    { kind: 'flag', x: j(452, 10), y: j(84, 8), r: 30, a: gp[0], b: gp[1], label: 'The stair-beast changed colour' },
    { kind: 'window', x: j(150, 8), y: j(196, 8), r: 26, secret: true, label: 'A bubble window went dark' },
    { kind: 'cat', x: j(288, 14), y: j(168, 6), r: 30, label: 'Nokta the roof moth slipped away' },
    { kind: 'clock', x: j(420, 8), y: j(182, 8), r: 30, label: 'The crystal golem changed its song' },
    { kind: 'sign', x: j(64, 8), y: j(262, 10), r: 28, label: 'The mushroom sign symbol changed' },
    { kind: 'umbrella', x: j(196, 14), y: j(268, 8), r: 34, a: gp[1], b: gp[0], label: 'The giant leaf parasol changed colour' },
    { kind: 'smoke', x: j(492, 8), y: j(150, 10), r: 28, secret: true, label: 'Teapot steam curled the other way' },
    { kind: 'hat', x: runner.x + 28, y: Math.round(runner.y - 106 * runner.scale), r: 28, a: '#ffd166', b: '#2ec4b6', label: "Kipra's bell cap changed colour" },
    { kind: 'scarf', x: carrier.x + 4, y: Math.round(carrier.y - 142 * carrier.scale), r: 28, a: '#ff5c8a', b: '#2e7f86', label: "Brumbok's horn cap changed colour" },
    { kind: 'balloon', x: j(512, 8), y: j(246, 12), r: 30, a: '#ff5c7a', b: '#3aa6ff', label: "The jellyfish carrier changed colour" },
    { kind: 'flowers', x: j(384, 12), y: j(397, 4), r: 32, secret: true, a: fp[0], b: fp[1], label: 'The crystal sprouts changed colour' },
    { kind: 'duck', x: j(96, 16), y: j(406, 5), r: 30, label: 'Tumbara left the pond' },
  ].map((d, i) => ({ id: i, secret: !!d.secret, ...d, x: Math.max(34, Math.min(PAINT_W - 34, d.x)), y: Math.max(34, Math.min(PAINT_H - 26, d.y)) }));
}

export function differencesFor(paintingIndex, seedSalt = 0) {
  return differenceTemplates(paintingIndex, seedSalt);
}

export function dailyPaintingIndex(date = new Date()) {
  const key = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  return key % PAINTINGS.length;
}

export function dailySeedSalt(date = new Date()) {
  return date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
}
