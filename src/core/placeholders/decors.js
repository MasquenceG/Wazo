/**
 * Procedural, deterministic placeholder decors (180x320) and foregrounds
 * (180x64). Layout of docs/GDD.md §4.6: sky 0-120, middle 120-220, ground
 * 220-320. Colours from art/_palette_wazo.pxs plus a few decor extras.
 *
 * v1.2 (real seasons, GDD §4.9): every painter receives the SeasonState of the day
 * (`paint(r, { season })`, null = the summer of reference) and paints the decor of that
 * day itself: ramps of the day (sky, grass, meadow, far, leaf, mist, water), bare-branch
 * skeletons under the crowns, foliage by tufts, snow on the ground and snow caps, frost,
 * ice, evergreens, and the seasonal elements on stable thresholds (rule 1: same draws in
 * the same order whatever the date; the season only decides IF an element is drawn and
 * in which colour). Tools: ./season-kit.js.
 */
import { ellipse, polygon, or, ellipseTone, bayer, mixHex } from '../raster.js';
import { createRng } from '../prng.js';
import {
  SNOW, FROST, BARE, FIR, HOLLY, HOLLY_BERRY, IVY, STRAW, DRY_EARS, TREE_BLOSSOM, APPLE_GREEN, APPLE_RED, SNOWDROP,
  CROCUS_VIOLET, CROCUS_YELLOW, BLUEBELL, LOOSESTRIFE, YELLOW,
  seasonOrReference, tone, skyColors, mixRamp, noise, keepTest, stageWeight, createMask, maskOf,
  snowGround, snowCap, snowFoot, frostSpeckle, iceSheet, growBranches, stampBranches, drawBranches, twigPoints, hash2,
} from './season-kit.js';

export const P = {
  K: '#2e1d26', k: '#6b4344', W: '#fff6e6', w: '#c8d2ea',
  v: '#b5dc63', V: '#6cb04a', F: '#3a7d44', f: '#24513f',
  t: '#d9a066', T: '#a0663d', d: '#66402c', y: '#ecd29b',
  s: '#c3b8b5', S: '#8c8088', c: '#c7ecf7', C: '#86c8ec',
  a: '#a6e0f0', A: '#4a95d1', N: '#2c5f99',
  p: '#f7a1bf', Y: '#ffd84f', L: '#a184d8', o: '#ffd37a', O: '#f29e3b', U: '#b45f2b',
};
const POPPY = ['#ff8a6a', '#e0503c', '#a02e26'];
const CORNFLOWER = ['#9cb4ff', '#5f86e8', '#3a56b0'];
const DAISY = ['#ffffff', '#fff6e6', '#c8d2ea'];
const CLOVER = ['#ffffff', '#f4f0ff', '#d8d0e8'];
/** Mid and dark tones of the golden, russet and brown leaf ramps (dead leaves, GDD §4.9). */
const DEAD_LEAVES = [['#dca83e', '#a6772a'], ['#d06a30', '#96402a'], ['#9a7048', '#6a4a30']];
const BARK_BRANCH = { light: '#a0663d', mid: '#7a4a30', dark: '#56362a', twig: BARE.twig };

export const BG_W = 180;
export const BG_H = 320;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * (i, x, y) => colour of tone i of a ramp: a plain array, a ramp of the day (2x2 Bayer
 * fade between its stages) or, with `turn`, a fade by tufts (foliage turning).
 */
export function rampFn(ramp, turn = null) {
  if (Array.isArray(ramp)) return (i) => ramp[Math.min(i, ramp.length - 1)];
  const last = ramp.to.length - 1;
  if (ramp.t >= 1) return (i) => ramp.to[Math.min(i, last)];
  if (ramp.t <= 0) return (i) => ramp.from[Math.min(i, last)];
  if (turn) return (i, x, y) => (turn(x, y) ? ramp.to : ramp.from)[Math.min(i, last)];
  return (i, x, y) => tone(ramp, i, x, y);
}

/** Vertical gradient of colour bands with short ordered-dither transitions. */
export function vgrad(r, y0, y1, colors, x0 = 0, x1 = r.width) {
  const fn = (i) => colors[i];
  vgradTones(r, y0, y1, fn, colors.map((_, i) => i), x0, x1);
}

/** Same as vgrad through tone indices `idx` of a colour function (ramps of the day). */
export function vgradTones(r, y0, y1, fn, idx, x0 = 0, x1 = r.width) {
  const n = idx.length - 1;
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = Math.min(1, Math.max(0, (t - i - 0.5) * 3 + 0.5));
    for (let x = x0; x < x1; x++) r.set(x, y, f > bayer(x, y) ? fn(idx[i + 1], x, y) : fn(idx[i], x, y));
  }
}

export function cloud(r, cx, cy, size, R) {
  const n = 3 + Math.floor(size / 6);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const px = cx + (i - (n - 1) / 2) * size * 0.62 + R.range(-1, 1);
    const pr = size * (0.45 + 0.35 * Math.sin((i / (n - 1 || 1)) * Math.PI)) + R.range(0, 1.5);
    puffs.push(ellipse(px, cy - pr * 0.35, pr, pr * 0.82));
  }
  const bottom = cy + size * 0.28;
  const shape = or(...puffs);
  const test = (x, y) => y < bottom && shape(x, y);
  r.fill(test, (x, y) => {
    if (y >= bottom - 2 || !shape(x + 1, y + 3)) return P.w;
    if (!shape(x - 1, y - 2)) return '#ffffff';
    return P.W;
  }, shape.box);
}

/**
 * Hill: top row (and a dithered 3-px band) in tone i0, below in tone i1.
 * colors = plain array or colour function (i, x, y) of a ramp of the day.
 */
export function hill(r, fn, colors, y1, x0 = 0, x1 = r.width, [i0, i1] = [0, 1]) {
  const col = typeof colors === 'function' ? colors : (i) => colors[i];
  for (let x = x0; x < x1; x++) {
    const top = Math.round(fn(x));
    for (let y = Math.max(0, top); y < y1; y++) {
      const c = y === top ? col(i0, x, y) : y < top + 3 && bayer(x, y) < 0.5 ? col(i0, x, y) : col(i1, x, y);
      r.set(x, y, c);
    }
  }
}

/**
 * Rounded leafy crown made of shaded blobs, outlined. `ramp` = plain array or ramp of the
 * day; `keep` = foliage test (tufts kept), `turn` = colour turning test. The random draws
 * never depend on keep / turn (rule 1). Returns the full shape test (+ .eff = kept pixels).
 */
export function crown(r, blobs, ramp, outlineC, R, { leaves = true, keep = null, turn = null } = {}) {
  const shapes = blobs.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry || rx));
  const tones = blobs.map(([x, y, rx, ry]) => ellipseTone(x, y, rx, ry || rx, 0, { light: 0.5, shadow: 0.18 }));
  const all = or(...shapes);
  const box = all.box;
  const col = rampFn(ramp, turn);
  const eff = keep ? (x, y) => all(x, y) && keep(x, y) : all;
  r.fill(eff, (x, y) => {
    for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i](x, y)) return col(tones[i](x, y), x, y);
    return undefined;
  }, box);
  if (leaves) {
    const count = Math.floor(((box[2] - box[0]) * (box[3] - box[1])) / 18);
    for (let i = 0; i < count; i++) {
      const x = Math.floor(R.range(box[0], box[2]));
      const y = Math.floor(R.range(box[1], box[3]));
      if (!all(x, y) || !all(x + 2, y + 1)) continue;
      let tn = 1;
      for (let k = shapes.length - 1; k >= 0; k--) if (shapes[k](x, y)) { tn = tones[k](x, y); break; }
      const pick = tn === 0 ? 1 : tn === 1 ? (R.chance(0.5) ? 0 : 2) : 1;
      const third = R.chance(0.5);
      if (eff(x, y)) r.set(x, y, col(pick, x, y));
      if (eff(x + 1, y)) r.set(x + 1, y, col(pick, x + 1, y));
      if (third && eff(x + 1, y - 1)) r.set(x + 1, y - 1, col(pick, x + 1, y - 1));
    }
  }
  if (outlineC) {
    // outline on the silhouette of the crown; the edges of the gaps of a thinning crown (spring,
    // autumn) only get the shade tone (v1.2 QA: outlined holes looked like Swiss cheese)
    const oc = typeof outlineC === 'function' ? outlineC : () => outlineC;
    const pts = [];
    for (let y = box[1]; y < box[3]; y++) {
      for (let x = box[0]; x < box[2]; x++) {
        if (!eff(x, y)) continue;
        const out = !all(x + 1, y) || !all(x, y + 1) || !all(x - 1, y) || !all(x, y - 1);
        const gap = !out && keep && (!eff(x + 1, y) || !eff(x, y + 1) || !eff(x - 1, y) || !eff(x, y - 1));
        if (out) pts.push(x, y, 1);
        else if (gap) pts.push(x, y, 0);
      }
    }
    for (let i = 0; i < pts.length; i += 3) r.set(pts[i], pts[i + 1], pts[i + 2] ? oc(pts[i], pts[i + 1]) : col(2, pts[i], pts[i + 1]));
  }
  all.eff = eff;
  return all;
}

/**
 * Foliage keep test of a crown made of ellipse blobs: thins from the rim inwards, ragged by
 * noise (stable threshold: kept if 0.6 × noise + 0.4 × rim < p), so a half-bare crown keeps
 * leafy clumps around its heart instead of round holes (v1.2 QA). p = 1 → all, 0 → none.
 */
export function crownKeep(seed, p, blobs, cell = 6) {
  if (p >= 1) return () => true;
  if (p <= 0) return () => false;
  const n = noise(seed, cell, cell);
  const rim = (x, y) => {
    let d = 0;
    for (const [cx, cy, rx, ry = rx] of blobs) {
      const v = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
      if (v > d) d = v;
    }
    return 1 - Math.sqrt(d);
  };
  return (x, y) => 0.6 * n(x, y) + 0.4 * rim(x, y) < p;
}

export function tuft(r, x, y, light, dark) {
  r.set(x, y, dark);
  r.set(x, y - 1, light);
  r.set(x - 1, y, dark);
  r.set(x + 1, y - 1, light);
  r.set(x + 2, y, dark);
}

/**
 * Grass field: gradient of a ramp (plain or of the day) and tufts. With draw = false the
 * tufts are returned (drawn later, over the snow: drawTufts). Each tuft has its draw u.
 */
export function grassField(r, y0, y1, ramp, R, density = 0.02, { draw = true } = {}) {
  const col = rampFn(ramp);
  vgradTones(r, y0, y1, col, [0, 1, 1, 2]);
  const n = Math.floor((y1 - y0) * r.width * density);
  const tufts = [];
  for (let i = 0; i < n; i++) {
    const x = R.int(1, r.width - 2);
    const y = R.int(y0 + 3, y1 - 1);
    const depth = (y - y0) / (y1 - y0);
    tufts.push({ x, y, light: depth < 0.5 ? 0 : 1, u: R.next() });
  }
  if (draw) drawTufts(r, tufts, col);
  return tufts;
}

/** Tufts over the ground: hidden in snow if u < snow, frosted tips if u < frost. */
export function drawTufts(r, tufts, col, { snow = 0, frost = 0, snowy = null } = {}) {
  for (const t of tufts) {
    if (snowy && snow > 0 && t.u < snow && snowy(t.x, t.y)) continue;
    const light = t.u < frost ? FROST.light : col(t.light, t.x, t.y - 1);
    tuft(r, t.x, t.y, light, col(2, t.x, t.y));
  }
}

export function flower(r, x, y, ramp, center = P.Y) {
  r.set(x, y - 1, ramp[0]);
  r.set(x - 1, y, ramp[1]);
  r.set(x + 1, y, ramp[1]);
  r.set(x, y + 1, ramp[2]);
  r.set(x, y, center);
}

export function stem(r, x, y, h, c = P.F) {
  for (let i = 0; i < h; i++) r.set(x, y + i, c);
}

/** Snowdrop (white bell on a green stem). */
function snowdrop(r, x, y) {
  r.plot([[x, y - 3, SNOWDROP[2]], [x, y - 2, SNOWDROP[2]], [x + 1, y - 4, SNOWDROP[2]], [x + 1, y - 3, SNOWDROP[0]], [x + 1, y - 2, SNOWDROP[1]], [x, y - 1, SNOWDROP[2]], [x - 1, y, SNOWDROP[2]], [x, y, SNOWDROP[2]]]);
}

/** Crocus cup (violet or yellow). */
function crocus(r, x, y, ramp) {
  r.plot([[x, y - 3, ramp[0]], [x - 1, y - 2, ramp[0]], [x, y - 2, ramp[1]], [x + 1, y - 2, ramp[0]], [x, y - 1, ramp[1]], [x, y, '#6cb04a'], [x - 1, y, '#6cb04a']]);
}

/** Dead leaf: 2 px of a golden / russet / brown tone. */
export function deadLeaf(r, x, y, k) {
  const [m, d] = DEAD_LEAVES[k % 3];
  r.set(x, y, m);
  r.set(x + 1, y, d);
}

/** Apple 3x3 with its stem (green → red). */
function apple(r, x, y, ramp) {
  r.plot([[x + 1, y, ramp[1]], [x, y + 1, ramp[1]], [x + 1, y + 1, ramp[0]], [x + 2, y + 1, ramp[1]], [x + 1, y + 2, ramp[2]], [x + 2, y + 2, ramp[2]], [x, y + 2, ramp[1]], [x + 1, y - 1, P.d]]);
}

/** Blossom bunch of 3 to 5 px. */
/** A bunch of n (1-9) blossoms around (x, y): pink heart, white and pale pink petals. */
export function blossomBunch(r, x, y, n) {
  const pts = [[0, 0], [1, 0], [0, -1], [-1, 0], [1, -1], [-1, -1], [0, 1], [2, 0], [-1, 1]];
  for (let i = 0; i < Math.min(n, pts.length); i++) r.set(x + pts[i][0], y + pts[i][1], i === 0 ? TREE_BLOSSOM[2] : i % 2 ? TREE_BLOSSOM[0] : TREE_BLOSSOM[1]);
}

/** Shaded wooden post (w x h) with a light left edge and dark right edge. Returns its rect test. */
export function post(r, x, y, w, h) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const c = i === 0 ? P.t : i === w - 1 ? P.d : j < 2 ? P.t : P.T;
      r.set(x + i, y + j, c);
    }
  }
  r.hline(x, x + w - 1, y, P.t);
  r.set(x + w - 1, y, P.T);
  for (let j = 4; j < h - 2; j += 7) r.set(x + 1 + (j % 2), y + j, P.d);
  const t = (px, py) => px >= x && px < x + w && py >= y && py < y + h;
  t.box = [x - 1, y - 3, x + w + 1, y + h];
  return t;
}

/**
 * Weathered post the perch branch is tied to (decors without a tree there):
 * outline, split top with moss, rope ties just above / below the branch rows
 * [b0, b1] (the perch sprite's left end overlaps the post's right edge).
 * Returns the test of its top (for the snow cap).
 */
export function perchPost(r, x, y, w, h, b0, b1, { moss = true } = {}) {
  const top = moss ? (i) => y + [1, 0, 2, 0, 1, 0, 2, 1][i % 8] : () => y;
  for (let i = 0; i < w; i++) {
    for (let yy = top(i); yy < y + h; yy++) {
      let c = P.T;
      if (i === 0 || i === w - 1 || yy === top(i)) c = P.K;
      else if (i === 1) c = P.t;
      else if (i === w - 2) c = P.d;
      else if ((yy - y) % 9 === 5 && i === 2) c = P.d;
      r.set(x + i, yy, c);
    }
  }
  if (moss) for (let i = 1; i < w - 1; i++) r.set(x + i, top(i) + 1, i % 3 ? P.V : P.v);
  else r.hline(x + 1, x + w - 2, y + 1, P.t);
  for (const yy of [b0 - 2, b1 + 2]) {
    r.hline(x + 1, x + w - 2, yy, P.y);
    for (let i = 1; i < w - 1; i += 2) r.set(x + i, yy, P.t);
  }
  const t = (px, py) => px >= x && px < x + w && py >= top(px - x) && py < y + h;
  t.box = [x - 1, y - 3, x + w + 1, y + 6];
  return t;
}

function rail(r, x0, x1, y, h = 3) {
  for (let x = x0; x <= x1; x++) {
    r.set(x, y, P.t);
    for (let j = 1; j < h - 1; j++) r.set(x, y + j, P.T);
    r.set(x, y + h - 1, P.d);
  }
  const t = (px, py) => px >= x0 && px <= x1 && py >= y && py < y + h;
  t.box = [x0, y - 3, x1 + 1, y + h];
  return t;
}

function pebble(r, x, y, big, snowy) {
  r.set(x, y, P.s);
  r.set(x + 1, y, P.S);
  if (big) {
    r.set(x, y - 1, snowy ? SNOW.light : P.s);
    r.set(x + 1, y - 1, snowy ? SNOW.light : P.s);
    r.set(x + 2, y, P.S);
  } else if (snowy) {
    r.set(x, y, SNOW.light);
  }
}

/** Lightens pixels inside a test towards `to` by `t` (for light rays, reflections). */
export function tint(r, test, to, t, box = [0, 0, r.width, r.height]) {
  const cache = new Map();
  for (let y = box[1]; y < box[3]; y++) {
    for (let x = box[0]; x < box[2]; x++) {
      if (!test(x, y)) continue;
      const p = r.get(x, y);
      if (!p || p[3] === 0) continue;
      const key = (p[0] << 16) | (p[1] << 8) | p[2];
      let c = cache.get(key);
      if (!c) {
        c = mixHex(`#${key.toString(16).padStart(6, '0')}`, to, t);
        cache.set(key, c);
      }
      r.set(x, y, c);
    }
  }
}

export function sky(r, y1, R, clouds, S) {
  vgrad(r, 0, y1, skyColors(S.ramps.sky));
  for (const [x, y, s] of clouds) cloud(r, x, y, s, R);
}

export function barkTrunk(r, shape, box, lightEdgeX, R) {
  r.fill(shape, (x, y) => {
    if (!shape(x + 1, y) || !shape(x + 2, y)) return P.d;
    if (!shape(x - 1, y) || !shape(x - 2, y)) return P.t;
    return P.T;
  }, box);
  // bark: wavy dark lines
  for (let i = 0; i < 26; i++) {
    let x = R.int(box[0], box[2]);
    let y = R.int(box[1], box[3]);
    const len = R.int(4, 12);
    for (let j = 0; j < len; j++) {
      if (shape(x, y) && shape(x - 2, y) && shape(x + 2, y)) r.set(x, y, P.d);
      y += 1;
      if (R.chance(0.3)) x += R.chance(0.5) ? 1 : -1;
    }
  }
  r.fill((x, y) => shape(x, y) && (!shape(x - 1, y) || !shape(x + 1, y)), P.K, box);
}

/** Leaf ramp of the day with its clumped turning test (trees turn by tufts, rule 2). */
export function leafOf(S, seed, darken = 0) {
  const ramp = darken ? mixRamp(S.ramps.leaf, '#1e3a2a', darken) : S.ramps.leaf;
  const turn = keepTest(`${seed}:turn`, S.ramps.leaf.t, 5);
  const col = rampFn(ramp, turn);
  return { ramp, turn, outline: (x, y) => col(3, x, y) };
}

/** Straw fade of reeds / tall grass: from green to straw when the grass stage is golden or winter. */
function strawWeight(S) {
  return stageWeight(S.stages.grass, 'golden') + stageWeight(S.stages.grass, 'winter');
}

/** Ground snow stops above the bottom row while patchy (rule 7: only repeatable flats there). */
export const bottomLimit = (snow) => (snow >= 0.5 ? 320 : 319);

/**
 * Bottom row: repeated on tall phones (rule 7). Uniform white from snow 0.5; otherwise its most
 * frequent colour (a dithered fade between two stages would repeat as vertical stripes).
 */
export function snowBottomRow(r, snow) {
  const y = r.height - 1;
  if (snow >= 0.5) {
    r.hline(0, r.width - 1, y, SNOW.base);
    return;
  }
  const count = new Map();
  for (let x = 0; x < r.width; x++) {
    const px = r.get(x, y);
    const k = px ? `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}` : null;
    if (k) count.set(k, (count.get(k) || 0) + 1);
  }
  let best = null;
  for (const [k, n] of count) if (!best || n > count.get(best)) best = k;
  if (best) r.hline(0, r.width - 1, y, best);
}

// ---------------------------------------------------------------------------
// Le Verger
// ---------------------------------------------------------------------------

const ORCHARD_CANOPY = [
  [26, 26, 22, 18], [58, 24, 22, 17], [86, 44, 18, 15], [12, 58, 18, 16], [44, 56, 26, 20],
  [76, 76, 18, 14], [22, 92, 18, 14], [52, 94, 18, 13], [92, 72, 10, 9],
];
// Trunk: the two arms taper into the master branches (hidden by the crown in summer).
const ORCHARD_TRUNK = [
  [2, 320], [4, 304], [12, 296], [18, 250], [20, 200], [22, 160], [18, 120], [13, 92], [13, 80], [16, 74], [20, 74], [23, 84], [30, 116],
  [38, 136], [44, 128], [58, 104], [63, 96], [68, 97], [66, 104], [54, 134], [46, 152], [44, 200], [46, 250], [50, 296], [60, 304], [64, 320],
];
// The 7 master branches: from the two arms and the fork towards the crown's tufts.
const ORCHARD_LIMBS = [
  { pts: [[17, 78], [14, 60], [16, 42], [24, 26]], w0: 5, w1: 2 },
  { pts: [[16, 80], [9, 68], [4, 58]], w0: 4, w1: 2 },
  { pts: [[19, 104], [12, 98], [8, 92]], w0: 3, w1: 1 },
  { pts: [[47, 124], [44, 108], [44, 86], [46, 62], [52, 40], [58, 26]], w0: 5, w1: 2 },
  { pts: [[64, 100], [72, 82], [82, 62], [86, 46]], w0: 5, w1: 2 },
  { pts: [[65, 101], [78, 88], [92, 74]], w0: 4, w1: 2 },
  { pts: [[55, 118], [52, 104], [50, 94]], w0: 3, w1: 1 },
];
// The 2 apples of v1.0 + 4 (GDD: (44,296) and (58,306) lie on the trunk's foot: moved to (128,300) and (76,312)).
const ORCHARD_WINDFALL = [[70, 300], [96, 292], [128, 300], [76, 312], [84, 298], [110, 304]];

export function paintOrchard(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const R = createRng('bg.orchard');
  sky(r, 150, R, [[128, 30, 14], [168, 72, 9], [96, 82, 7]], S);
  const farCol = rampFn(S.ramps.far);
  const hill1 = (x) => 122 + 5 * Math.sin(x * 0.035 + 1) + 3 * Math.sin(x * 0.09);
  hill(r, hill1, farCol, 170, 0, r.width, [0, 1]);
  hill(r, (x) => 136 + 4 * Math.sin(x * 0.05 + 2.5) + 2 * Math.sin(x * 0.13), farCol, 170, 0, r.width, [1, 2]);
  const farTrees = [];
  for (let x = 92; x < 190; x += 13) farTrees.push([x + R.int(-3, 3), 134 + R.int(-3, 2)]);
  // meadow (middle plane) then ground
  const meadowCol = rampFn(S.ramps.meadow);
  const grassCol = rampFn(S.ramps.grass);
  const meadowTufts = grassField(r, 144, 228, S.ramps.meadow, R, 0.012, { draw: false });
  const groundTufts = grassField(r, 228, 320, S.ramps.grass, R, 0.03, { draw: false });
  for (let x = 0; x < 180; x++) if (bayer(x, 228) < 0.5) r.set(x, 228, meadowCol(2, x, 228));
  const trunk = polygon(ORCHARD_TRUNK);

  // --- ground flora (under the snow) ---
  const Rc = createRng('bg.orchard:clover');
  for (let i = 0; i < 26; i++) {
    const x = Rc.int(40, 175);
    const y = Rc.int(236, 315);
    const isFlower = Rc.chance(0.35);
    const u = Rc.next();
    r.plot([[x, y, grassCol(0, x, y)], [x + 1, y, grassCol(0, x + 1, y)], [x, y + 1, grassCol(1, x, y + 1)], [x + 1, y - 1, grassCol(2, x + 1, y - 1)]]);
    if (isFlower && u < p.summerFlowers) flower(r, x, y, CLOVER, P.p);
  }
  const Rd = createRng('bg.orchard:daisies');
  const midDaisy = Math.max(p.springFlowers, p.summerFlowers);
  for (let i = 0; i < 18; i++) {
    const x = Rd.int(70, 178);
    const y = Rd.int(150, 220);
    if (Rd.next() < midDaisy) flower(r, x, y, [P.W, P.W, P.w], P.Y);
  }
  const Rs = createRng('bg.orchard:spring');
  for (let i = 0; i < 22; i++) {
    const x = Rs.int(30, 176);
    const y = Rs.int(238, 316);
    if (Rs.next() >= p.springFlowers) continue;
    if (i < 14) flower(r, x, y, DAISY, P.Y);
    else flower(r, x, y, [YELLOW, YELLOW, '#e0a020'], '#e0a020');
  }
  const Rl = createRng('bg.orchard:leaves');
  for (let i = 0; i < 50; i++) {
    const x = Rl.int(0, 120);
    const y = Rl.int(232, 318);
    const k = Rl.int(0, 2);
    if (Rl.next() < p.fallen && !trunk(x, y)) deadLeaf(r, x, y, k);
  }

  // --- snow on the ground, frost ---
  const ground = (x, y) => y >= Math.round(hill1(x)) && y < bottomLimit(p.snow) && !trunk(x, y);
  const rootShadow = ellipse(36, 312, 34, 6);
  const snowy = snowGround(r, { mask: ground, snow: p.snow, seed: 'bg.orchard', box: [0, 110, 180, 320], shadow: (x, y) => rootShadow(x, y) });
  frostSpeckle(r, { mask: (x, y) => ground(x, y) && y > 144, frost: p.frost, box: [0, 140, 180, 320], skip: snowy });
  // root shadow on the grass (summer)
  if (!(p.snow > 0)) r.fill(ellipse(33, 312, 30, 5), (x, y) => (r.is(x, y, P.T) ? undefined : bayer(x, y) < 0.5 ? grassCol(2, x, y) : undefined));
  drawTufts(r, meadowTufts, meadowCol, { snow: p.snow, frost: p.frost, snowy });

  // --- far trees along the horizon (on the hills) ---
  const skyLast = skyColors(S.ramps.sky)[4];
  const farLeaf = mixRamp(S.ramps.leaf, skyLast, 0.35);
  farTrees.forEach(([cx, cy], i) => {
    r.rect(cx - 1, cy + 4, 2, 6, P.d);
    const keep = keepTest(`bg.orchard:far${i}`, p.foliage, 3);
    const shape = or(ellipse(cx, cy, 6, 5.5), ellipse(cx + 3, cy + 2, 4, 3.5));
    // bare crown: an irregular stipple of twigs (an ordered dither read as a grey mesh), denser at the heart
    r.fill(shape, (x, y) => (hash2(x, y, 77 + i) < 0.55 - 0.05 * Math.hypot(x - cx, (y - cy) * 1.2) ? BARE.far : undefined));
    crown(r, [[cx, cy, 6, 5.5], [cx + 3, cy + 2, 4, 3.5]], farLeaf, null, R, { leaves: false, keep });
    snowCap(r, { shape, snow: p.snow, seed: `far${i}` });
  });

  // --- fence (behind the tree) ---
  const rails = [rail(r, 54, 179, 193), rail(r, 54, 179, 205)];
  const posts = [62, 90, 118, 146, 174].map((x) => post(r, x, 186, 5, 36));
  const onPost = (x, y) => posts.some((t) => t(x, y));
  for (const t of rails) snowCap(r, { shape: t, snow: p.snow, seed: 'fence:rail', mode: 'above', blocked: onPost, minCols: 1 });
  for (const t of posts) snowCap(r, { shape: t, snow: p.snow, seed: 'fence:post', minCols: 1 });
  for (const x of [62, 90, 118, 146, 174]) snowFoot(r, x - 1, x + 5, 221, p.snow);

  // --- on the snow: bulbs, then windfall apples, then tufts poking through ---
  const Rb = createRng('bg.orchard:bulbs');
  const drops = Math.min(1, 1.6 * p.bulbs);
  const crocusP = (p.bulbs - 0.3) / 0.7;
  for (let i = 0; i < 24; i++) {
    const x = Rb.int(30, 130);
    const y = Rb.int(238, 312);
    const u = Rb.next();
    const violet = Rb.chance(0.6);
    if (trunk(x, y) || trunk(x + 1, y)) continue;
    if (i < 14 && u < drops) snowdrop(r, x, y);
    else if (i >= 14 && u < crocusP) crocus(r, x, y, violet ? CROCUS_VIOLET : CROCUS_YELLOW);
  }
  drawTufts(r, groundTufts, grassCol, { snow: p.snow, frost: p.frost, snowy });
  const Rw = createRng('bg.orchard:windfall');
  ORCHARD_WINDFALL.forEach(([x, y]) => {
    const u = Rw.next();
    if (u < p.windfall) {
      r.plot([[x, y, APPLE_RED[1]], [x + 1, y, APPLE_RED[0]], [x, y + 1, APPLE_RED[2]], [x + 1, y + 1, APPLE_RED[1]], [x + 2, y + 1, APPLE_RED[2]]]);
      if (snowy && snowy(x, y + 2)) r.set(x + 1, y + 2, SNOW.shade);
    }
  });

  // --- apple tree: skeleton under the crown, trunk, low branch, crown, blossoms, apples ---
  const canopyShape = or(...ORCHARD_CANOPY.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry)));
  const inCanopy = maskOf(canopyShape, [0, 0, 112, 112]);
  const Rt = createRng('bg.orchard:tree');
  const segs = ORCHARD_LIMBS.map((l) => ({ ...l, pts: l.pts.map(([x, y]) => [x + 0.5, y + 0.5]) }));
  // Only the twigs stay inside the crown's silhouette (they stop growing at its edge); the master
  // limbs run unbroken from the trunk's arms (v1.2 QA: clipped limbs floated in the winter sky).
  const within = (x, y) => inCanopy(x, y) && inCanopy(x, y - 2);
  for (const l of ORCHARD_LIMBS) {
    const [ex, ey] = l.pts[l.pts.length - 1];
    const [px, py] = l.pts[l.pts.length - 2];
    const a = Math.atan2(ey - py, ex - px);
    growBranches(Rt, ex + 0.5, ey + 0.5, a, 14, Math.max(1, l.w1), 4, { spread: 0.5, up: 0.3, shrink: [0.62, 0.8], within, out: segs });
    // side shoots every ~7 px along the limb, alternating sides, and short upright water sprouts
    let side = Rt.chance(0.5) ? -1 : 1;
    for (let k = 1; k < l.pts.length; k++) {
      const [ax, ay] = l.pts[k - 1];
      const [bx, by] = l.pts[k];
      const la = Math.atan2(by - ay, bx - ax);
      const len = Math.hypot(bx - ax, by - ay);
      for (let t = 5; t < len; t += 7) {
        const sx = ax + ((bx - ax) * t) / len + 0.5;
        const sy = ay + ((by - ay) * t) / len + 0.5;
        side = -side;
        growBranches(Rt, sx, sy, la + side * Rt.range(0.55, 0.95), Rt.range(8, 13), 1, 2, { spread: 0.55, up: 0.45, within, out: segs });
        if (Rt.chance(0.55)) {
          const h = Rt.int(3, 7);
          const lean = Rt.range(-1.2, 1.2);
          if (within(Math.round(sx + lean), Math.round(sy - h - 2))) segs.push({ pts: [[sx, sy], [sx + lean * 0.4, sy - h * 0.6], [sx + lean, sy - h - 1]], w0: 1, w1: 1 });
        }
      }
    }
  }
  barkTrunk(r, trunk, [0, 60, 80, 320], 0, R);
  // the limbs are drawn over the top of the arms (no flat cut stump), never deep inside the trunk
  const sk = stampBranches(segs, { clip: (x, y) => !trunk(x, y) || !trunk(x, y - 4) });
  drawBranches(r, sk, BARK_BRANCH, [0, 0, 112, 140]);
  // The branch leaves the trunk and reaches x = 76, where perch.branch (origin on the
  // perch point (104,176), so its left end at x = 72, rows 175-182) carries it on:
  // same thickness, outline rows 174 / 183, light top row, dark two bottom rows.
  const branch = polygon([[42, 175.6], [52, 176], [64, 174.4], [76.6, 173.8], [76.6, 184.2], [64, 184.8], [52, 188], [42, 191]]);
  r.fill(branch, (x, y) => {
    const inTrunk = (xx, yy) => trunk(xx, yy);
    if (inTrunk(x, y) && inTrunk(x + 2, y)) return undefined; // stays behind the trunk's bark
    const up = branch(x, y - 1) || inTrunk(x, y - 1);
    const down = branch(x, y + 1) || inTrunk(x, y + 1);
    if (!up || !down) return P.K;
    if (!branch(x, y - 2) && !inTrunk(x, y - 2)) return P.t;
    if (!branch(x, y + 2) || !branch(x, y + 3)) return P.d;
    return P.T;
  }, [40, 170, 80, 194]);
  r.plot([[54, 183], [55, 183], [56, 183], [66, 180], [67, 180], [49, 186], [50, 186]], P.d);
  r.plot([[60, 178], [61, 178], [70, 177]], P.t);
  // knot hole
  r.fill(ellipse(32, 238, 3, 4.5), P.K);
  r.fill(ellipse(32.5, 238.5, 1.8, 3), '#1e1418');
  // crown of the day
  const leaf = leafOf(S, 'bg.orchard');
  const keep = maskOf(crownKeep('bg.orchard:foliage', p.foliage, ORCHARD_CANOPY, 7), [0, 0, 112, 112]);
  const canopy = crown(r, ORCHARD_CANOPY, leaf.ramp, leaf.outline, R, { keep, turn: leaf.turn });
  // the leafy shoot on the low branch, close to the trunk (twigs when bare)
  r.line(46, 174, 50, 166, BARE.twig);
  r.line(50, 171, 55, 166, BARE.twig);
  r.line(47, 170, 44, 164, BARE.twig);
  const shoot = crown(r, [[52, 168, 6, 4.5], [47, 165, 4.5, 3.5]], leaf.ramp, leaf.outline, R, { keep: keepTest('bg.orchard:shoot', p.foliage, 3), turn: leaf.turn });
  // blossoms: 40 bunches on the twigs of the crown and on the shoot
  const twigs = twigPoints(segs, { maxW: 2, step: 2 }).filter(([x, y]) => canopyShape(x, y));
  const Rf = createRng('bg.orchard:blossom');
  for (let i = 0; i < 40; i++) {
    const onShoot = i >= 36;
    const pt = onShoot ? [Rf.int(44, 57), Rf.int(163, 170)] : twigs[Rf.int(0, twigs.length - 1)];
    const n = Rf.int(5, 9);
    if (Rf.next() < p.blossom && pt) blossomBunch(r, pt[0], pt[1], n);
  }
  // full bloom: small bunches on the other twig tips (stable threshold per twig point), so the
  // crown becomes a pink and white cloud around 15/04 (v1.2 QA: 40 bunches were barely visible)
  for (const [x, y] of twigs) {
    const u = hash2(x, y, 4057);
    if (u < 0.5 * p.blossom) blossomBunch(r, x, y, 2 + Math.floor(hash2(y, x, 4058) * 4));
  }
  // apples: the 16 of the tree (green, then red with their own ripening threshold) + the shoot's
  const Ra = createRng('bg.orchard:apples');
  for (let i = 0; i < 17; i++) {
    const pt = i === 16 ? [54, 167] : twigs[Ra.int(0, twigs.length - 1)];
    const u = Ra.next();
    const v = Ra.next();
    if (!pt || u >= p.fruit) continue;
    apple(r, pt[0] - 1, pt[1] + 1, v < p.ripe ? APPLE_RED : APPLE_GREEN);
  }
  // snow on the branches, the trunk, the low branch, what remains of the crown
  const skel = (x, y) => sk.thick(x, y) || sk.twig(x, y);
  const blockedBy = (x, y) => trunk(x, y) || canopy.eff(x, y);
  snowCap(r, { shape: skel, snow: p.snow, seed: 'bg.orchard:twigs', box: [0, 0, 112, 140], mode: 'above', blocked: blockedBy, minCols: 1 });
  snowCap(r, { shape: trunk, snow: p.snow, seed: 'bg.orchard:trunk', box: [0, 60, 80, 319], blocked: (x, y) => canopy.eff(x, y) || sk.thick(x, y) });
  snowCap(r, { shape: branch, snow: p.snow, seed: 'bg.orchard:branch', box: [40, 168, 80, 194] });
  snowCap(r, { shape: canopy.eff, snow: p.snow, seed: 'bg.orchard:crown', box: canopy.box });
  snowCap(r, { shape: shoot.eff, snow: p.snow, seed: 'bg.orchard:shoot', box: shoot.box });
  // tall grass at the bottom (white from snow 0.5)
  for (let x = 0; x < 180; x += 2) {
    const h = 3 + Math.round(3 * Math.abs(Math.sin(x * 0.7)));
    for (let j = 0; j < h; j++) {
      const xx = x + (j > h / 2 ? 1 : 0);
      const c = p.snow >= 0.5 ? (j > h - 2 ? SNOW.light : SNOW.base) : j > h - 2 ? grassCol(0, xx, 319 - j) : grassCol(1, xx, 319 - j);
      r.set(xx, 319 - j, c);
    }
  }
  snowBottomRow(r, p.snow);
}

// ---------------------------------------------------------------------------
// La Mare
// ---------------------------------------------------------------------------

/** A fir tree of `tiers` stacked triangles (always green), snow on each tier. Returns its shape. */
function firTree(r, cx, top, h, w, snow, seed) {
  const tiers = Math.max(3, Math.round(h / 9));
  const shapes = [];
  for (let i = 0; i < tiers; i++) {
    const ty = top + (i * h) / (tiers + 0.6);
    const by = ty + h / tiers + 4;
    const hw = (w / 2) * (0.35 + (0.65 * (i + 1)) / tiers);
    shapes.push(polygon([[cx, ty], [cx + hw, by], [cx + hw * 0.5, by - 1], [cx, by + 0.5], [cx - hw * 0.5, by - 1], [cx - hw, by]]));
  }
  const all = or(...shapes);
  r.vline(Math.floor(cx), top + h - 2, top + h + 4, P.d);
  r.fill(all, (x, y) => {
    let k = 0;
    for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i](x, y)) { k = i; break; }
    const left = x < cx;
    const lower = !shapes[k](x, y + 2);
    return lower ? FIR[2] : left ? FIR[0] : FIR[1];
  }, all.box);
  r.fill((x, y) => all(x, y) && (!all(x - 1, y) || !all(x + 1, y)), FIR[2], all.box);
  snowCap(r, { shape: all, snow: snow * 1.15, seed, minCols: 1 });
  return all;
}

export function paintPond(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const R = createRng('bg.pond');
  sky(r, 140, R, [[46, 36, 13], [140, 58, 10], [104, 22, 6]], S);
  const farCol = rampFn(S.ramps.far);
  const hillTop = (x) => 116 + 4 * Math.sin(x * 0.04);
  hill(r, hillTop, farCol, 160, 0, r.width, [0, 1]);
  // bare silhouettes of the far bank (always painted, behind the round crowns)
  const Rs = createRng('bg.pond:bare');
  const bareTrees = [];
  for (const [bx, h] of [[60, 34], [100, 30], [128, 36]]) {
    const segs = [];
    growBranches(Rs, bx, 140, -Math.PI / 2, h * 0.45, 2, 3, { spread: 0.7, up: 0.3, out: segs });
    const sk = stampBranches(segs);
    drawBranches(r, sk, { light: BARE.pondLight, mid: BARE.pondDark, dark: BARE.pondDark, twig: BARE.pondLight });
    const shape = (x, y) => sk.thick(x, y) || sk.twig(x, y);
    bareTrees.push(shape);
    snowCap(r, { shape, snow: p.snow, seed: `pond:bare${bx}`, mode: 'above', minCols: 1, box: [bx - 30, 90, bx + 30, 142] });
  }
  // tree line (round crowns: foliage of the day) over a stipple of bare twigs, seen when the leaves are gone
  const blobs = [];
  for (let x = -6; x < 190; x += 11) blobs.push([x + R.int(-2, 2), 132 + R.int(-5, 4), R.range(8, 11), R.range(9, 12)]);
  const lineShape = or(...blobs.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry)));
  const twigDot = (x, y) => lineShape(x, y) && hash2(x, y, 515) < 0.22 + 0.4 * Math.max(0, Math.min(1, (y - 122) / 20));
  r.fill(twigDot, (x, y) => (hash2(y, x, 516) < 0.3 ? BARE.pondLight : BARE.pondDark), lineShape.box);
  const leaf = leafOf(S, 'bg.pond');
  const line = crown(r, blobs, leaf.ramp, leaf.outline, R, { keep: maskOf(crownKeep('bg.pond:foliage', p.foliage, blobs, 6), lineShape.box), turn: leaf.turn });
  snowCap(r, { shape: line.eff, snow: p.snow, seed: 'pond:line', box: line.box });
  // two evergreen firs: the right one carries the nest (150,128) in winter
  const fir1 = firTree(r, 151, 90, 50, 24, p.snow, 'pond:fir1');
  const fir2 = firTree(r, 26, 104, 38, 17, p.snow, 'pond:fir2');
  const standing = (x, y) => line.eff(x, y) || twigDot(x, y) || fir1(x, y) || fir2(x, y) || bareTrees.some((t) => t(x, y));
  const meadowCol = rampFn(S.ramps.meadow);
  const farTufts = grassField(r, 150, 210, S.ramps.meadow, R, 0.015, { draw: false });
  // water
  const top = (x) => 204 + 2 * Math.sin(x * 0.08) + 1.5 * Math.sin(x * 0.21);
  const bottom = (x) => 262 + 3 * Math.sin(x * 0.06 + 1) + 1.5 * Math.sin(x * 0.19);
  const waterCol = rampFn(S.ramps.water);
  const grassCol = rampFn(S.ramps.grass);
  for (let x = 0; x < 180; x++) {
    const t0 = Math.round(top(x));
    const b0 = Math.round(bottom(x));
    for (let y = t0; y <= b0; y++) {
      const depth = (y - t0) / (b0 - t0);
      let c = depth < 0.18 ? (bayer(x, y) < 0.6 ? waterCol(0, x, y) : waterCol(1, x, y)) : depth < 0.75 ? waterCol(1, x, y) : bayer(x, y) < (depth - 0.75) * 4 ? waterCol(2, x, y) : waterCol(1, x, y);
      if (y === t0) c = grassCol(2, x, y);
      r.set(x, y, c);
    }
    r.set(x, b0 + 1, P.y);
  }
  // far bank snow (meadow), with the tufts poking through
  const farGround = (x, y) => y >= 150 && y < Math.round(top(x)) && !standing(x, y);
  // never over the firs, the bare silhouettes nor the tree line (v1.2 QA: the snow cut the right fir in two)
  const farSnow = snowGround(r, { mask: (x, y) => y >= Math.round(hillTop(x)) && y < Math.round(top(x)) && !standing(x, y), snow: p.snow, seed: 'bg.pond:far', box: [0, 110, 180, 212] });
  frostSpeckle(r, { mask: farGround, frost: p.frost, box: [0, 146, 180, 212], skip: farSnow });
  drawTufts(r, farTufts, meadowCol, { snow: p.snow, frost: p.frost, snowy: farSnow });
  const isWater = (x, y) => y > Math.round(top(x)) && y <= Math.round(bottom(x));
  // ripples (open water only, drawn before the ice)
  for (let i = 0; i < 40; i++) {
    const x = R.int(4, 170);
    const y = R.int(212, 256);
    const len = R.int(3, 10);
    const light = R.chance(0.7);
    const mid = waterCol(1, x, y);
    if (r.is(x, y, mid) && r.is(x + len, y, waterCol(1, x + len, y))) r.hline(x, x + len, y, light ? waterCol(0, x, y) : P.c);
  }
  // lily pads and their flowers
  const Rl = createRng('bg.pond:lilies');
  [[44, 230, 7], [62, 246, 5], [96, 222, 6], [140, 252, 6], [28, 252, 5]].forEach(([x, y, rx], i) => {
    const u = Rl.next();
    if (u >= p.lilies) return;
    const pad = ellipse(x, y, rx, rx * 0.42);
    const notch = polygon([[x, y], [x + rx + 1, y - 2], [x + rx + 1, y + 1]]);
    r.fill((px, py) => pad(px, py) && !notch(px, py), (px, py) => (!pad(px, py + 1) ? P.f : !pad(px, py - 1) ? P.v : P.V), pad.box);
    if ((i === 0 || i === 3) && p.lilies >= 0.85) flower(r, x, y - 2, [P.W, P.p, '#d8708e'], P.Y);
  });
  // ice: from the banks, never the open pocket (moorhen, grebe)
  const open = ellipse(88, 234, 15, 5);
  const dBank = (x, y) => Math.min(y - Math.round(top(x)), Math.round(bottom(x)) - y);
  iceSheet(r, { water: isWater, dBank, ice: p.ice, open, seed: 'bg.pond', box: [0, 200, 180, 268], snow: p.snow });
  // front bank
  const bankTufts = grassField(r, 266, 320, S.ramps.grass, R, 0.03, { draw: false });
  for (let x = 0; x < 180; x++) {
    const b0 = Math.round(bottom(x));
    // down to 266 where the grass field starts (the bank used to leave a few transparent pixels at y 264-265)
    for (let y = b0 + 1; y < Math.max(b0 + 6, 266); y++) r.set(x, y, y < b0 + 3 ? P.y : y < b0 + 6 && bayer(x, y) < 0.5 ? P.y : grassCol(0, x, y));
  }
  const pebbles = [];
  for (let i = 0; i < 14; i++) pebbles.push([R.int(4, 176), R.int(268, 274), R.chance(0.4)]);
  // lesser celandines on the front bank (spring)
  const Rc = createRng('bg.pond:celandine');
  for (let i = 0; i < 8; i++) {
    const x = Rc.int(70, 172);
    const y = Rc.int(280, 314);
    if (Rc.next() < p.springFlowers) flower(r, x, y, [YELLOW, YELLOW, '#e0a020'], '#fff2a8');
  }
  const bank = (x, y) => y > Math.round(bottom(x)) + 1 && y < bottomLimit(p.snow);
  const bankSnow = snowGround(r, { mask: bank, snow: p.snow, seed: 'bg.pond:bank', box: [0, 262, 180, 320] });
  frostSpeckle(r, { mask: (x, y) => y >= 268 && bank(x, y), frost: p.frost, box: [0, 266, 180, 320], skip: bankSnow });
  for (const [x, y, big] of pebbles) pebble(r, x, y, big, p.snow >= 0.4);
  drawTufts(r, bankTufts, grassCol, { snow: p.snow, frost: p.frost, snowy: bankSnow });
  // pontoon (right): snow on the deck, plank by plank
  const dockTop = 236;
  for (let x = 116; x < 180; x++) {
    for (let y = dockTop; y < dockTop + 8; y++) r.set(x, y, (x - 116) % 7 === 0 ? P.T : y === dockTop ? '#f0c088' : P.t);
    r.set(x, dockTop + 8, P.T);
    r.set(x, dockTop + 9, P.d);
    r.set(x, dockTop + 10, P.K);
  }
  r.vline(115, dockTop, dockTop + 10, P.K);
  if (p.snow > 0) {
    const sn = noise('bg.pond:deck', 8, 3);
    for (let x = 116; x < 180; x++) {
      const plank = Math.floor((x - 116) / 7);
      if (hash2(plank, 0, 33) >= Math.min(1, 1.6 * p.snow) && sn(x, 0) > p.snow) continue;
      r.set(x, dockTop, SNOW.light);
      if (p.snow >= 0.35) r.set(x, dockTop + 1, (x - 116) % 7 === 0 ? SNOW.shade : SNOW.base);
    }
  }
  for (const x of [120, 142, 164]) {
    r.rect(x, dockTop + 11, 3, 14, P.d);
    r.vline(x, dockTop + 11, dockTop + 24, P.T);
    if (!(p.ice > 0.3)) r.hline(x - 2, x + 4, dockTop + 25, waterCol(0, x, dockTop + 25));
  }
  r.fill((x, y) => x > 116 && y > dockTop + 10 && y < dockTop + 22 && r.is(x, y, waterCol(1, x, y)), waterCol(2, 0, 0), [116, dockTop + 10, 180, dockTop + 22]);
  // old post on the far bank: perch.branch (perch point (56,182)) is tied to it, rows 181-188
  const pp = perchPost(r, 17, 174, 9, 32, 181, 188);
  snowCap(r, { shape: pp, snow: p.snow, seed: 'pond:post', minCols: 1 });
  // reeds and cattails (left): green, then straw (golden or winter grass stage)
  const straw = strawWeight(S);
  const reedCol = (j, x, y) => {
    const green = j % 9 === 0 ? grassCol(1, x, y) : grassCol(2, x, y);
    if (straw <= 0) return green;
    const st = j % 9 === 0 ? STRAW[0] : STRAW[1];
    return straw >= 1 || bayer(x >> 1, y >> 1) < straw ? st : green;
  };
  const cattails = [];
  for (let i = 0; i < 16; i++) {
    const x = R.int(0, 26);
    const h = R.int(40, 80);
    const base = R.int(262, 278);
    for (let j = 0; j < h; j++) {
      const xx = x + Math.round(Math.sin(j * 0.05) * 1.5);
      r.set(xx, base - j, reedCol(j, xx, base - j));
    }
    if (R.chance(0.55)) {
      const tx = x + Math.round(Math.sin((h - 6) * 0.05) * 1.5);
      r.rect(tx - 1, base - h + 2, 3, 7, P.T);
      r.vline(tx + 1, base - h + 2, base - h + 8, P.d);
      r.set(tx - 1, base - h + 2, P.t);
      cattails.push([tx - 1, base - h + 2]);
    }
  }
  for (const [cx, cy] of cattails) snowCap(r, { shape: (x, y) => x >= cx && x < cx + 3 && y >= cy && y < cy + 7, snow: p.snow, seed: 'cattail', box: [cx - 1, cy - 2, cx + 4, cy + 8], minCols: 1 });
  // purple loosestrife near the reeds (summer)
  const Rp = createRng('bg.pond:loosestrife');
  for (let i = 0; i < 6; i++) {
    const x = Rp.int(28, 44);
    const y = Rp.int(240, 262);
    if (Rp.next() >= p.summerFlowers) continue;
    stem(r, x, y, 6, grassCol(2, x, y));
    r.plot([[x, y - 3, LOOSESTRIFE[0]], [x, y - 2, LOOSESTRIFE[1]], [x + 1, y - 1, LOOSESTRIFE[0]], [x, y, LOOSESTRIFE[1]], [x - 1, y + 1, LOOSESTRIFE[1]]]);
  }
  for (let i = 0; i < 8; i++) {
    const x = R.int(150, 178);
    const base = R.int(270, 282);
    for (let j = 0; j < 22; j++) {
      const xx = x + Math.round(j * 0.2);
      r.set(xx, base - j, reedCol(j % 6 === 0 ? 0 : 1, xx, base - j));
    }
  }
  snowBottomRow(r, p.snow);
}

// ---------------------------------------------------------------------------
// Le Sous-bois
// ---------------------------------------------------------------------------

const WOODS_FLOOR = ['#7aa04a', '#5e8a3e', '#4c7434', '#3e6030'];

export function paintWoods(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const R = createRng('bg.woods');
  const mistCol = rampFn(S.ramps.mist);
  vgradTones(r, 0, 230, mistCol, [0, 1, 2, 3]);
  // far misty trunks (tones of the mist)
  for (let x = 4; x < 180; x += R.int(12, 24)) {
    const w = R.int(3, 7);
    const far = R.chance(0.5);
    for (let y = 40; y < 230; y++) {
      for (let i = 0; i < w; i++) {
        const light = mixHex(mistCol(far ? 1 : 2, x + i, y), '#ffffff', far ? 0.18 : 0.1);
        const dark = mistCol(far ? 2 : 3, x + i, y);
        r.set(x + i, y, i === 0 ? light : dark);
      }
    }
    // their crowns fade into the mist: bare tops in winter
    const Rt = createRng(`bg.woods:far${x}`);
    const segs = growBranches(Rt, x + w / 2, 42, -Math.PI / 2, 14, Math.min(2, w - 1), 2, { spread: 0.7 });
    const sk = stampBranches(segs, { clip: (px, py) => py > 6 });
    const tw = mistCol(far ? 2 : 3, x, 30);
    drawBranches(r, sk, { light: tw, mid: tw, dark: tw, twig: mistCol(far ? 1 : 2, x, 30) });
  }
  // 8 bare branches of the oak and the birches, under the canopy (never on row 0)
  const Rb = createRng('bg.woods:branches');
  const segs = [];
  for (const [x, y, a, len] of [[14, 30, -1.75, 22], [8, 36, -2.2, 18], [22, 40, -1.1, 22], [20, 26, -1.45, 18], [154, 40, -1.65, 22], [150, 46, -2.1, 18], [158, 44, -1.2, 18], [126, 40, -1.6, 22]]) {
    growBranches(Rb, x, y, a, len, 2, 2, { spread: 0.55, up: 0.25, out: segs, within: (px, py) => py >= 3 });
  }
  const skel = stampBranches(segs, { clip: (x, y) => y >= 3 });
  drawBranches(r, skel, { light: BARE.woods, mid: BARE.woods, dark: '#4a3c38', twig: BARE.woods });
  // canopy at the top: tufts of the day, dark leaf (no row 0 once bare)
  const blobs = [];
  for (let x = -10; x < 200; x += 16) blobs.push([x + R.int(-4, 4), 18 + R.int(-6, 10), R.range(16, 22), R.range(14, 20)]);
  for (let x = 0; x < 190; x += 24) blobs.push([x + R.int(-4, 4), 52 + R.int(-6, 8), R.range(10, 14), R.range(8, 11)]);
  const leaf = leafOf(S, 'bg.woods', 0.15);
  const canopy = crown(r, blobs, leaf.ramp, leaf.outline, R, { keep: maskOf(crownKeep('bg.woods:foliage', p.foliage, blobs, 7), [0, 0, 180, 80]), turn: leaf.turn });
  for (let i = 0; i < 8; i++) {
    const x = R.int(10, 170);
    const y = R.int(4, 30);
    const e = ellipse(x, y, R.range(2, 4), R.range(1.5, 3));
    r.fill((px, py) => e(px, py) && canopy.eff(px, py), skyColors(S.ramps.sky)[3], e.box);
  }
  snowCap(r, { shape: (x, y) => skel.thick(x, y) || skel.twig(x, y), snow: p.snow, seed: 'woods:branches', mode: 'above', minCols: 1, blocked: (x, y) => canopy.eff(x, y) || y < 2 });
  snowCap(r, { shape: canopy.eff, snow: p.snow, seed: 'woods:canopy', box: canopy.box, blocked: (x, y) => y < 2 });
  // birches (right) and oak (left): their tops taper into the branches
  for (const [x, w] of [[150, 9], [124, 5]]) {
    const topY = 30;
    const half = (y) => (y < topY + 14 ? Math.max(1, (w / 2) * (0.45 + (0.55 * (y - topY)) / 14)) : w / 2);
    const left = (y) => Math.round(x + w / 2 - half(y));
    const right = (y) => Math.round(x + w / 2 + half(y)) - 1;
    for (let y = topY; y < 300; y++) {
      for (let xx = left(y); xx <= right(y); xx++) r.set(xx, y, xx === left(y) ? '#ffffff' : xx >= right(y) - 1 ? P.w : P.W);
      r.set(left(y) - 1, y, P.K);
      r.set(right(y) + 1, y, P.K);
    }
    for (let y = 40; y < 296; y += R.int(7, 14)) {
      const len = R.int(2, w - 1);
      const sx = x + R.int(0, w - len);
      r.hline(sx, sx + len - 1, y, P.K);
      if (R.chance(0.5)) r.set(sx + 1, y + 1, P.k);
    }
    r.hline(left(topY), right(topY), topY - 1, P.K);
  }
  const oak = polygon([[0, 14], [6, 10], [14, 14], [24, 30], [28, 200], [34, 290], [46, 304], [0, 304]]);
  barkTrunk(r, oak, [0, 8, 50, 306], 0, R);
  // ivy, always green, on the oak
  const Ri = createRng('bg.woods:ivy');
  for (const [ix, iy, h] of [[6, 120, 40], [12, 180, 36], [8, 228, 32]]) {
    for (let i = 0; i < h * 1.4; i++) {
      const x = ix + Ri.int(-4, 10);
      const y = iy + Ri.int(0, h);
      if (!oak(x, y) || !oak(x + 1, y)) continue;
      r.plot([[x, y, IVY[0]], [x + 1, y, IVY[1]], [x, y + 1, IVY[1]]]);
    }
    r.line(ix + 2, iy, ix + 4, iy + h, IVY[1]);
  }
  snowCap(r, { shape: oak, snow: p.snow, seed: 'woods:oak', box: [0, 8, 50, 306] });
  // ground
  vgrad(r, 226, 320, WOODS_FLOOR);
  for (let x = 0; x < 180; x++) if (bayer(x, 226) < 0.5) r.set(x, 226, '#5a7a3a');
  // bushes: the 2nd and the 9th are holly (evergreen, berries), the others go bare
  const bushes = [];
  for (let x = 30; x < 190; x += 13) bushes.push([x + R.int(-3, 3), 224 + R.int(-3, 2), R.range(7, 10), R.range(5, 7)]);
  const decid = bushes.filter((_, i) => i !== 1 && i !== 8);
  const holly = [bushes[1], bushes[8]];
  const Rbu = createRng('bg.woods:bushes');
  decid.forEach(([bx, by, rx, ry]) => {
    const twigs = growBranches(Rbu, bx, by + ry - 1, -Math.PI / 2, ry + 2, 1, 2, { spread: 0.9, up: 0.1 });
    const sk = stampBranches(twigs, { clip: ellipse(bx, by, rx, ry) });
    drawBranches(r, sk, { light: BARE.woods, mid: BARE.woods, dark: BARE.woods, twig: '#6a5a50' });
  });
  const bleaf = leafOf(S, 'bg.woods:bush', 0.15);
  const bush = crown(r, decid, bleaf.ramp, bleaf.outline, R, { keep: maskOf(crownKeep('bg.woods:bushes', p.foliage, decid, 4), [0, 210, 180, 240]), turn: bleaf.turn });
  const hol = crown(r, holly, [HOLLY[0], HOLLY[0], HOLLY[1]], HOLLY[1], R);
  for (let i = 0; i < 220; i++) {
    const x = R.int(0, 179);
    const y = R.int(228, 319);
    r.set(x, y, R.pick(['#8a6a40', '#6e5232', '#94b04e', '#3a5a2c']));
  }
  for (let i = 0; i < 30; i++) {
    const x = R.int(30, 176);
    const y = R.int(232, 318);
    r.plot([[x, y, R.pick([P.O, P.U, '#d08040'])], [x + 1, y, P.U]]);
  }
  const Rl = createRng('bg.woods:leaves');
  for (let i = 0; i < 60; i++) {
    const x = Rl.int(30, 176);
    const y = Rl.int(230, 318);
    const k = Rl.int(0, 2);
    if (Rl.next() < p.fallen) deadLeaf(r, x, y, k);
  }
  // bluebells (spring)
  const Rbb = createRng('bg.woods:bluebells');
  for (let i = 0; i < 24; i++) {
    const x = Rbb.int(40, 176);
    const y = Rbb.int(240, 316);
    if (Rbb.next() >= p.springFlowers) continue;
    r.plot([[x, y, '#3f7a40'], [x, y - 1, '#3f7a40'], [x + 1, y - 2, BLUEBELL[0]], [x + 1, y - 1, BLUEBELL[1]], [x - 1, y - 1, BLUEBELL[1]], [x, y - 3, '#3f7a40']]);
  }
  // ferns: leaf of the day, smaller when the foliage is gone
  const fern = rampFn(S.ramps.leaf, leaf.turn);
  const fernSize = 0.55 + 0.45 * p.foliage;
  const fernMask = createMask();
  for (const [fx, fy, s0] of [[58, 270, 1.6], [96, 306, 1.8], [168, 262, 1.4], [8, 300, 1.6]]) {
    const s = s0 * fernSize;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 14 * s; j++) {
        const x = Math.round(fx + side * j * 0.9);
        const y = Math.round(fy - j * 0.9 + (j * j) * 0.04 * side * side);
        r.set(x, y, fern(2, x, y));
        fernMask.set(x, y);
        for (let l = 1; l < 4 - j / (6 * s); l++) {
          r.set(x + side, y - l, fern(l === 1 ? 0 : 1, x + side, y - l));
          fernMask.set(x + side, y - l);
        }
      }
    }
    r.vline(fx, fy - 2, fy + 2, fern(3, fx, fy));
  }
  // mossy stump (moss green all year)
  const sx = 112;
  const sy = 246;
  const stump = polygon([[sx, sy], [sx + 32, sy], [sx + 34, sy + 22], [sx - 2, sy + 22]]);
  r.fill(stump, (x) => (x < sx + 3 ? P.t : x > sx + 28 ? P.d : P.T));
  const ring = ellipse(sx + 16, sy, 16, 4.5);
  r.fill(ring, (x, y) => (Math.round(Math.hypot((x - sx - 16) / 4, y - sy)) % 2 ? P.t : P.y));
  r.fill(ellipse(sx + 16, sy, 2, 1), P.T);
  r.fill(ellipse(sx + 10, sy - 1, 9, 3), (x, y) => (bayer(x, y) < 0.6 ? '#94c45a' : P.V));
  r.fill(ellipse(sx + 30, sy + 10, 4, 7), (x, y) => (bayer(x, y) < 0.5 ? P.V : P.F));
  r.fill((x, y) => r.has(x, y) && (x === sx - 2 || x === sx + 34) && y > sy && y < sy + 22, P.K, [sx - 2, sy, sx + 35, sy + 22]);
  r.hline(sx - 2, sx + 34, sy + 22, '#2e3a22');
  // snow on the ground (around the stump, the trunks), frost
  // (the floor gradient covers the feet of the oak and the birches from y 226: no hole for them, v1.2 QA)
  const floor = (x, y) => y >= 228 && y < bottomLimit(p.snow) && !stump(x, y) && !ring(x, y) && !hol.eff(x, y);
  const snowy = snowGround(r, { mask: floor, snow: p.snow, seed: 'bg.woods', box: [0, 220, 180, 320] });
  frostSpeckle(r, { mask: floor, frost: p.frost * 0.6, box: [0, 228, 180, 320], skip: (x, y) => (snowy && snowy(x, y)) || fernMask(x, y) });
  // on the snow: holly berries, anemones, mushrooms (hidden in deep snow)
  const Rh = createRng('bg.woods:holly');
  holly.forEach(([bx, by, rx, ry]) => {
    for (let i = 0; i < 6; i++) {
      const x = Math.round(bx + Rh.range(-rx * 0.7, rx * 0.7));
      const y = Math.round(by + Rh.range(-ry * 0.6, ry * 0.5));
      if (Rh.next() < p.berries) r.plot([[x, y, HOLLY_BERRY[0]], [x + 1, y, HOLLY_BERRY[1]], [x, y + 1, HOLLY_BERRY[1]]]);
    }
  });
  const Ra = createRng('bg.woods:anemones');
  for (let i = 0; i < 18; i++) {
    const x = Ra.int(34, 176);
    const y = Ra.int(236, 316);
    if (Ra.next() < p.bulbs && !stump(x, y)) flower(r, x, y, ['#ffffff', '#ffffff', '#e8eef6'], P.Y);
  }
  const Rm = createRng('bg.woods:mushrooms');
  for (const [mx, my] of [[104, 270], [150, 276], [70, 290], [60, 278], [132, 290], [160, 300], [88, 312]]) {
    const u = Rm.next();
    if (u >= p.mushrooms || p.snow >= 0.5) continue;
    r.rect(mx - 1, my - 3, 3, 4, P.W);
    r.vline(mx + 1, my - 3, my, P.w);
    r.fill(ellipse(mx + 0.5, my - 4, 4.5, 2.8), (x, y) => (y > my - 3 ? '#a8302a' : x < mx - 1 ? '#f0705a' : '#d9493c'));
    r.plot([[mx - 1, my - 5, P.W], [mx + 2, my - 4, P.W], [mx, my - 6, P.W]]);
  }
  // snow on the stump, the bushes, the holly, the ferns
  snowCap(r, { shape: (x, y) => stump(x, y) || ring(x, y), snow: p.snow, seed: 'woods:stump', box: [sx - 3, sy - 6, sx + 36, sy + 24] });
  snowCap(r, { shape: bush.eff, snow: p.snow, seed: 'woods:bush', box: bush.box });
  snowCap(r, { shape: hol, snow: p.snow, seed: 'woods:holly', box: hol.box });
  snowCap(r, { shape: fernMask, snow: p.snow, seed: 'woods:fern', box: [0, 220, 180, 320], minCols: 1 });
  // light rays: paler and whiter in the cold
  const ray = (x, y) => {
    const u = (x - y * 0.55 + 400) % 70;
    return y < 300 && (u < 9 || (u > 30 && u < 34));
  };
  tint(r, ray, mixHex('#fff6c8', '#ffffff', p.cold), 0.18 - 0.06 * p.cold);
  snowBottomRow(r, p.snow);
}

// ---------------------------------------------------------------------------
// La Prairie
// ---------------------------------------------------------------------------

export function paintMeadow(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const R = createRng('bg.meadow');
  sky(r, 168, R, [[40, 40, 16], [130, 70, 12], [92, 24, 7], [160, 112, 8]], S);
  // sun: lower and paler in the cold
  const sy = 26 + Math.round(20 * p.cold);
  r.fill(ellipse(152, sy, 11, 11), mixHex('#fff2b0', '#fff8e8', p.cold));
  r.fill(ellipse(152, sy, 8, 8), (x, y) => (ellipse(150, sy - 2, 4, 4)(x, y) ? '#fff8d8' : mixHex(P.Y, '#f6e6b0', p.cold)));
  const farCol = rampFn(S.ramps.far);
  const meadowCol = rampFn(S.ramps.meadow);
  const grassCol = rampFn(S.ramps.grass);
  const farTop = (x) => 150 + 6 * Math.sin(x * 0.03 + 0.4);
  hill(r, farTop, farCol, 175, 0, r.width, [1, 2]);
  const midTop = (x) => 168 - 26 * Math.exp(-((x - 48) ** 2) / 2600) + 2 * Math.sin(x * 0.1);
  hill(r, midTop, meadowCol, 230, 0, r.width, [0, 1]);
  const midTufts = grassField(r, 186, 230, S.ramps.meadow, R, 0.01, { draw: false });
  // the 60 dots of the middle plane: red and blue (summer), white and yellow (spring)
  const dots = [];
  for (let i = 0; i < 60; i++) {
    const x = R.int(0, 179);
    const y = R.int(176, 226);
    const c = R.pick([POPPY[1], CORNFLOWER[1], P.W, P.Y]);
    dots.push([x, y, c]);
  }
  const Rd = createRng('bg.meadow:dots');
  for (const [x, y, c] of dots) {
    const u = Rd.next();
    const par = c === POPPY[1] || c === CORNFLOWER[1] ? p.summerFlowers : p.springFlowers;
    if (u < par && y >= Math.round(midTop(x))) r.set(x, y, c);
  }
  // crocuses on the hillside (late winter)
  const Rk = createRng('bg.meadow:crocus');
  const crocusList = [];
  for (let i = 0; i < 12; i++) crocusList.push([Rk.int(8, 96), Rk.int(160, 200), Rk.next(), Rk.chance(0.6)]);
  const groundTufts = grassField(r, 230, 320, S.ramps.grass, R, 0.035, { draw: false });
  for (let x = 0; x < 180; x++) if (bayer(x, 230) < 0.5) r.set(x, 230, meadowCol(2, x, 230));
  // snow: the hills whiten first (threshold x 1.3 above y = 200)
  // (the middle hill rises above the far one around x = 48: its top was left green, v1.2 QA)
  const land = (x, y) => y >= Math.round(Math.min(farTop(x), midTop(x))) && y < bottomLimit(p.snow);
  const snowy = snowGround(r, { mask: land, snow: p.snow, seed: 'bg.meadow', box: [0, 140, 180, 320], thresholdMul: (x, y) => (y < 200 ? 1.3 : 1) });
  frostSpeckle(r, { mask: (x, y) => land(x, y) && y > 170, frost: p.frost, box: [0, 170, 180, 320], skip: snowy });
  for (const [x, y, u, violet] of crocusList) if (u < p.bulbs && y >= Math.round(midTop(x)) + 2) crocus(r, x, y, violet ? CROCUS_VIOLET : CROCUS_YELLOW);
  drawTufts(r, midTufts, meadowCol, { snow: p.snow, frost: p.frost, snowy });
  drawTufts(r, groundTufts, grassCol, { snow: p.snow, frost: p.frost, snowy });
  // golden grass: dry ears while the grass stage goes through « golden »
  const golden = stageWeight(S.stages.grass, 'golden');
  const Re = createRng('bg.meadow:ears');
  for (let i = 0; i < 30; i++) {
    const x = Re.int(4, 176);
    const y = Re.int(240, 316);
    const h = Re.int(5, 9);
    if (Re.next() >= golden) continue;
    for (let j = 0; j < h; j++) r.set(x + (j > h - 3 ? 1 : 0), y - j, j > h - 4 ? DRY_EARS[0] : DRY_EARS[1]);
  }
  // fence post with wire (frosted wires from frost 0.5)
  const fp = post(r, 150, 196, 6, 66);
  r.hline(150, 155, 196, P.t);
  const wire = p.frost >= 0.5 ? FROST.light : P.S;
  r.line(0, 214, 150, 206, wire);
  r.line(0, 232, 150, 226, wire);
  r.vline(156, 198, 261, P.K);
  snowCap(r, { shape: fp, snow: p.snow, seed: 'meadow:post', minCols: 1 });
  snowFoot(r, 149, 157, 261, p.snow);
  // post planted in the hillside, holding the wires: perch.branch (perch point (60,184)) is tied to it, rows 183-190
  const pp = perchPost(r, 23, 177, 7, 62, 183, 190);
  snowCap(r, { shape: pp, snow: p.snow, seed: 'meadow:perchpost', minCols: 1 });
  // flowers, bigger near the bottom: poppies and cornflowers (summer), daisies (spring and summer)
  const daisyP = Math.max(p.springFlowers, p.summerFlowers);
  const Rf = createRng('bg.meadow:flowers');
  for (let i = 0; i < 70; i++) {
    const y = R.int(236, 318);
    const x = R.int(2, 177);
    const kind = R.next();
    const sh = R.int(2, 4);
    const u = Rf.next();
    const par = kind < 0.75 ? p.summerFlowers : daisyP;
    if (u >= par) continue;
    stem(r, x, y + 2, sh, grassCol(2, x, y));
    if (kind < 0.45) flower(r, x, y, POPPY, '#2e1d26');
    else if (kind < 0.75) flower(r, x, y, CORNFLOWER, '#3a56b0');
    else flower(r, x, y, ['#ffffff', P.W, P.w], P.Y);
  }
  const Rh = createRng('bg.meadow:heads');
  for (let i = 0; i < 12; i++) {
    const x = R.int(6, 172);
    const y = R.int(282, 314);
    if (Rh.next() >= p.summerFlowers) continue;
    r.fill(ellipse(x, y, 2.6, 2.2), (px, py) => (py < y - 0.5 ? POPPY[0] : POPPY[1]));
    r.set(Math.floor(x), Math.floor(y), '#2e1d26');
  }
  snowBottomRow(r, p.snow);
}

// ---------------------------------------------------------------------------
// Foregrounds (180x64, transparent above the grass)
// ---------------------------------------------------------------------------

/**
 * Foreground grass of the day: height × (1 − 0.6 × snow), white tips from snow 0.3,
 * frosted tips, a white band of round(8 × snow) px at the bottom.
 */
export function fgGrass(r, R, col, height = 26, { snow = 0, frost = 0 } = {}) {
  const k = 1 - 0.6 * snow;
  for (let x = 0; x < 180; x++) {
    const h0 = Math.round(height * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.37) * Math.cos(x * 0.11)))) + R.int(0, 4);
    const lean = R.chance(0.5) ? 1 : -1;
    const u = R.next();
    const h = Math.max(1, Math.round(h0 * k));
    for (let j = 0; j < h; j++) {
      const xx = x + Math.round(((j / h) ** 2) * 3 * lean);
      let c = j > h - 3 ? col(0, xx, 63 - j) : j > h / 2 ? col(1, xx, 63 - j) : col(2, xx, 63 - j);
      if (j > h - 3 && snow >= 0.3) c = j === h - 1 ? SNOW.light : SNOW.base;
      else if (j > h - 3 && u < frost) c = FROST.light;
      r.set(xx, 63 - j, c);
    }
  }
  // the bottom row is repeated on tall phones (rule 7): plain SNOW.base, no shade (a lilac band
  // of SNOW.shade read as a UI strip under the decor)
  const band = Math.round(8 * snow);
  const flat = band >= 2;
  for (let j = 0; j < band; j++) {
    for (let x = 0; x < 180; x++) {
      const wave = Math.round(1.5 * Math.sin(x * 0.21) + Math.sin(x * 0.07));
      const y = 63 - j;
      if (flat && j === 0) {
        r.set(x, y, SNOW.base);
        continue;
      }
      if (j > band - 2 + wave) continue;
      r.set(x, y, j >= band - 1 + wave ? SNOW.light : j < 2 && !flat ? SNOW.shade : SNOW.base);
    }
  }
}

export function paintForeground(decor) {
  return (r, { season = null } = {}) => {
    const S = seasonOrReference(season);
    const p = S.p;
    const R = createRng(`fg.${decor}`);
    const grass = rampFn(S.ramps.grass);
    if (decor === 'pond') {
      const straw = strawWeight(S);
      for (const x0 of [0, 150]) {
        for (let i = 0; i < 10; i++) {
          const x = x0 + R.int(0, 28);
          const h = R.int(22, 56);
          const cat = R.chance(0.5);
          for (let j = 0; j < h; j++) {
            const green = j % 7 === 0 ? grass(1, x, 63 - j) : grass(2, x, 63 - j);
            const st = j % 7 === 0 ? STRAW[0] : STRAW[1];
            r.set(x, 63 - j, straw >= 1 || (straw > 0 && bayer(x >> 1, (63 - j) >> 1) < straw) ? st : green);
          }
          if (cat) {
            r.rect(x - 1, 63 - h, 3, 6, P.T);
            if (p.snow > 0.15) r.hline(x - 1, x + 1, 63 - h, SNOW.light);
          }
        }
      }
      fgGrass(r, R, grass, 10, { snow: p.snow, frost: p.frost });
    } else if (decor === 'woods') {
      const dark = rampFn(mixRamp(S.ramps.grass, '#1e3a2a', 0.15));
      const fern = rampFn(S.ramps.leaf);
      const s1 = 0.55 + 0.45 * p.foliage;
      for (const [fx, s0] of [[14, 1.3], [170, 1.2]]) {
        const s = s0 * s1;
        for (const side of [-1, 1]) {
          for (let j = 0; j < 20 * s; j++) {
            const x = Math.round(fx + side * j * 0.8);
            const y = Math.round(60 - j * 1.4 + j * j * 0.05);
            r.set(x, y, fern(2, x, y));
            for (let l = 1; l < 5 - j / (5 * s); l++) r.set(x + side, y - l, l === 1 && !(p.snow > 0.3) ? fern(0, x + side, y - l) : l === 1 ? SNOW.light : fern(1, x + side, y - l));
          }
        }
      }
      fgGrass(r, R, dark, 8, { snow: p.snow, frost: p.frost });
    } else if (decor === 'meadow') {
      fgGrass(r, R, grass, 30, { snow: p.snow, frost: p.frost });
      const Rf = createRng('fg.meadow:flowers');
      for (let i = 0; i < 9; i++) {
        const x = R.int(4, 176);
        const y = R.int(26, 44);
        if (Rf.next() >= p.summerFlowers) continue;
        stem(r, x, y + 2, 63 - y - 2, grass(2, x, y));
        flower(r, x, y, i % 2 ? POPPY : CORNFLOWER, i % 2 ? '#2e1d26' : '#3a56b0');
      }
    } else {
      fgGrass(r, R, grass, 24, { snow: p.snow, frost: p.frost });
      const Rf = createRng('fg.orchard:daisies');
      const daisyP = Math.max(p.springFlowers, p.summerFlowers);
      for (let i = 0; i < 6; i++) {
        const x = R.int(6, 174);
        const y = R.int(40, 52);
        if (Rf.next() >= daisyP) continue;
        stem(r, x, y + 1, 63 - y - 1, grass(1, x, y));
        flower(r, x, y, ['#ffffff', '#f4f0ff', '#d8d0e8'], '#f7a1bf');
      }
    }
    snowBottomRow(r, p.snow); // the fg covers row 319 of the screen
  };
}

export const DECOR_PAINTERS = {
  orchard: paintOrchard,
  pond: paintPond,
  woods: paintWoods,
  meadow: paintMeadow,
};
