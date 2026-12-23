/**
 * Decor `bg.shore` « Le Bord de mer » (180x320, v1.3) and its foreground: a sandy beach under
 * a dune with marram grass and a chestnut paling fence (ganivelle), whose tall post holds the
 * perch; breakers, seaweed-covered rocks, the wrack line, a lighthouse on a far headland.
 *
 * Seasons (same rules as ./decors.js): sky, water and grass ramps of the day; mild climate
 * (a thin powder on the dry sand, never on the wet one; the sea never freezes); dune
 * flowers: dune pansies in spring, sea holly and sea stock in summer.
 */
import { ellipse, polygon, bayer, mixHex } from '../raster.js';
import { createRng } from '../prng.js';
import { localSnow } from '../../game/climate.js';
import { P, rampFn, vgradTones, perchPost, sky, bottomLimit, snowBottomRow } from './decors.js';
import {
  SNOW, FROST, seasonOrReference, skyColors, noise, hash2, snowGround, snowCap, snowFoot, frostSpeckle, createMask,
} from './season-kit.js';

const HORIZON = 112;
const SAND = ['#f9eccd', '#f0dbab', '#e2c48d', '#c9a570'];
const WET = ['#d6b98e', '#bd9c74', '#a08162'];
export const ROCK = ['#c0b6b6', '#94888e', '#6b606e', '#443a48'];
const ALGAE = ['#a9a645', '#76782f', '#4a5226'];
const FOAM = ['#ffffff', '#eef6f8', '#c8d2ea'];
const HOLLY_LEAF = ['#b8ccc4', '#8aa8a4', '#5f8086'];
const HOLLY_HEAD = ['#b4c4f0', '#7f95d8', '#5568b0'];
const STOCK = ['#f0c0e0', '#d48cc0', '#a8609a'];
const WRACK = ['#8a6a3c', '#5e4a30', '#3e3428'];
const PALE = ['#d8c0a0', '#b09474', '#7c6450'];
/** Marram grass by grass stage: always greyer than a meadow, straw-coloured in winter. */
const MARRAM = {
  tender: ['#d2e08e', '#9db868', '#64844e'],
  summer: ['#c8d48a', '#94aa60', '#5c784a'],
  golden: ['#e6d898', '#bdae66', '#827a48'],
  winter: ['#d6c794', '#a89a6a', '#716a4c'],
};

/** Table of ramps by stage name → ramp of the day (from, to, t). */
export const stageRamp = (stage, table) => ({ from: table[stage.from], to: table[stage.to], t: stage.t });

/** Clump of long bending blades from (x, y): dark at the back, light tips; `ears` = straw spikes. */
export function bladeClump(r, R, x, y, h, n, col, { wind = 1, frost = 0, ears = 0, spread = 0.45 } = {}) {
  for (let i = 0; i < n; i++) {
    const bx = x + R.range(-n * spread, n * spread);
    const hh = h * R.range(0.55, 1);
    const lean = R.range(-0.45, 0.95) * wind;
    const u = R.next();
    const e = R.next();
    const k = i < n * 0.4 ? 2 : i < n * 0.8 ? 1 : 0;
    for (let j = 0; j < hh; j++) {
      const f = j / hh;
      const xx = Math.round(bx + lean * f * f * hh * 0.7);
      const yy = Math.round(y - j + Math.abs(lean) * f * f * hh * 0.18);
      const tone = j < 2 ? 2 : f > 0.75 ? Math.max(0, k - 1) : k;
      r.set(xx, yy, f > 0.8 && u < frost * 0.7 ? FROST.light : col(tone, xx, yy));
      if (f > 0.72 && e < ears) r.set(xx + 1, yy, f > 0.88 ? '#ecd9a0' : '#c8a968');
    }
  }
}

/** Shaded boulder: lit top and left facets, outline, cracks. Returns its shape. */
export function boulder(r, pts, ramp, seed) {
  const shape = polygon(pts);
  const n = noise(`${seed}:facet`, 9, 6);
  const [x0, y0, x1, y1] = shape.box;
  r.fill(shape, (x, y) => {
    if (!shape(x + 1, y) || !shape(x - 1, y) || !shape(x, y - 1) || !shape(x, y + 1)) return ramp[3];
    let top = 1;
    while (top < 7 && shape(x, y - top)) top++;
    const v = (x - x0) / (x1 - x0) * 0.8 + (y - y0) / (y1 - y0) * 0.7 + (n(x, y) - 0.5) * 0.7;
    if (top <= 2) return ramp[0];
    if (top <= 4 && v < 1) return bayer(x, y) < 0.5 ? ramp[0] : ramp[1];
    return v < 0.34 ? ramp[0] : v < 0.86 ? ramp[1] : ramp[2];
  });
  return shape;
}

/** Fucus draped over the lower part of a rock: hanging fronds with air bladders. */
function seaweed(r, R, shape, x0, x1, y0, h) {
  for (let x = x0; x < x1; x++) {
    const top = y0 + Math.round(2 * Math.sin(x * 0.5) + R.range(-1.5, 1.5));
    const len = R.int(Math.floor(h * 0.5), h);
    for (let j = 0; j < len; j++) {
      if (!shape(x, top + j) || !shape(x, top + j - 2)) continue;
      r.set(x, top + j, j === 0 ? ALGAE[0] : hash2(x, top + j, 88) < 0.16 ? ALGAE[0] : hash2(x >> 1, (top + j) >> 1, 89) < 0.5 ? ALGAE[1] : ALGAE[2]);
    }
  }
}

function lighthouse(r, x, base, hz) {
  const m = (c, k = 0.16) => mixHex(c, hz, k);
  const top = base - 19;
  for (let y = top; y <= base; y++) {
    const half = 2 + (y - top) / 14;
    const a = Math.round(x - half);
    const b = Math.round(x + half);
    for (let xx = a; xx <= b; xx++) {
      const f = (xx - a) / Math.max(1, b - a);
      const red = (y >= top + 6 && y <= top + 10);
      r.set(xx, y, m(red ? (f < 0.35 ? '#e8705c' : f < 0.75 ? '#c84a40' : '#8e3038') : f < 0.35 ? '#ffffff' : f < 0.75 ? '#efe9e2' : '#b9b8c8'));
    }
  }
  r.plot([[x, base - 3], [x, base - 2], [x, base - 1], [x, base], [x, top + 14]], m('#5a4a58'));
  // gallery, lantern, dome
  r.hline(x - 3, x + 3, top - 1, m('#4a3e4c'));
  for (let y = top - 4; y < top - 1; y++) for (let xx = x - 1; xx <= x + 1; xx++) r.set(xx, y, xx === x ? '#fff2b0' : m('#ffe08a'));
  r.hline(x - 2, x + 2, top - 5, m('#a83a3c'));
  r.hline(x - 1, x + 1, top - 6, m('#c84a40'));
  r.set(x, top - 7, m('#4a3e4c'));
}

/** Far headland (right) with its cliffs, the keeper's house and the lighthouse. */
function headland(r, S, snow) {
  const hz = skyColors(S.ramps.sky)[4];
  const far = rampFn(S.ramps.far);
  const top = (x) => 110 - 5 * Math.min(1, Math.max(0, (x - 118) / 14)) - 1.6 * Math.sin((x - 118) * 0.16) - Math.max(0, x - 160) * 0.16;
  const n = noise('bg.shore:cliff', 4, 5);
  const land = createMask();
  for (let x = 114; x < 180; x++) {
    const t = Math.round(Math.max(top(x), 118 - (x - 113) * 1.1));
    const foot = 117 + Math.round(Math.sin(x * 0.4));
    for (let y = t; y <= foot; y++) {
      const grass = y < t + 3 + (n(x, 0) < 0.4 ? 1 : 0) && x > 119;
      const v = n(x, y);
      r.set(x, y, grass ? far(y === t ? 0 : 2, x, y) : mixHex(v < 0.35 ? '#b8aca6' : v < 0.75 ? '#8f8690' : '#6c6676', hz, 0.22));
      if (grass) land.set(x, y);
    }
    if (hash2(x, 3, 41) < 0.75) r.set(x, foot, FOAM[0]);
    if (hash2(x, 4, 41) < 0.4) r.set(x, foot + 1, FOAM[1]);
  }
  // keeper's house
  const hy = Math.round(top(150));
  r.rect(147, hy - 3, 8, 5, mixHex('#fff6e6', hz, 0.15));
  r.rect(152, hy - 3, 3, 5, mixHex('#c8c4d0', hz, 0.15));
  r.hline(146, 155, hy - 4, mixHex('#5a6074', hz, 0.15));
  r.hline(147, 154, hy - 5, snow > 0.12 ? SNOW.light : mixHex('#76809a', hz, 0.15));
  r.set(149, hy - 1, mixHex('#4a5a78', hz, 0.15));
  lighthouse(r, 140, Math.round(top(140)) + 1, hz);
  return land;
}

/** Shoreline: last row of the water. */
export const shoreY = (x) => 203 + 2.4 * Math.sin(x * 0.045 + 0.6) + 1.2 * Math.sin(x * 0.13);
/** Crest of the dune (left), melting into the beach on the right. */
const duneY = (x) => 148 + 66 / (1 + Math.exp(-(x - 54) / 14)) + 1.2 * Math.sin(x * 0.19);

/** Sea colours of the day, mixed evenly: the patchy fade of the pond would read as stains on open water. */
const seaColors = (S) => rampFn(skyColors(S.ramps.water));

function paintSea(r, S, R) {
  const water = seaColors(S);
  vgradTones(r, HORIZON, 208, water, [2, 1, 1, 1, 0]);
  const hz = skyColors(S.ramps.sky)[4];
  for (let x = 0; x < 180; x++) r.set(x, HORIZON, mixHex(water(1, x, HORIZON), hz, 0.35));
  // swell: long flat strokes, farther apart and longer towards the beach
  let y = HORIZON + 3;
  while (y < 176) {
    const k = (y - HORIZON) / 90;
    const n = Math.round(9 - 4 * k);
    for (let i = 0; i < n; i++) {
      const x = R.int(-6, 176);
      const len = Math.round(R.range(3, 7) + 13 * k);
      const yy = y + R.int(0, 1 + Math.round(2 * k));
      const light = R.chance(0.62);
      for (let j = 0; j < len; j++) {
        const xx = x + j;
        const edge = j < 2 || j > len - 3;
        const dy = k > 0.3 && edge ? 1 : 0;
        r.set(xx, yy + dy, water(light ? 0 : 2, xx, yy));
        if (light && k > 0.3 && !edge) r.set(xx, yy + 1, water(2, xx, yy + 1));
      }
    }
    y += 3 + Math.round(4 * k);
  }
  // breakers: dark hollow, white crest with gaps, lace behind
  const lace = noise('bg.shore:lace', 5, 2);
  [[176, 0.3, 1], [186, 1.7, 2], [195, 3.4, 2]].forEach(([y0, ph, th], w) => {
    const gap = noise(`bg.shore:gap${w}`, 16, 3);
    for (let x = 0; x < 180; x++) {
      const yy = Math.round(y0 + 1.8 * Math.sin(x * 0.05 + ph) + Math.sin(x * 0.14 + ph));
      const g = gap(x, 0);
      if (g > 0.86 - 0.08 * w) continue;
      const strong = g < 0.6;
      for (let j = 1; j <= (strong ? 3 : 1); j++) r.set(x, yy - th - j, water(j === 3 ? 1 : 2, x, yy - th - j));
      for (let j = 0; j < (strong ? th + 1 : 1); j++) r.set(x, yy - j, j === 0 && strong ? FOAM[2] : FOAM[0]);
      for (let j = 1; j < 6; j++) if (lace(x, yy + j) < 0.34 - j * 0.045) r.set(x, yy + j, FOAM[1]);
    }
  });
}

/** Shells and flotsam of the wrack line. */
const FLOTSAM = {
  cockle: [[0, 0, '#fff6e6'], [1, 0, '#f0cfae'], [2, 0, '#d8a888'], [0, 1, '#f0cfae'], [1, 1, '#fff6e6'], [2, 1, '#c89078'], [1, 2, '#b07a68']],
  whelk: [[0, 0, '#e8d0b0'], [1, 0, '#c8a078'], [1, 1, '#fff0d8'], [2, 1, '#c8a078'], [2, 2, '#e8d0b0'], [3, 2, '#9a7458'], [3, 3, '#9a7458']],
  star: [[2, 0, '#f6a860'], [2, 1, '#ee8648'], [0, 2, '#f6a860'], [1, 2, '#ee8648'], [2, 2, '#f6b878'], [3, 2, '#ee8648'], [4, 2, '#c8603a'], [1, 3, '#ee8648'], [3, 3, '#c8603a'], [0, 4, '#ee8648'], [4, 4, '#c8603a']],
  cuttle: [[0, 1, '#ffffff'], [1, 0, '#ffffff'], [2, 0, '#fff6e6'], [3, 0, '#fff6e6'], [4, 0, '#e4dcd4'], [1, 1, '#fff6e6'], [2, 1, '#e4dcd4'], [3, 1, '#e4dcd4'], [4, 1, '#c4bcc0'], [5, 1, '#c4bcc0']],
  mussel: [[0, 0, '#7c84b8'], [1, 0, '#4a4e78'], [1, 1, '#343456'], [2, 1, '#343456']],
};

function wrackLine(r, R) {
  const line = (x) => 246 + 4 * Math.sin(x * 0.04 + 1) + 1.5 * Math.sin(x * 0.17);
  const dens = noise('bg.shore:wrack', 11, 3);
  for (let x = 34; x < 180; x++) {
    const d = dens(x, 0);
    const n = d < 0.6 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const y = Math.round(line(x) + R.range(-2, 2) * (d < 0.35 ? 1.4 : 0.7));
      const c = R.int(0, 2);
      if (R.next() < (d < 0.6 ? 0.8 : 0.35)) {
        r.set(x, y, WRACK[c]);
        r.set(x + 1, y + (c ? 0 : -1), WRACK[Math.min(2, c + 1)]);
      }
    }
    if (d < 0.6) r.set(x, Math.round(line(x)) + 3, SAND[3]);
  }
  for (const [kind, x, y] of [['cockle', 70, 253], ['star', 118, 254], ['mussel', 88, 243], ['cuttle', 46, 248], ['whelk', 165, 258], ['cockle', 128, 241], ['mussel', 96, 262]]) {
    r.plot(FLOTSAM[kind].map(([dx, dy, c]) => [x + dx, y + dy, c]));
    const w = Math.max(...FLOTSAM[kind].map((q) => q[0]));
    const h = Math.max(...FLOTSAM[kind].map((q) => q[1]));
    r.hline(x + 1, x + w + 1, y + h + 1, SAND[3]);
  }
  // a bleached driftwood stick
  r.line(140, 259, 154, 255, '#e8dccc');
  r.line(140, 260, 154, 256, '#a89888');
  r.line(147, 257, 150, 253, '#c8baa8');
}

/** Chestnut paling fence from x0 to x1, half buried in the sand. Returns the shape of its pales. */
function ganivelle(r, R, x0, x1, base) {
  const pales = createMask();
  for (let x = x0; x < x1; x += 4) {
    const b = Math.round(base(x)) + R.int(-1, 1);
    const h = R.int(19, 24);
    const tilt = R.pick([0, 0, 1, -1]);
    for (let j = 0; j < h; j++) {
      const xx = x + (j > h * 0.55 ? tilt : 0);
      const tip = j === h - 1;
      r.set(xx, b - j, tip ? PALE[0] : j % 9 === 6 ? PALE[1] : PALE[0]);
      pales.set(xx, b - j);
      if (!tip) {
        r.set(xx + 1, b - j, j < 3 ? PALE[2] : j % 7 === 3 ? PALE[2] : PALE[1]);
        r.set(xx + 2, b - j, PALE[2]);
        pales.set(xx + 1, b - j);
      }
    }
  }
  // two twisted wires
  for (const up of [6, 16]) {
    for (let x = x0; x < x1; x++) r.set(x, Math.round(base(x)) - up, x % 4 === 3 ? '#8c8088' : x % 4 === 0 ? '#5a4e58' : '#6b606e');
  }
  return pales;
}

function seaHolly(r, x, y, bloom) {
  const L = HOLLY_LEAF;
  r.plot([[x, y, L[2]], [x, y - 1, L[2]], [x, y - 2, L[1]], [x - 1, y - 2, L[0]], [x - 2, y - 3, L[0]], [x - 3, y - 2, L[1]], [x + 1, y - 2, L[1]], [x + 2, y - 3, L[0]],
    [x + 3, y - 2, L[2]], [x - 2, y, L[1]], [x - 3, y - 1, L[0]], [x - 4, y, L[1]], [x + 2, y, L[2]], [x + 3, y - 1, L[1]], [x + 4, y, L[2]], [x - 1, y - 4, L[1]], [x + 1, y - 4, L[1]], [x, y - 3, L[1]], [x, y - 5, L[2]]]);
  if (!bloom) return;
  const H = HOLLY_HEAD;
  for (const [dx, dy] of [[0, -7], [-3, -5], [4, -5]]) {
    r.plot([[x + dx, y + dy - 1, H[0]], [x + dx - 1, y + dy, H[0]], [x + dx, y + dy, H[1]], [x + dx + 1, y + dy, H[2]], [x + dx, y + dy + 1, H[2]], [x + dx - 2, y + dy + 1, L[0]], [x + dx + 2, y + dy + 1, L[1]]]);
  }
}

function seaStock(r, x, y) {
  r.vline(x, y - 6, y, '#7c9478');
  r.plot([[x - 1, y, '#a9bca0'], [x - 2, y - 1, '#a9bca0'], [x + 1, y - 1, '#7c9478'], [x + 2, y - 2, '#a9bca0'], [x - 1, y - 3, '#a9bca0']]);
  for (const [dx, dy] of [[0, -8], [-2, -6], [2, -5]]) {
    r.plot([[x + dx, y + dy - 1, STOCK[0]], [x + dx - 1, y + dy, STOCK[0]], [x + dx, y + dy, STOCK[1]], [x + dx + 1, y + dy, STOCK[1]], [x + dx, y + dy + 1, STOCK[2]]]);
  }
}

function dunePansy(r, x, y) {
  r.plot([[x, y - 2, '#a184d8'], [x + 1, y - 2, '#8a68c8'], [x, y - 1, '#ffd84f'], [x + 1, y - 1, '#ffe88a'], [x, y, '#7c9a5a'], [x + 1, y, '#5c784a']]);
}

export function paintShore(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const snow = localSnow(p, 'mild');
  const R = createRng('bg.shore');
  const chill = (list) => list.map((c) => mixHex(c, '#d8d4d6', 0.3 * p.cold));
  const sand = chill(SAND);
  const wet = chill(WET);
  sky(r, HORIZON + 1, R, [[112, 36, 14], [40, 60, 11], [164, 62, 8], [78, 88, 6]], S);
  paintSea(r, S, R);
  const farLand = headland(r, S, snow);
  if (snow > 0.1) snowGround(r, { mask: farLand, snow: snow * 1.4, seed: 'bg.shore:far', box: [114, 96, 180, 118] });
  // a small sail on the horizon
  r.plot([[98, 107, '#ffffff'], [98, 108, '#ffffff'], [99, 108, '#e8e4ea'], [98, 109, '#ffffff'], [99, 109, '#e8e4ea'], [98, 110, '#ffffff'], [99, 110, '#e8e4ea'], [100, 110, '#c8c4d0'], [97, 111, '#a83a3c'], [98, 111, '#a83a3c'], [99, 111, '#a83a3c'], [100, 111, '#7a2e34']]);

  // --- beach: last sheet of foam, wet mirror, dry sand in soft banks ---
  const water = seaColors(S);
  const bank = noise('bg.shore:bank', 26, 6);
  const grain = noise('bg.shore:grain', 9, 3);
  for (let x = 0; x < 180; x++) {
    const s = Math.round(shoreY(x));
    const w = s + 9 + Math.round(2 * Math.sin(x * 0.07 + 2));
    for (let y = s - 2; y < 320; y++) {
      let c;
      if (y <= s) c = y === s ? FOAM[2] : FOAM[0];
      else if (y < s + 3) c = bayer(x, y) < 0.5 ? mixHex(wet[0], water(0, x, y), 0.5) : wet[0];
      else if (y < w) c = y > w - 3 ? (bayer(x, y) < 0.5 ? wet[0] : sand[2]) : grain(x, y) < 0.3 ? wet[1] : wet[0];
      else {
        const v = bank(x, y) * 0.75 + (y - w) / (320 - w) * 0.12 + bayer(x, y) * 0.13;
        c = v < 0.3 ? sand[0] : v < 0.74 ? sand[1] : sand[2];
      }
      r.set(x, y, c);
    }
  }
  // wind ripples: short curved strokes, dark over light
  for (let i = 0; i < 46; i++) {
    const x = R.int(0, 172);
    const y = R.int(222, 316);
    const len = R.int(4, 11);
    for (let j = 0; j < len; j++) {
      const yy = y + Math.round(Math.sin((j / len) * Math.PI) * -1.2);
      r.set(x + j, yy, sand[2]);
      r.set(x + j, yy + 1, sand[0]);
    }
  }

  // --- dune ---
  const inDune = (x, y) => x >= 0 && x < 112 && y >= Math.round(duneY(x)) && y < 236 - x * 0.12 + 3 * Math.sin(x * 0.09);
  const face = noise('bg.shore:face', 18, 9);
  for (let x = 0; x < 112; x++) {
    const t = Math.round(duneY(x));
    for (let y = t; y < 240; y++) {
      if (!inDune(x, y)) continue;
      const d = (y - t) / (236 - t);
      const v = d * 0.9 + (face(x + y * 0.6, y) - 0.5) * 0.55 + (bayer(x, y) - 0.5) * 0.12;
      r.set(x, y, y === t ? '#fff6e0' : v < 0.34 ? sand[0] : v < 0.72 ? sand[1] : sand[2]);
    }
  }
  for (let x = 0; x < 104; x++) {
    const y = Math.floor(236 - x * 0.12 + 3 * Math.sin(x * 0.09));
    r.set(x, y, bayer(x, y) < 0.6 ? sand[2] : sand[1]);
    if (bayer(x, y + 1) < 0.35) r.set(x, y + 1, sand[2]);
  }

  // --- snow powder and frost on the dry sand only ---
  const dry = (x, y) => y > shoreY(x) + 16 || inDune(x, y);
  const nearSea = (x, y) => (inDune(x, y) ? 1.25 : Math.max(0, Math.min(1, (y - shoreY(x) - 16) / 34)));
  const ground = (x, y) => dry(x, y) && y < bottomLimit(snow);
  const snowy = snowGround(r, { mask: ground, snow, seed: 'bg.shore', box: [0, 140, 180, 320], thresholdMul: nearSea });
  frostSpeckle(r, { mask: ground, frost: p.frost * 0.5, box: [0, 140, 180, 320], skip: snowy });

  wrackLine(r, createRng('bg.shore:wrack'));

  // --- tide pool and rocks (right) ---
  const pool = ellipse(127, 230, 11, 3.4);
  r.fill(ellipse(127, 230.5, 13, 4.8), wet[1]);
  r.fill(pool, (x, y) => (y < 229 ? water(1, x, y) : bayer(x, y) < 0.35 ? water(1, x, y) : water(0, x, y)));
  r.hline(121, 126, 230, FOAM[0]);
  r.hline(130, 132, 231, FOAM[0]);
  r.plot([[118, 231, ALGAE[1]], [119, 232, ALGAE[2]], [136, 229, ALGAE[0]], [135, 230, ALGAE[1]]]);
  const Rr = createRng('bg.shore:rocks');
  r.fill(ellipse(160, 226, 26, 4), (x, y) => (bayer(x, y) < 0.7 ? wet[2] : wet[1]));
  const back = boulder(r, [[158, 222], [162, 200], [168, 191], [175, 187], [182, 189], [182, 224]], ROCK, 'shore:back');
  const rockA = boulder(r, [[136, 226], [138, 214], [143, 207], [149, 203], [166, 203], [172, 209], [178, 214], [182, 216], [182, 229], [140, 229]], ROCK, 'shore:a');
  seaweed(r, Rr, rockA, 138, 180, 217, 13);
  seaweed(r, Rr, back, 170, 180, 208, 6);
  r.fill(ellipse(162, 253, 21, 3.4), (x, y) => (bayer(x, y) < 0.6 ? sand[3] : sand[2]));
  const rockB = boulder(r, [[143, 251], [146, 244], [152, 239], [172, 239], [177, 243], [182, 245], [182, 254], [147, 254]], ROCK, 'shore:b');
  seaweed(r, Rr, rockB, 145, 180, 246, 9);
  r.plot([[147, 212], [148, 213], [152, 210], [161, 211], [162, 210], [169, 213], [156, 244], [163, 243], [168, 244], [173, 199], [174, 200], [171, 203]], '#fff6e6'); // barnacles
  r.plot([[145, 214], [146, 215], [146, 216], [158, 208], [158, 209], [159, 210], [170, 196], [170, 197], [171, 198]], ROCK[3]);
  // foam around the foot of the rock that stands in the last wave
  for (let x = 128; x < 142; x++) if (hash2(x, 1, 97) < 0.7) r.set(x, 205 + Math.round(Math.sin(x)), FOAM[0]);
  for (const [t, seed] of [[back, 'back'], [rockA, 'a'], [rockB, 'b']]) snowCap(r, { shape: t, snow: snow * 0.8, seed: `shore:${seed}` });

  // --- dune plants behind the fence, fence, tall post of the perch ---
  const grass = rampFn(stageRamp(S.stages.grass, MARRAM));
  const Rg = createRng('bg.shore:marram');
  const ears = 0.45 * Math.max(p.summerFlowers, 1 - p.cold) * (p.springFlowers > 0.9 ? 0.4 : 1);
  const clump = (x, y, h, n) => bladeClump(r, Rg, x, y, h, n, grass, { frost: p.frost, ears });
  for (const [x, y, h, n] of [[3, 153, 22, 13], [14, 153, 15, 8], [29, 159, 19, 12], [42, 172, 13, 8], [8, 176, 15, 9], [54, 184, 10, 6], [33, 186, 11, 7]]) clump(x, y, h, n);
  const base = (x) => 213 + x * 0.1 + 1.6 * Math.sin(x * 0.12);
  const pales = ganivelle(r, createRng('bg.shore:fence'), 0, 97, base);
  snowCap(r, { shape: pales, snow, seed: 'shore:pales', box: [0, 180, 100, 226], minCols: 1 });
  // sand blown against the fence
  for (let x = 0; x < 100; x++) {
    const y = Math.round(base(x)) - 1 + Math.round(1.6 * Math.sin(x * 0.23 + 1));
    for (let j = 0; j < 5; j++) r.set(x, y + j, j === 0 ? sand[0] : j < 3 ? sand[1] : bayer(x, y + j) < 0.5 ? sand[1] : sand[0]);
    if (snow > 0.12 && hash2(x >> 2, 5, 61) < snow * 2) r.set(x, y, SNOW.light);
  }
  const pp = perchPost(r, 23, 176, 7, 42, 183, 190, { moss: false });
  snowCap(r, { shape: pp, snow, seed: 'shore:post', minCols: 1 });
  snowFoot(r, 21, 31, 218, snow);
  r.hline(21, 31, 218, sand[1]);
  for (const [x, y, h, n] of [[5, 226, 20, 12], [44, 225, 12, 8], [92, 226, 12, 8], [18, 238, 13, 8]]) clump(x, y, h, n);

  // --- flowers of the dune ---
  const Rf = createRng('bg.shore:flowers');
  for (const [x, y] of [[33, 238], [66, 232], [8, 250], [80, 236]]) {
    const leaf = Rf.next();
    if (leaf < 0.25 + p.foliage) seaHolly(r, x, y, leaf < p.summerFlowers);
  }
  for (const [x, y] of [[50, 240], [23, 249], [74, 226], [56, 228]]) if (Rf.next() * 0.9 < p.summerFlowers) seaStock(r, x, y);
  for (let i = 0; i < 16; i++) {
    const x = Rf.int(4, 96);
    const y = Rf.int(224, 256);
    if (Rf.next() < p.springFlowers) dunePansy(r, x, y);
  }
  snowBottomRow(r, snow);
}

/** Foreground: a low bank of sand with ripples, marram in both corners. */
export function paintShoreForeground(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const snow = localSnow(p, 'mild');
  const R = createRng('fg.shore');
  const sand = SAND.map((c) => mixHex(c, '#d8d4d6', 0.3 * p.cold));
  const top = (x) => 55 - 7 * Math.exp(-(x * x) / 900) - 6 * Math.exp(-((180 - x) ** 2) / 700) + 1.2 * Math.sin(x * 0.11);
  const grass = rampFn(stageRamp(S.stages.grass, MARRAM));
  const ears = 0.4 * (1 - p.cold * 0.6);
  const clump = (x, y, h, n) => bladeClump(r, R, x, y, h, n, grass, { frost: p.frost, ears });
  clump(2, 60, 40, 15);
  clump(172, 60, 34, 14);
  for (let x = 0; x < 180; x++) {
    const t = Math.round(top(x));
    for (let y = t; y < 64; y++) r.set(x, y, y === t ? '#fff6e0' : y < t + 3 ? sand[0] : bayer(x, y) < (y - t) / 14 ? sand[1] : sand[0]);
  }
  if (snow > 0) snowGround(r, { mask: (x, y) => y >= Math.round(top(x)) && y < 63, snow, seed: 'fg.shore', box: [0, 40, 180, 64] });
  clump(18, 61, 20, 9);
  clump(156, 62, 17, 8);
  r.hline(0, 179, 63, sand[1]);
  if (0.3 < p.summerFlowers) seaHolly(r, 34, 58, true);
  if (0.5 < p.summerFlowers) seaStock(r, 142, 60);
  r.plot(FLOTSAM.cockle.map(([dx, dy, c]) => [62 + dx, 58 + dy, c]));
  r.plot(FLOTSAM.mussel.map(([dx, dy, c]) => [118 + dx, 59 + dy, c]));
}
