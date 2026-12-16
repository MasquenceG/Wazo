/**
 * Season kit (v1.2, GDD §4.9 « Règles de dessin communes », ARCHITECTURE.md § Saisons):
 * shared by the decor placeholder painters AND by the fallbacks of the real pixel art
 * (src/core/seasonal.js), for an identical rendering. Pure (RGBA rasters, no DOM).
 * Generic: receives the SeasonState as a parameter, imports neither src/data nor src/game.
 *
 *   seasonOrReference(season)   season, or the reference (summer look = key colours) when null
 *   tone(ramp, i, x, y)         tone i of a ramp of the day (2x2 Bayer fade between from / to)
 *   skyColors(ramp)             continuous mix of a sky ramp
 *   noise(seed, sx, sy)         smooth value noise, uniformised in [0, 1)
 *   keepTest(seed, p)           clumped (4-px) keep test: foliage, colour turning
 *   snowGround / snowCap / frostSpeckle / iceSheet / windowFrost / growBranches / drawBranches
 */
import { bayer, mixHex } from '../raster.js';
import { hashString } from '../prng.js';

// ---------------------------------------------------------------------------
// Fixed season colours (GDD §4.9 « Couleurs fixes de saison »)
// ---------------------------------------------------------------------------

export const SNOW = Object.freeze({ light: '#fff6e6', base: '#e8eef6', shade: '#c8d2ea', glint: '#ffffff' });
export const FROST = Object.freeze({ light: '#e8f4fb', mid: '#cfe6f2', line: '#ffffff' });
export const ICE = Object.freeze({ light: '#f2fbff', base: '#d2ecf6', shade: '#a8d0e6', crack: '#7fb2d0' });
export const BARE = Object.freeze({ twig: '#7a5a44', far: '#9a8a84', pondLight: '#8a7a72', pondDark: '#6a5a58', woods: '#5a4a44' });
export const FIR = Object.freeze(['#3e7a52', '#2a5a40', '#1c3e2e']);
export const HOLLY = Object.freeze(['#2f6a3a', '#1e4a2e']);
export const HOLLY_BERRY = Object.freeze(['#e0383a', '#a01e24']);
export const IVY = Object.freeze(['#4a7a3a', '#2e5a2e']);
export const LAUREL = Object.freeze(['#4a8a4a', '#2e6a3a', '#1e4a2e']);
export const STRAW = Object.freeze(['#e0c890', '#b8985a', '#806838']);
export const DRY_EARS = Object.freeze(['#c8a860', '#a08040']);
export const TREE_BLOSSOM = Object.freeze(['#ffffff', '#ffe0ea', '#f7a1bf']);
export const APPLE_GREEN = Object.freeze(['#c8e070', '#94bc48', '#5a8a30']);
export const APPLE_RED = Object.freeze(['#ff9a7a', '#e2574c', '#a83636']);
export const SNOWDROP = Object.freeze(['#ffffff', '#e8eef6', '#6cb04a']);
export const CROCUS_VIOLET = Object.freeze(['#a184d8', '#7a5ab8']);
export const CROCUS_YELLOW = Object.freeze(['#ffd84f', '#e0a020']);
export const BLUEBELL = Object.freeze(['#9a8ae0', '#6a5ab8']);
export const LOOSESTRIFE = Object.freeze(['#c060b0', '#8a3a80']);
export const HAWTHORN_BERRY = Object.freeze(['#d8302a', '#a01e1e']);
export const YELLOW = '#ffd84f';

// ---------------------------------------------------------------------------
// Reference season (season = null → the current look, the summer of reference)
// ---------------------------------------------------------------------------

/** Key colours of the materials (= summer / clear ramps of src/data/seasons.js, checked by the tests). */
export const REFERENCE_RAMPS = Object.freeze({
  sky: ['#6fb6e4', '#86c8ec', '#a2d8f0', '#c7ecf7', '#e2f3ec'],
  grass: ['#b5dc63', '#6cb04a', '#3a7d44'],
  meadow: ['#c8e66e', '#9fd05a', '#7cbc4e'],
  far: ['#cfe8c4', '#a9d4a4', '#8cc08e'],
  leaf: ['#9ad25e', '#5fa24c', '#357a42', '#22503a'],
  mist: ['#a8d098', '#88bc78', '#6ea862', '#5a9452'],
  water: ['#a6e0f0', '#4a95d1', '#2c5f99'],
});

const plateau = (name) => Object.freeze({ from: name, to: name, t: 1 });
export const REFERENCE = Object.freeze({
  key: 'ref',
  season: 'summer',
  forced: false,
  p: Object.freeze({
    cold: 0, snow: 0, snowfall: 0, frost: 0, ice: 0, foliage: 1, blossom: 0, fruit: 1, ripe: 1, windfall: 0.3,
    fallen: 0, leafDrop: 0, bulbs: 0, springFlowers: 0.6, summerFlowers: 1, lilies: 1, mushrooms: 0.6, berries: 0, fireflies: 1,
  }),
  stages: Object.freeze({ sky: plateau('summer'), grass: plateau('summer'), leaf: plateau('summer'), mist: plateau('summer'), water: plateau('clear') }),
  ramps: Object.freeze(Object.fromEntries(Object.entries(REFERENCE_RAMPS).map(([k, v]) => [k, Object.freeze({ from: v, to: v, t: 1 })]))),
});

export function seasonOrReference(season) {
  return season && season.p && season.ramps ? season : REFERENCE;
}

/** Share of a named stage in a stage fade (0-1). */
export function stageWeight(stage, name) {
  if (!stage) return 0;
  if (stage.from === stage.to) return stage.from === name ? 1 : 0;
  return (stage.from === name ? 1 - stage.t : 0) + (stage.to === name ? stage.t : 0);
}

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------

/** Tone i of a ramp of the day at (x, y): ordered 2x2-block fade from `from` to `to`. */
export function tone(ramp, i, x, y) {
  if (!ramp.from) return ramp[i];
  const j = Math.min(i, ramp.to.length - 1);
  if (ramp.t >= 1) return ramp.to[j];
  if (ramp.t <= 0) return ramp.from[j];
  return toneThreshold(x, y) < ramp.t ? ramp.to[j] : ramp.from[j];
}

// Threshold of the material fades: organic patches (clumped noise, 80 %) with a dithered fringe
// (Bayer, 20 %). v1.2 QA: pure 2×2 Bayer blocks read as a checkered mesh on the grass. Computed
// once for a 180 × 320 tile (stable: the same pixel always turns at the same t).
let toneTile = null;
function toneThreshold(x, y) {
  if (!toneTile) {
    const n = noise('season:tone', 7, 4);
    toneTile = new Float32Array(180 * 320);
    for (let yy = 0; yy < 320; yy++) for (let xx = 0; xx < 180; xx++) toneTile[yy * 180 + xx] = 0.8 * n(xx, yy) + 0.2 * bayer(xx, yy);
  }
  const tx = ((x % 180) + 180) % 180;
  const ty = ((y % 320) + 320) % 320;
  return toneTile[ty * 180 + tx];
}

/** A plain ramp array (fixed colours) wrapped as a ramp of the day. */
export const fixedRamp = (colors) => ({ from: colors, to: colors, t: 1 });

/** Continuous mix of a sky ramp: [colour per tone]. */
export function skyColors(ramp) {
  return ramp.from.map((c, i) => (ramp.t >= 1 ? ramp.to[i] : mixHex(c, ramp.to[i], ramp.t)));
}

/** Every tone of a ramp of the day mixed towards `c` by k (derived ramps: far crowns, dark undergrowth). */
export function mixRamp(ramp, c, k) {
  return { from: ramp.from.map((x) => mixHex(x, c, k)), to: ramp.to.map((x) => mixHex(x, c, k)), t: ramp.t };
}

// ---------------------------------------------------------------------------
// Noise
// ---------------------------------------------------------------------------

export function seedOf(seed) {
  return typeof seed === 'number' ? seed >>> 0 : hashString(String(seed));
}

/** Integer hash of a lattice point → [0, 1). */
export function hash2(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ seed) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function rawNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Quantiles of the raw noise: maps it to a uniform distribution (coverage ≈ threshold).
const QUANT = (() => {
  const n = 4096;
  const v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = rawNoise(hash2(i, 1, 77) * 500, hash2(i, 2, 77) * 500, 12345);
  v.sort();
  const q = new Float64Array(257);
  for (let k = 0; k <= 256; k++) q[k] = v[Math.min(n - 1, Math.floor((k / 256) * (n - 1)))];
  q[0] = 0;
  q[256] = 1;
  return q;
})();

function uniformise(v) {
  let lo = 0;
  let hi = 256;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (QUANT[mid] <= v) lo = mid;
    else hi = mid;
  }
  const a = QUANT[lo];
  const b = QUANT[hi];
  const f = b > a ? (v - a) / (b - a) : 0;
  return Math.min(0.999999, (lo + f) / 256);
}

/** Smooth value noise of cell sx × sy pixels, uniformised: (x, y) => [0, 1). */
export function noise(seed, sx = 12, sy = sx) {
  const s = seedOf(seed);
  return (x, y) => uniformise(rawNoise(x / sx, y / sy, s));
}

/** Clumped keep test (4-px tufts): keep if noise < p. p = 0 → nothing, p = 1 → everything. */
export function keepTest(seed, p, cell = 4) {
  if (p >= 1) return () => true;
  if (p <= 0) return () => false;
  const n = noise(seed, cell, cell);
  return (x, y) => n(x, y) < p;
}

/** Stable per-element draws (rule 1): the painter always makes the same draws in the same order. */
export function stableU(R) {
  return R.next();
}

// ---------------------------------------------------------------------------
// Masks
// ---------------------------------------------------------------------------

/** Boolean mask of a w x h area, usable as a shape test. */
export function createMask(w = 180, h = 320) {
  const m = new Uint8Array(w * h);
  const test = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
  test.set = (x, y, v = 1) => {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < w && y < h) m[y * w + x] = v ? 1 : 0;
  };
  test.data = m;
  test.box = [0, 0, w, h];
  return test;
}

/** Mask of the pixels of a test (snapshot, faster to query). */
export function maskOf(test, box = test.box || [0, 0, 180, 320], w = 180, h = 320) {
  const m = createMask(w, h);
  for (let y = Math.max(0, box[1]); y < Math.min(h, box[3]); y++) for (let x = Math.max(0, box[0]); x < Math.min(w, box[2]); x++) if (test(x, y)) m.set(x, y);
  m.box = box;
  return m;
}

// ---------------------------------------------------------------------------
// Snow on the ground (rule 4)
// ---------------------------------------------------------------------------

/**
 * Snow on horizontal surfaces: a pixel of `mask` is white if noise(x / 12, y / 5) < 1.1 × snow
 * (× thresholdMul(x, y)). Top rim of a patch SNOW.light, inside SNOW.base, bottom rim and
 * cast shadows SNOW.shade, soft drifts, 1 pixel in 40 SNOW.glint.
 * @returns {Function|null} test (x, y) of the snowy pixels, or null without snow
 */
export function snowGround(r, { mask, snow, seed, box = [0, 0, r.width, r.height], thresholdMul = null, shadow = null, drift = true, edgeBelow = null }) {
  if (!(snow > 0)) return null;
  const n = noise(`${seed}:snow`, 12, 5);
  const d = drift ? noise(`${seed}:drift`, 28, 7) : null;
  const w = r.width;
  const h = r.height;
  const raw = createMask(w, h);
  const snowy = createMask(w, h);
  const [x0, y0, x1, y1] = box;
  const X0 = Math.max(0, x0);
  const X1 = Math.min(w, x1);
  const Y0 = Math.max(0, y0);
  const Y1 = Math.min(h, y1);
  for (let y = Y0; y < Y1; y++) {
    for (let x = X0; x < X1; x++) {
      if (!mask(x, y)) continue;
      const k = thresholdMul ? thresholdMul(x, y) : 1;
      if (n(x, y) < 1.1 * snow * k) raw.set(x, y);
    }
  }
  // majority filter (v1.2 QA): rounded patches, no 1-px holes nor spikes, so the rims read as volume
  for (let y = Y0; y < Y1; y++) {
    for (let x = X0; x < X1; x++) {
      if (!mask(x, y)) continue;
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (raw(x + dx, y + dy) || (snow >= 1 && mask(x + dx, y + dy))) c++;
      if (c >= 5 || (raw(x, y) && c >= 4)) snowy.set(x, y);
    }
  }
  const below = edgeBelow || ((x, y) => mask(x, y));
  for (let y = Y0; y < Y1; y++) {
    for (let x = X0; x < X1; x++) {
      if (!snowy(x, y)) continue;
      const up = snowy(x, y - 1);
      const down = snowy(x, y + 1) || y + 1 >= y1 || !below(x, y + 1);
      const dark = shadow && shadow(x, y);
      // solid shading, no dithering: light rim on top, shaded rim (and the row above it on
      // thick patches) at the bottom, soft solid hollows of the drifts
      let c = SNOW.base;
      if (!up) c = dark ? SNOW.base : SNOW.light;
      else if (!down || dark) c = SNOW.shade;
      else if (!snowy(x, y + 2) && y + 2 < y1 && below(x, y + 2) && snowy(x, y - 2) && snowy(x, y - 3)) c = SNOW.shade;
      else if (d) {
        const slope = d(x, y + 2) - d(x, y - 2);
        if (slope > 0.15) c = SNOW.shade;
        else if (slope < -0.17 && snowy(x, y - 2)) c = SNOW.light;
      }
      if (c === SNOW.base && hash2(x, y, 911) < 0.02) c = SNOW.glint;
      r.set(x, y, c);
    }
  }
  return snowy;
}

/** A small mound of snow at the foot of an object (x0..x1 on row y), shaded on its base. */
export function snowFoot(r, x0, x1, y, snow, h = 2) {
  if (!(snow > 0.25)) return;
  const hh = Math.max(1, Math.round(h * Math.min(1, snow * 1.4)));
  for (let x = x0; x <= x1; x++) {
    const edge = x === x0 || x === x1;
    const top = y - hh + (edge ? 1 : 0);
    for (let yy = top; yy <= y; yy++) r.set(x, yy, yy === top ? SNOW.light : yy === y ? SNOW.shade : SNOW.base);
  }
}

// ---------------------------------------------------------------------------
// Snow caps (rule 5)
// ---------------------------------------------------------------------------

/**
 * Snow caps on a known shape: each top-edge pixel (in the shape, the one above outside)
 * becomes snow over 1 px (2 px if snow >= 0.6, the second SNOW.base), column by column if
 * hash(x) < min(1, 1.6 × snow); no cap on a nearly vertical edge (a top edge is needed on
 * at least 2 of the 3 neighbouring columns, within ±1 row).
 * mode 'inside' (default, big shapes) or 'above' (thin shapes: branches, rails, wires,
 * the snow sits on top of them and they stay visible).
 */
export function snowCap(r, { shape, snow, seed = 0, box = shape.box || [0, 0, r.width, r.height], mode = 'inside', blocked = null, minCols = 2 }) {
  if (!(snow > 0)) return;
  const s = seedOf(seed);
  const p = Math.min(1, 1.6 * snow);
  const two = snow >= 0.6;
  const edge = (x, y) => shape(x, y) && !shape(x, y - 1);
  const [x0, y0, x1, y1] = box;
  const pts = [];
  for (let y = Math.max(0, y0); y < Math.min(r.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(r.width, x1); x++) {
      if (!edge(x, y)) continue;
      if (hash2(x, 0, s) >= p) continue;
      let cols = 0;
      for (let dx = -1; dx <= 1; dx++) if (edge(x + dx, y - 1) || edge(x + dx, y) || edge(x + dx, y + 1)) cols++;
      if (cols < minCols) continue;
      pts.push(x, y);
    }
  }
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i];
    const y = pts[i + 1];
    if (mode === 'above') {
      if (blocked && blocked(x, y - 1)) continue;
      if (two && !(blocked && blocked(x, y - 2))) {
        r.set(x, y - 2, SNOW.light);
        r.set(x, y - 1, SNOW.base);
      } else {
        r.set(x, y - 1, SNOW.light);
      }
    } else {
      if (blocked && blocked(x, y)) continue;
      r.set(x, y, SNOW.light);
      if (two && shape(x, y + 1) && !(blocked && blocked(x, y + 1))) r.set(x, y + 1, SNOW.base);
    }
  }
}

/**
 * Snow cap of a sprite strip (props, perches, mini-game pots; GDD §4.9 Props, TECH.md):
 * copy where each opaque pixel whose pixel above is transparent becomes SNOW.light
 * (level 1: one column out of two; 2: every column + a 2nd pixel SNOW.base one column
 * out of two; 3: 2 px everywhere); never on a nearly vertical edge. Per frame (frameW).
 * @returns {Uint8ClampedArray} new RGBA buffer (the input when level = 0)
 */
export function snowCapPixels(data, width, height, frameW, level) {
  if (!(level > 0)) return data;
  const out = new Uint8ClampedArray(data);
  const op = (x, y) => y >= 0 && y < height && data[(y * width + x) * 4 + 3] >= 128;
  const set = (x, y, hex) => {
    const i = (y * width + x) * 4;
    out[i] = parseInt(hex.slice(1, 3), 16);
    out[i + 1] = parseInt(hex.slice(3, 5), 16);
    out[i + 2] = parseInt(hex.slice(5, 7), 16);
    out[i + 3] = 255;
  };
  const frames = Math.max(1, Math.floor(width / frameW));
  for (let f = 0; f < frames; f++) {
    const fx = f * frameW;
    const edge = (lx, y) => lx >= 0 && lx < frameW && op(fx + lx, y) && !op(fx + lx, y - 1);
    for (let y = 0; y < height; y++) {
      for (let lx = 0; lx < frameW; lx++) {
        if (!edge(lx, y)) continue;
        let cols = 0;
        for (let dx = -1; dx <= 1; dx++) if (edge(lx + dx, y - 1) || edge(lx + dx, y) || edge(lx + dx, y + 1)) cols++;
        if (cols < 2) continue;
        const even = lx % 2 === 0;
        if (level === 1 && !even) continue;
        set(fx + lx, y, SNOW.light);
        const second = level >= 3 || (level === 2 && even);
        if (second && op(fx + lx, y + 1)) set(fx + lx, y + 1, SNOW.base);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Frost (rule 6)
// ---------------------------------------------------------------------------

/** Ground without snow: frost speckle FROST.light where bayer(x, y) < 0.25 × frost. */
export function frostSpeckle(r, { mask, frost, box = [0, 0, r.width, r.height], skip = null }) {
  if (!(frost > 0)) return;
  // v1.2 QA: irregular rime (hash, 0.1 × frost) instead of the ordered Bayer grid of the spec,
  // which read as a dotted screen; never right next to the snow
  const k = 0.1 * frost;
  for (let y = Math.max(0, box[1]); y < Math.min(r.height, box[3]); y++) {
    for (let x = Math.max(0, box[0]); x < Math.min(r.width, box[2]); x++) {
      if (!mask(x, y) || (skip && (skip(x, y) || skip(x, y - 1) || skip(x, y + 1)))) continue;
      if (hash2(x, y, 6151) < k) r.set(x, y, FROST.light);
    }
  }
}

// ---------------------------------------------------------------------------
// Ice of the pond
// ---------------------------------------------------------------------------

/**
 * Ice on water pixels: dBank + 6 × noise(x / 10, y / 4) < 22 × ice, except the open pocket.
 * Ice ICE.base, ICE.light within 3 px of a bank or of the open water, ICE.shade on its edge
 * against the water, 2 diagonal white reflections, 3 cracks, snow patches if snow > 0.5.
 * @returns {Function|null} test of the iced pixels
 */
export function iceSheet(r, { water, dBank, ice, open, seed, box = [0, 0, r.width, r.height], snow = 0, bankNear = null }) {
  if (!(ice > 0)) return null;
  const n = noise(`${seed}:ice`, 10, 4);
  const iced = createMask(r.width, r.height);
  const [x0, y0, x1, y1] = box;
  for (let y = Math.max(0, y0); y < Math.min(r.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(r.width, x1); x++) {
      if (!water(x, y) || (open && open(x, y))) continue;
      if (dBank(x, y) + 6 * n(x, y) < 22 * ice) iced.set(x, y);
    }
  }
  const nearOpen = (x, y, d) => {
    for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (water(x + dx, y + dy) && !iced(x + dx, y + dy)) return true;
    return false;
  };
  const sn = snow > 0.5 ? noise(`${seed}:icesnow`, 9, 3) : null;
  for (let y = Math.max(0, y0); y < Math.min(r.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(r.width, x1); x++) {
      if (!iced(x, y)) continue;
      let c = ICE.base;
      const edgeW = nearOpen(x, y, 1);
      if (edgeW) c = ICE.shade;
      else if ((bankNear && bankNear(x, y)) || dBank(x, y) < 3 || nearOpen(x, y, 3)) c = bayer(x, y) < 0.75 ? ICE.light : ICE.base;
      // two diagonal reflections
      const u = x - y * 1.6;
      if (!edgeW && ((u > -282 && u < -278) || (u > -270 && u < -268) || (u > -170 && u < -167))) c = '#ffffff';
      if (sn && !edgeW && sn(x, y) < (snow - 0.5) * 1.2) c = !iced(x, y - 1) || sn(x, y - 1) >= (snow - 0.5) * 1.2 ? SNOW.light : SNOW.base;
      r.set(x, y, c);
    }
  }
  // three cracks: short zigzags from seeded points
  let s = seedOf(`${seed}:cracks`);
  for (let k = 0; k < 3; k++) {
    let x = Math.floor(x0 + hash2(k, 1, s) * (x1 - x0));
    let y = Math.floor(y0 + hash2(k, 2, s) * (y1 - y0));
    const dir = hash2(k, 3, s) < 0.5 ? -1 : 1;
    for (let j = 0; j < 14; j++) {
      if (iced(x, y) && !nearOpen(x, y, 1)) r.set(x, y, ICE.crack);
      x += dir;
      if (hash2(k, 10 + j, s) < 0.45) y += hash2(k, 40 + j, s) < 0.5 ? -1 : 1;
    }
    s += 1;
  }
  return iced;
}

// ---------------------------------------------------------------------------
// Frosted window panes (Rebord)
// ---------------------------------------------------------------------------

/**
 * Frost in the 4 corners of a pane {x0, y0, x1, y1} (inclusive): radius round(2 + 14 × frost);
 * from each corner 4 frost strokes FROST.line (15°, 35°, 55°, 75°) of the radius length, a 2-px
 * twig every 3 px, over a dithered FROST.light veil (bayer < 0.35) up to 60 % of the radius.
 * Stays at least `clear` px away from the `avoid` points.
 */
export function windowFrost(r, pane, frost, { avoid = [], clear = 19 } = {}) {
  if (!(frost > 0)) return;
  const rad = Math.round(2 + 14 * frost);
  const ok = (x, y) => x >= pane.x0 && x <= pane.x1 && y >= pane.y0 && y <= pane.y1 && avoid.every((p) => Math.hypot(p.x - x, p.y - y) >= clear);
  const corners = [[pane.x0, pane.y0, 1, 1], [pane.x1, pane.y0, -1, 1], [pane.x0, pane.y1, 1, -1], [pane.x1, pane.y1, -1, -1]];
  for (const [cx, cy, sx, sy] of corners) {
    // veil
    const vr = rad * 0.6;
    for (let dy = 0; dy <= rad; dy++) {
      for (let dx = 0; dx <= rad; dx++) {
        const d = Math.hypot(dx, dy);
        const x = cx + sx * dx;
        const y = cy + sy * dy;
        if (!ok(x, y)) continue;
        if (d <= vr && bayer(x, y) < 0.35 * (1 - (d / (vr + 1)) * 0.5)) r.set(x, y, FROST.light);
        else if (d <= vr + 2 && bayer(x, y) < 0.1) r.set(x, y, FROST.mid);
      }
    }
    // strokes with twigs
    for (const deg of [15, 35, 55, 75]) {
      const a = (deg * Math.PI) / 180;
      const ux = Math.cos(a) * sx;
      const uy = Math.sin(a) * sy;
      for (let i = 0; i <= rad; i++) {
        const x = Math.round(cx + ux * i);
        const y = Math.round(cy + uy * i);
        if (ok(x, y)) r.set(x, y, FROST.line);
        if (i > 1 && i % 3 === 0 && i < rad) {
          // twig: 2 px, perpendicular-ish, alternating sides
          const side = (i / 3) % 2 ? 1 : -1;
          const tx = -uy * side;
          const ty = ux * side;
          for (let k = 1; k <= 2; k++) {
            const px = Math.round(cx + ux * (i + k * 0.6) + tx * k);
            const py = Math.round(cy + uy * (i + k * 0.6) + ty * k);
            if (ok(px, py)) r.set(px, py, k === 1 ? FROST.line : FROST.light);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Bare branches (rule 3)
// ---------------------------------------------------------------------------

/**
 * Grows a branch skeleton from (x, y): a gently bending limb that forks into 2 (sometimes 3)
 * thinner branches, `depth` times. Angles in radians (−π/2 = up). Deterministic for a given R.
 * @returns {Array<{pts: number[][], w0: number, w1: number}>} segments (widths in px)
 */
export function growBranches(R, x, y, angle, len, width, depth, { spread = 0.55, up = 0.18, shrink = [0.6, 0.78], forks = 2, within = null, out = [] } = {}) {
  const n = Math.max(2, Math.round(len / 3));
  const bend = R.range(-0.3, 0.3);
  let a = angle;
  let px = x;
  let py = y;
  const pts = [[x, y]];
  for (let i = 1; i <= n; i++) {
    a += bend / n + R.range(-0.07, 0.07);
    a += (-Math.PI / 2 - a) * up * 0.25;
    px += (Math.cos(a) * len) / n;
    py += (Math.sin(a) * len) / n;
    if (within && !within(Math.round(px), Math.round(py))) break;
    pts.push([px, py]);
  }
  const w1 = Math.max(1, width - 1);
  if (pts.length > 1) out.push({ pts, w0: width, w1 });
  const kids = depth > 0 && pts.length > 1 ? forks + (R.chance(0.3) ? 1 : 0) : 0;
  const draws = [];
  for (let k = 0; k < 3; k++) draws.push([R.range(0.5, 1.1), R.range(shrink[0], shrink[1])]);
  for (let k = 0; k < kids; k++) {
    const side = kids === 3 ? k - 1 : k === 0 ? -1 : 1;
    const [sp, sh] = draws[k];
    growBranches(R, px, py, a + side * spread * sp, len * sh, w1, depth - 1, { spread, up, shrink, forks, within, out });
  }
  return out;
}

/** Stamps the segments into masks by width: thick (>= 2) and twig (1). */
export function stampBranches(segments, { thick = createMask(), twig = createMask(), clip = null } = {}) {
  for (const s of segments) {
    const pts = s.pts;
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.ceil(len * 2));
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const x = ax + (bx - ax) * f;
        const y = ay + (by - ay) * f;
        const w = s.w0 + (s.w1 - s.w0) * ((run + len * f) / (total || 1));
        const rw = Math.round(w);
        if (rw <= 1) {
          const px = Math.floor(x);
          const py = Math.floor(y);
          if (!clip || clip(px, py)) twig.set(px, py);
        } else {
          const half = rw / 2;
          for (let dy = -Math.ceil(half); dy <= Math.ceil(half); dy++) {
            for (let dx = -Math.ceil(half); dx <= Math.ceil(half); dx++) {
              if (dx * dx + dy * dy > half * half + 0.25) continue;
              const px = Math.floor(x + dx);
              const py = Math.floor(y + dy);
              if (!clip || clip(px, py)) thick.set(px, py);
            }
          }
        }
      }
      run += len;
    }
  }
  return { thick, twig };
}

/**
 * Paints stamped branches: thick parts shaded (light upper rim, dark lower rim, outline on
 * the parts at least 4 px thick), twigs in one colour.
 * colors = { light, mid, dark, outline, twig }
 */
export function drawBranches(r, { thick, twig }, colors, box = [0, 0, r.width, r.height]) {
  const [x0, y0, x1, y1] = box;
  for (let y = Math.max(0, y0); y < Math.min(r.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(r.width, x1); x++) {
      if (thick(x, y)) {
        const up = thick(x, y - 1);
        const down = thick(x, y + 1);
        const wide = thick(x, y - 2) || thick(x, y + 2) ? (thick(x - 2, y) || thick(x + 2, y) ? 1 : 0) : 0;
        let c = colors.mid;
        if (!up) c = colors.light;
        else if (!down) c = colors.dark;
        if (colors.outline && wide && (!thick(x - 1, y) || !thick(x + 1, y)) && thick(x, y - 3) && thick(x, y + 3)) c = colors.outline;
        r.set(x, y, c);
      } else if (twig(x, y)) {
        r.set(x, y, colors.twig);
      }
    }
  }
}

/** Points of the segments thinner than `maxW` (twig ends, for blossoms and fruit), every `step`. */
export function twigPoints(segments, { maxW = 1.5, step = 3 } = {}) {
  const out = [];
  for (const s of segments) {
    if (s.w1 > maxW) continue;
    for (let i = 1; i < s.pts.length; i += step) out.push([Math.round(s.pts[i][0]), Math.round(s.pts[i][1])]);
    const last = s.pts[s.pts.length - 1];
    out.push([Math.round(last[0]), Math.round(last[1])]);
  }
  return out;
}
