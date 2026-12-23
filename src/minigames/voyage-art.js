/**
 * Le Grand Voyage — the five landscapes, drawn by code with the palette of the project.
 * A stage = a fixed sky (180 × 320) + strips that tile (parallax). Every strip is painted
 * once, off-screen ; buildStage() is called little by little during the countdown.
 */
import { drawSprite } from '../core/renderer.js';
import { mulberry32 } from '../game/rng.js';
import { paintedSprite, pixelSprite } from './common.js';

const W = 180;
const H = 320;
const TAU = Math.PI * 2;
const INK = '#2e1d26';

const rect = (cx, c, x, y, w, h) => {
  cx.fillStyle = c;
  cx.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Filled ellipse, row by row (no anti-aliasing). */
function blob(cx, c, x, y, rx, ry) {
  cx.fillStyle = c;
  for (let j = -ry; j <= ry; j++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.5))));
    if (half > 0) cx.fillRect(Math.round(x) - half, Math.round(y) + j, half * 2, 1);
  }
}

/** Bands of colours with a dithered passage. stops = [[y, colour], …] */
function sky(cx, stops, bottom = H) {
  stops.forEach(([y, c], i) => {
    const end = i + 1 < stops.length ? stops[i + 1][0] : bottom;
    rect(cx, c, 0, y, W, end - y);
    if (!i) return;
    cx.fillStyle = c;
    for (let x = 0; x < W; x += 4) {
      cx.fillRect(x, y - 7, 1, 1);
      cx.fillRect(x + 2, y - 5, 1, 1);
      cx.fillRect(x, y - 3, 1, 1);
      cx.fillRect(x + 2, y - 3, 1, 1);
      cx.fillRect(x + 1, y - 1, 1, 1);
      cx.fillRect(x + 3, y - 1, 1, 1);
      cx.fillRect(x, y - 1, 1, 1);
    }
  });
}

/** Tileable outline: sum of sines [[turns, amplitude, phase], …] over the width w. */
const outline = (w, base, waves) => (x) => Math.round(base + waves.reduce((s, [k, a, p = 0]) => s + a * Math.sin((TAU * k * x) / w + p), 0));

/** Ground under the outline f: a light edge, the base, and tufts. */
function land(cx, w, h, f, { edge, base, dark, seed = 1, tufts = 60 }) {
  for (let x = 0; x < w; x++) {
    rect(cx, base, x, f(x), 1, h - f(x));
    rect(cx, edge, x, f(x), 1, 2);
  }
  if (!dark) return;
  const r = mulberry32(seed);
  for (let i = 0; i < tufts; i++) {
    const x = Math.floor(r() * (w - 6));
    const y = f(x) + 5 + Math.floor(r() * Math.max(1, h - f(x) - 12));
    if (y < h - 4) rect(cx, r() < 0.5 ? dark : edge, x, y, 2 + Math.floor(r() * 4), 1);
  }
}

/** Draws at x and at x ± w: the shape crosses the seam of the strip. */
function wrap(w, x, draw) {
  draw(x);
  if (x < 40) draw(x + w);
  if (x > w - 40) draw(x - w);
}

// -- shapes (x = middle, y = foot) -------------------------------------------------

function tree(cx, x, y, r, [light, base, dark]) {
  rect(cx, '#66402c', x - 1, y - r, 3, r + 1);
  blob(cx, dark, x, y - r - 3, r, r - 1);
  blob(cx, base, x - 1, y - r - 4, r - 2, r - 3);
  blob(cx, light, x - Math.round(r / 3), y - r - Math.round(r / 2) - 2, Math.max(2, Math.round(r / 2.6)), Math.max(1, Math.round(r / 4)));
}

function poplar(cx, x, y, h, [light, base, dark]) {
  rect(cx, '#66402c', x - 1, y - 4, 2, 5);
  blob(cx, dark, x, y - 3 - h / 2, 5, Math.round(h / 2));
  blob(cx, base, x - 1, y - 4 - h / 2, 3, Math.round(h / 2) - 2);
  rect(cx, light, x - 3, y - h * 0.75, 2, Math.round(h * 0.3));
}

function fir(cx, x, y, h, [light, base, dark]) {
  rect(cx, '#66402c', x - 1, y - 3, 2, 4);
  for (let j = 0; j < h; j++) {
    const half = Math.max(1, Math.round((((j % 7) / 7) * 0.45 + j / h) * h * 0.24));
    rect(cx, dark, x - half, y - 3 - h + j, half * 2, 1);
    rect(cx, j % 7 < 2 ? light : base, x - half, y - 3 - h + j, half, 1);
  }
}

function house(cx, x, y, w, h, roof, roofD) {
  rect(cx, INK, x - 1, y - h - 1, w + 2, h + 1);
  rect(cx, '#fff6e6', x, y - h, w, h);
  rect(cx, '#ecd29b', x + w - 3, y - h, 3, h);
  for (let j = 0; j < 7; j++) rect(cx, j === 6 ? roofD : roof, x - 3 + (6 - j), y - h - 7 + j, w + 6 - (6 - j) * 2, 1);
  rect(cx, '#66402c', x + 3, y - 6, 4, 6);
  rect(cx, '#4a95d1', x + w - 7, y - h + 3, 3, 3);
}

function steeple(cx, x, y) {
  rect(cx, '#c3b8b5', x - 3, y - 20, 7, 20);
  rect(cx, '#8c8088', x + 2, y - 20, 2, 20);
  rect(cx, INK, x - 1, y - 16, 2, 4);
  for (let j = 0; j < 12; j++) rect(cx, j % 3 ? '#6b51a6' : '#3f2c6c', x - Math.round(j / 3), y - 32 + j, 1 + Math.round(j / 3) * 2, 1);
}

function haystack(cx, x, y) {
  blob(cx, '#c89e5e', x, y - 5, 9, 6);
  blob(cx, '#ffd37a', x - 1, y - 6, 7, 5);
  rect(cx, '#f9e8bd', x - 5, y - 9, 5, 1);
  rect(cx, '#c89e5e', x - 6, y - 5, 11, 1);
}

function cloud(cx, x, y, s, [light, shade]) {
  blob(cx, shade, x, y + 2, 13 * s, 4 * s);
  blob(cx, light, x - 5 * s, y, 8 * s, 4 * s);
  blob(cx, light, x + 4 * s, y - 2 * s, 7 * s, 5 * s);
  blob(cx, light, x, y + 1, 12 * s, 3 * s);
}

function reeds(cx, x, y, n, [light, dark], seed) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const h = 10 + Math.floor(r() * 14);
    const a = x + i * 3 + Math.floor(r() * 2);
    rect(cx, i % 2 ? light : dark, a, y - h, 1, h + 2);
    if (r() < 0.4) rect(cx, '#66402c', a - 1, y - h - 4, 2, 5);
  }
}

function boat(cx, x, y, sail) {
  for (let j = 0; j < 14; j++) {
    rect(cx, sail, x + 1, y - 17 + j, 1 + Math.floor(j * 0.65), 1);
    rect(cx, '#fff6e6', x - 1 - Math.floor(j * 0.4), y - 16 + j, 1 + Math.floor(j * 0.4), 1);
  }
  rect(cx, '#66402c', x, y - 18, 1, 16);
  rect(cx, '#841d3a', x - 8, y - 3, 17, 2);
  rect(cx, '#c62f3f', x - 7, y - 1, 15, 2);
}

function lighthouse(cx, x, y) {
  blob(cx, '#8c8088', x, y, 15, 5);
  blob(cx, '#c3b8b5', x - 2, y - 2, 11, 3);
  for (let j = 0; j < 30; j++) {
    const half = 3 + Math.floor(j / 12);
    rect(cx, Math.floor(j / 6) % 2 ? '#fff6e6' : '#f2584e', x - half, y - 34 + j, half * 2, 1);
    rect(cx, Math.floor(j / 6) % 2 ? '#ecd29b' : '#c62f3f', x + half - 2, y - 34 + j, 2, 1);
  }
  rect(cx, INK, x - 4, y - 35, 8, 1);
  rect(cx, '#ffd84f', x - 2, y - 40, 4, 5);
  rect(cx, '#841d3a', x - 3, y - 42, 6, 2);
}

/** Snowy mountain ridge from a list of peaks (tileable). */
function peaks(cx, w, h, list, { rock, shade, snow, snowD }) {
  const top = new Array(w).fill(h);
  const sun = new Array(w).fill(true);
  for (const [px, py, slope] of list) {
    for (let d = -w; d <= w; d++) {
      const x = (((px + d) % w) + w) % w;
      const jag = Math.round(Math.sin(d * 0.55) * 2 + Math.sin(d * 0.21 + px) * 3);
      const y = Math.round(py + Math.abs(d) * slope + (Math.abs(d) > 2 ? jag : 0));
      if (y < top[x]) {
        top[x] = y;
        sun[x] = d < 0;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    rect(cx, sun[x] ? rock : shade, x, top[x], 1, h - top[x]);
    const cap = Math.max(0, 34 - Math.round((top[x] - Math.min(...list.map((p) => p[1]))) * 0.55) + ((x * 7) % 5));
    rect(cx, sun[x] ? snow : snowD, x, top[x], 1, cap);
  }
}

function water(cx, w, y, h, [light, base, dark], seed) {
  rect(cx, base, 0, y, w, h);
  const r = mulberry32(seed);
  for (let i = 0; i < (w * h) / 70; i++) {
    const j = Math.floor(r() * (h - 2));
    const len = 3 + Math.floor((r() * 12 * (j + 8)) / h + r() * 4);
    rect(cx, r() < 0.55 ? light : dark, Math.floor(r() * (w - len)), y + 1 + j, len, 1);
  }
}

// -- the five stages ---------------------------------------------------------------

const GREEN = ['#b5dc63', '#6cb04a', '#3a7d44'];
const DEEP = ['#6cb04a', '#3a7d44', '#24513f'];
const DAY = [[0, '#86c8ec'], [70, '#a6e0f0'], [135, '#c7ecf7'], [190, '#eef6fa']];
const CLOUDS = { w: 260, h: 80, y: 34, speed: 0.12, paint: (cx, w) => [[30, 34, 1.2], [118, 18, 0.9], [205, 50, 1.4]].forEach(([x, y, s]) => wrap(w, x, (a) => cloud(cx, a, y, s, ['#fff6e6', '#cbdfe8']))) };

const STAGES = {
  country: {
    sky: (cx) => sky(cx, DAY),
    layers: [
      CLOUDS,
      { w: 300, h: 110, y: 176, speed: 0.22, paint: (cx, w, h) => land(cx, w, h, outline(w, 28, [[2, 12], [3, 7, 1]]), { edge: '#cdeab0', base: '#a9d59a' }) },
      {
        w: 360, h: 134, y: 186, speed: 0.45,
        paint(cx, w, h) {
          const f = outline(w, 46, [[1, 8], [3, 6, 2]]);
          land(cx, w, h, f, { edge: '#b5dc63', base: '#8fc95a', dark: '#6cb04a', seed: 5 });
          // ripe fields
          for (const [x, y, n] of [[60, 72, 70], [230, 80, 90]]) for (let j = 0; j < 14; j++) rect(cx, j % 3 ? '#ffd37a' : '#e3a234', x - j, y + j, n, 1);
          for (const [x, r] of [[24, 10], [40, 8], [170, 11], [186, 8], [318, 9]]) wrap(w, x, (a) => tree(cx, a, f(x) + 6, r, GREEN));
          for (const x of [100, 112, 124]) poplar(cx, x, f(x) + 5, 34, DEEP);
          house(cx, 262, f(270) + 8, 20, 11, '#f2584e', '#c62f3f');
        },
      },
      {
        w: 340, h: 92, y: 228, speed: 1,
        paint(cx, w, h) {
          const f = outline(w, 42, [[2, 6], [3, 4, 1]]);
          land(cx, w, h, f, { edge: '#b5dc63', base: '#6cb04a', dark: '#3a7d44', seed: 9, tufts: 90 });
          for (const x of [48, 76, 210]) haystack(cx, x, f(x) + 6);
          for (const [x, r] of [[140, 14], [290, 12]]) tree(cx, x, f(x) + 6, r, DEEP);
          for (let i = 0; i < 26; i++) rect(cx, ['#f7a1bf', '#fff6e6', '#ffd84f'][i % 3], (i * 53) % w, f((i * 53) % w) + 6 + ((i * 17) % 28), 2, 2);
        },
      },
    ],
  },
  river: {
    sky: (cx) => sky(cx, [[0, '#86c8ec'], [60, '#c7ecf7'], [130, '#eef6fa'], [180, '#fff6e6']]),
    layers: [
      CLOUDS,
      {
        w: 320, h: 94, y: 158, speed: 0.22,
        paint(cx, w, h) {
          const f = outline(w, 40, [[2, 7], [5, 3, 1]]);
          land(cx, w, h, f, { edge: '#a9d59a', base: '#8cc489' });
          for (const [x, r] of [[20, 7], [34, 6], [150, 7], [250, 6], [262, 8]]) wrap(w, x, (a) => tree(cx, a, f(x) + 4, r, ['#b9dfa0', '#8cc489', '#6cab78']));
          steeple(cx, 98, f(98) + 5);
          for (const x of [70, 108, 128]) house(cx, x, f(x) + 8, 15, 8, '#f29e3b', '#b45f2b');
        },
      },
      {
        w: 360, h: 88, y: 222, speed: 0.55,
        paint(cx, w, h) {
          water(cx, w, 6, h - 6, ['#a6e0f0', '#4a95d1', '#2c5f99'], 21);
          rect(cx, '#3a7d44', 0, 0, w, 6);
          rect(cx, '#b5dc63', 0, 0, w, 1);
          // stone bridge
          for (let x = 200; x < 292; x++) {
            const u = (x - 246) / 46;
            const y = Math.round(-0 + 2 + u * u * 6);
            rect(cx, '#c3b8b5', x, y, 1, 7);
            rect(cx, '#8c8088', x, y + 7, 1, 2);
            const k = ((x - 200) % 31) - 15;
            const arch = Math.round(Math.sqrt(Math.max(0, 196 - k * k)));
            if (Math.abs(k) > 12) rect(cx, '#8c8088', x, y + 9, 1, 22 - y);
            else rect(cx, '#8c8088', x, y + 9, 1, Math.max(0, 16 - arch));
          }
          boat(cx, 70, 40, '#ffd37a');
        },
      },
      {
        w: 300, h: 60, y: 260, speed: 1,
        paint(cx, w, h) {
          const f = outline(w, 30, [[2, 9], [3, 5, 2]]);
          for (const [x, n, s] of [[20, 9, 3], [128, 12, 4], [236, 8, 5]]) reeds(cx, x, f(x) + 6, n, ['#6cb04a', '#3a7d44'], s);
          land(cx, w, h, f, { edge: '#6cb04a', base: '#3a7d44', dark: '#24513f', seed: 13, tufts: 60 });
        },
      },
    ],
  },
  mountains: {
    sky: (cx) => sky(cx, [[0, '#4a95d1'], [50, '#86c8ec'], [115, '#c7ecf7'], [170, '#eef6fa']]),
    layers: [
      { ...CLOUDS, y: 20 },
      { w: 340, h: 210, y: 104, speed: 0.18, paint: (cx, w, h) => peaks(cx, w, h, [[60, 26, 0.95], [150, 4, 1.05], [235, 34, 0.9], [305, 16, 1.1]], { rock: '#b9c6e0', shade: '#93a5cc', snow: '#fff6e6', snowD: '#dfe8f4' }) },
      { w: 360, h: 170, y: 150, speed: 0.42, paint: (cx, w, h) => peaks(cx, w, h, [[40, 34, 0.8], [130, 14, 0.85], [225, 40, 0.75], [310, 22, 0.85]], { rock: '#8c8088', shade: '#6b6270', snow: '#eef6fa', snowD: '#cbdfe8' }) },
      {
        w: 320, h: 92, y: 228, speed: 1,
        paint(cx, w, h) {
          const f = outline(w, 42, [[1, 9], [3, 6, 1]]);
          for (let i = 0; i < 17; i++) {
            const x = 8 + i * 19 + ((i * 7) % 5);
            wrap(w, x, (a) => fir(cx, a, f(x) + 6, 22 + ((i * 11) % 14), DEEP));
          }
          land(cx, w, h, f, { edge: '#6cb04a', base: '#3a7d44', dark: '#24513f', seed: 17, tufts: 60 });
          for (const x of [90, 215]) {
            blob(cx, '#8c8088', x, f(x) + 12, 9, 5);
            blob(cx, '#c3b8b5', x - 2, f(x) + 10, 6, 3);
          }
        },
      },
    ],
  },
  sea: {
    sky: (cx) => {
      sky(cx, [[0, '#86c8ec'], [80, '#a6e0f0'], [150, '#c7ecf7'], [185, '#eef6fa']]);
      water(cx, W, 206, H - 206, ['#a6e0f0', '#4a95d1', '#3f86c4'], 31);
      rect(cx, '#eef6fa', 0, 206, W, 1);
    },
    layers: [
      CLOUDS,
      {
        w: 420, h: 60, y: 166, speed: 0.2,
        paint(cx) {
          boat(cx, 60, 48, '#ffd37a');
          lighthouse(cx, 210, 48);
          boat(cx, 330, 46, '#f7a1bf');
        },
      },
      {
        w: 280, h: 70, y: 240, speed: 0.6,
        paint(cx, w, h) {
          const f = outline(w, 8, [[5, 3], [8, 2, 1]]);
          for (let x = 0; x < w; x++) {
            rect(cx, '#2c5f99', x, f(x), 1, h - f(x));
            rect(cx, '#a6e0f0', x, f(x), 1, 1);
          }
          for (let i = 0; i < 40; i++) rect(cx, i % 2 ? '#4a95d1' : '#a6e0f0', (i * 67) % (w - 12), 16 + ((i * 23) % 50), 5 + (i % 6), 1);
        },
      },
      {
        w: 240, h: 46, y: 274, speed: 1,
        paint(cx, w, h) {
          const f = outline(w, 9, [[4, 4], [6, 2, 2]]);
          for (let x = 0; x < w; x++) {
            rect(cx, '#24507f', x, f(x), 1, h - f(x));
            rect(cx, '#fff6e6', x, f(x), 1, f(x) < 8 ? 2 : 1);
            if (f(x) < 7) rect(cx, '#a6e0f0', x, f(x) + 2, 1, 2);
          }
          for (let i = 0; i < 26; i++) rect(cx, i % 3 ? '#2c5f99' : '#4a95d1', (i * 41) % (w - 12), 17 + ((i * 13) % 25), 5 + (i % 5), 1);
        },
      },
    ],
  },
  sunset: {
    sky: (cx) => {
      sky(cx, [[0, '#a184d8'], [45, '#d2bef4'], [85, '#ffd6e2'], [125, '#ffb4a2'], [160, '#ffd37a'], [190, '#fff1a8']], 206);
      blob(cx, '#fff1a8', 128, 178, 26, 26);
      blob(cx, '#fff6e6', 128, 178, 20, 20);
      water(cx, W, 206, H - 206, ['#ffd37a', '#d8668e', '#a184d8'], 41);
      for (let j = 0; j < 40; j += 2) rect(cx, j % 4 ? '#ffd37a' : '#fff1a8', 128 - 18 + ((j * 5) % 7), 207 + j, 34 - Math.floor(j / 2) + ((j * 3) % 5), 1);
    },
    layers: [
      { w: 260, h: 70, y: 26, speed: 0.12, paint: (cx, w) => [[40, 24, 1.2], [150, 44, 1.3], [222, 16, 0.8]].forEach(([x, y, s]) => wrap(w, x, (a) => cloud(cx, a, y, s, ['#ffd6e2', '#f7a1bf']))) },
      { w: 320, h: 60, y: 176, speed: 0.22, paint: (cx, w, h) => {
        const f = outline(w, 22, [[1, 9], [2, 5, 1]]);
        for (let x = 0; x < w; x++) if (f(x) < 30) rect(cx, '#8d6fc0', x, f(x), 1, 32 - f(x));
        lighthouse(cx, 120, 34);
      } },
      {
        w: 340, h: 106, y: 214, speed: 0.6,
        paint(cx, w, h) {
          const f = outline(w, 42, [[2, 7], [3, 4, 1]]);
          land(cx, w, h, f, { edge: '#ffd37a', base: '#c89e5e', dark: '#a0663d', seed: 23, tufts: 70 });
          for (const x of [70, 82, 240]) poplar(cx, x, f(x) + 4, 30, ['#f29e3b', '#b45f2b', '#66402c']);
          house(cx, 150, f(160) + 8, 20, 11, '#a184d8', '#6b51a6');
        },
      },
      {
        w: 300, h: 74, y: 246, speed: 1,
        paint(cx, w, h) {
          const f = outline(w, 40, [[2, 6], [3, 4, 2]]);
          for (const [x, n, s] of [[14, 12, 6], [120, 9, 7], [214, 14, 8]]) reeds(cx, x, f(x) + 6, n, ['#c89e5e', '#a0663d'], s);
          land(cx, w, h, f, { edge: '#c89e5e', base: '#66402c', dark: '#4e3038', seed: 29, tufts: 60 });
        },
      },
    ],
  },
};

/** Number of painted pictures of a stage (sky + strips): build them one per frame. */
export const stageParts = (id) => STAGES[id].layers.length + 1;

/** Paints the part n of a stage. */
export function buildPart(id, n) {
  const def = STAGES[id];
  if (n === 0) return paintedSprite(W, H, (cx) => def.sky(cx));
  const l = def.layers[n - 1];
  return paintedSprite(l.w, l.h, (cx) => l.paint(cx, l.w, l.h));
}

/** Draws a stage at the distance `dist` ; parts = pictures of buildPart. */
export function drawStage(ctx, id, parts, dist) {
  drawSprite(ctx, parts[0], 0, 0, 0);
  STAGES[id].layers.forEach((l, i) => {
    const spr = parts[i + 1];
    if (!spr) return;
    for (let x = -Math.floor((dist * l.speed) % l.w); x < W; x += l.w) drawSprite(ctx, spr, 0, x, l.y);
  });
}

// -- things met on the way ----------------------------------------------------------

export const goldFeather = () => pixelSprite([
  '..........kkk',
  '........kkYYk',
  '......kkYYWYk',
  '.....kYYYWYok',
  '....kYYYWYYok',
  '...kYYYWYYok.',
  '...kYYWYYook.',
  '..kYYWYYook..',
  '..kYWYYokk...',
  '..kWYYok.....',
  '..koookk.....',
  '.kokkk.......',
  '.kk..........',
  'kk...........',
], { k: '#66402c', Y: '#ffd84f', W: '#fff1a8', o: '#e3a234' }, 'code.goldfeather');

/** Little sulky cloud, 52 × 36. */
export const stormCloud = () => paintedSprite(52, 36, (cx) => {
  const puffs = [[14, 16, 12, 9], [27, 11, 13, 10], [39, 17, 11, 8], [26, 20, 23, 6]];
  for (const [x, y, rx, ry] of puffs) blob(cx, INK, x, y, rx + 1, ry + 1);
  for (const [x, y, rx, ry] of puffs) blob(cx, '#77707f', x, y, rx, ry);
  for (const [x, y, rx, ry] of puffs.slice(0, 3)) blob(cx, '#c3b8b5', x - 2, y - 3, rx - 5, Math.max(2, ry - 6));
  blob(cx, '#4b4554', 26, 23, 20, 3);
  // eyes half closed, small pout
  rect(cx, INK, 19, 14, 4, 2);
  rect(cx, INK, 30, 14, 4, 2);
  rect(cx, INK, 25, 19, 4, 1);
  // little bolt
  [[27, 26, 4], [26, 27, 4], [25, 28, 4], [24, 29, 6], [27, 30, 3], [26, 31, 3], [25, 32, 2], [25, 33, 1]].forEach(([x, y, w]) => rect(cx, '#ffd84f', x, y, w, 1));
});

/** Rising air: rings of light climbing a column (w × h around x, y). */
export function drawThermal(ctx, x, y, w, h, time, used) {
  const n = 7;
  for (let k = 0; k < n; k++) {
    const u = ((time / 1700 + k / n) % 1 + 1) % 1;
    const cy = Math.round(y + h / 2 - u * h);
    const rx = Math.round((w / 2) * (0.55 + 0.45 * u));
    ctx.globalAlpha = Math.sin(u * Math.PI) * (used ? 0.45 : 0.85);
    for (let a = 0; a < 20; a++) {
      const ang = (a / 20) * TAU * 0.8 + time / 420 + k;
      const px = Math.round(x + Math.cos(ang) * rx);
      const py = Math.round(cy + Math.sin(ang) * 4);
      // a blue lining keeps the light readable on a pale sky
      ctx.fillStyle = '#2c5f99';
      ctx.fillRect(px, py + 1, 2, 1);
      ctx.fillStyle = Math.sin(ang) > 0 ? '#ffffff' : '#ffd84f';
      ctx.fillRect(px, py, 2, 1);
    }
  }
  ctx.globalAlpha = 1;
}

/** Gust: three curled lines of wind. */
export function drawGust(ctx, x, y, w, time) {
  const left = Math.round(x - w / 2);
  for (let k = 0; k < 3; k++) {
    const cy = Math.round(y - 7 + k * 7);
    const shift = Math.round(Math.sin(time / 130 + k * 2) * 4) + (k % 2) * 9;
    const len = w - 18 - (k % 2) * 8;
    ctx.fillStyle = 'rgba(46, 29, 38, 0.45)';
    ctx.fillRect(left + shift, cy + 1, len, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(left + shift, cy, len, 1);
    // the curl, in front
    ctx.fillRect(left + shift - 2, cy - 1, 2, 1);
    ctx.fillRect(left + shift - 3, cy - 3, 1, 2);
    ctx.fillRect(left + shift - 2, cy - 4, 3, 1);
    ctx.fillRect(left + shift + 1, cy - 3, 1, 1);
  }
}
