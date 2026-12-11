/**
 * Procedural, deterministic placeholder decors (180x320) and foregrounds
 * (180x64). Layout of docs/GDD.md §4.6: sky 0-120, middle 120-220, ground
 * 220-320. Colours from art/_palette_wazo.pxs plus a few decor extras.
 */
import { ellipse, polygon, or, ellipseTone, bevelTone, bayer, mixHex } from '../raster.js';
import { createRng } from '../prng.js';

export const P = {
  K: '#2e1d26', k: '#6b4344', W: '#fff6e6', w: '#c8d2ea',
  v: '#b5dc63', V: '#6cb04a', F: '#3a7d44', f: '#24513f',
  t: '#d9a066', T: '#a0663d', d: '#66402c', y: '#ecd29b',
  s: '#c3b8b5', S: '#8c8088', c: '#c7ecf7', C: '#86c8ec',
  a: '#a6e0f0', A: '#4a95d1', N: '#2c5f99',
  p: '#f7a1bf', Y: '#ffd84f', L: '#a184d8', o: '#ffd37a', O: '#f29e3b', U: '#b45f2b',
};
const SKY_TOP = '#6fb6e4';
const SKY_MID = '#a2d8f0';
const HORIZON = '#e2f3ec';
const HILL_FAR = ['#cfe8c4', '#a9d4a4', '#8cc08e'];
const MEADOW = ['#c8e66e', '#9fd05a', '#7cbc4e'];
const APPLE = ['#ff9a7a', '#e2574c', '#a83636'];
const POPPY = ['#ff8a6a', '#e0503c', '#a02e26'];
const CORNFLOWER = ['#9cb4ff', '#5f86e8', '#3a56b0'];

export const BG_W = 180;
export const BG_H = 320;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Vertical gradient of colour bands with short ordered-dither transitions. */
export function vgrad(r, y0, y1, colors, x0 = 0, x1 = r.width) {
  const n = colors.length - 1;
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = Math.min(1, Math.max(0, (t - i - 0.5) * 3 + 0.5));
    for (let x = x0; x < x1; x++) r.set(x, y, f > bayer(x, y) ? colors[i + 1] : colors[i]);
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

export function hill(r, fn, colors, y1, x0 = 0, x1 = r.width) {
  for (let x = x0; x < x1; x++) {
    const top = Math.round(fn(x));
    for (let y = Math.max(0, top); y < y1; y++) {
      const c = y === top ? colors[0] : y < top + 3 && bayer(x, y) < 0.5 ? colors[0] : colors[1];
      r.set(x, y, c);
    }
  }
}

/** Rounded leafy crown made of shaded blobs, outlined in dark green. */
export function crown(r, blobs, ramp, outlineC, R, { leaves = true } = {}) {
  const shapes = blobs.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry || rx));
  const tones = blobs.map(([x, y, rx, ry]) => ellipseTone(x, y, rx, ry || rx, 0, { light: 0.5, shadow: 0.18 }));
  const all = or(...shapes);
  const box = all.box;
  r.fill(all, (x, y) => {
    for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i](x, y)) return ramp[tones[i](x, y)];
    return undefined;
  }, box);
  if (leaves) {
    const count = Math.floor(((box[2] - box[0]) * (box[3] - box[1])) / 18);
    for (let i = 0; i < count; i++) {
      const x = Math.floor(R.range(box[0], box[2]));
      const y = Math.floor(R.range(box[1], box[3]));
      if (!all(x, y) || !all(x + 2, y + 1)) continue;
      let tone = 1;
      for (let k = shapes.length - 1; k >= 0; k--) if (shapes[k](x, y)) { tone = tones[k](x, y); break; }
      const c = tone === 0 ? ramp[1] : tone === 1 ? (R.chance(0.5) ? ramp[0] : ramp[2]) : ramp[1];
      r.set(x, y, c);
      r.set(x + 1, y, c);
      if (R.chance(0.5)) r.set(x + 1, y - 1, c);
    }
  }
  if (outlineC) {
    for (let y = box[1]; y < box[3]; y++) {
      for (let x = box[0]; x < box[2]; x++) {
        if (all(x, y) && (!all(x + 1, y) || !all(x, y + 1) || !all(x - 1, y) || !all(x, y - 1))) r.set(x, y, outlineC);
      }
    }
  }
  return all;
}

export function tuft(r, x, y, light, dark) {
  r.set(x, y, dark);
  r.set(x, y - 1, light);
  r.set(x - 1, y, dark);
  r.set(x + 1, y - 1, light);
  r.set(x + 2, y, dark);
}

export function grassField(r, y0, y1, ramp, R, density = 0.02) {
  vgrad(r, y0, y1, [ramp[0], ramp[1], ramp[1], ramp[2]]);
  const n = Math.floor((y1 - y0) * r.width * density);
  for (let i = 0; i < n; i++) {
    const x = R.int(1, r.width - 2);
    const y = R.int(y0 + 3, y1 - 1);
    const depth = (y - y0) / (y1 - y0);
    tuft(r, x, y, depth < 0.5 ? ramp[0] : ramp[1], ramp[2]);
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

/** Shaded wooden post (w x h) with a light left edge and dark right edge. */
function post(r, x, y, w, h) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const c = i === 0 ? P.t : i === w - 1 ? P.d : j < 2 ? P.t : P.T;
      r.set(x + i, y + j, c);
    }
  }
  r.hline(x, x + w - 1, y, P.t);
  r.set(x + w - 1, y, P.T);
  for (let j = 4; j < h - 2; j += 7) r.set(x + 1 + (j % 2), y + j, P.d);
}

/**
 * Weathered post the perch branch is tied to (decors without a tree there):
 * outline, split top with moss, rope ties just above / below the branch rows
 * [b0, b1] (the perch sprite's left end overlaps the post's right edge).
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
}

function rail(r, x0, x1, y, h = 3) {
  for (let x = x0; x <= x1; x++) {
    r.set(x, y, P.t);
    for (let j = 1; j < h - 1; j++) r.set(x, y + j, P.T);
    r.set(x, y + h - 1, P.d);
  }
}

function pebble(r, x, y, R) {
  const big = R.chance(0.4);
  r.set(x, y, P.s);
  r.set(x + 1, y, P.S);
  if (big) {
    r.set(x, y - 1, P.s);
    r.set(x + 1, y - 1, P.s);
    r.set(x + 2, y, P.S);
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

function sky(r, y1, R, clouds) {
  vgrad(r, 0, y1, [SKY_TOP, P.C, SKY_MID, P.c, HORIZON]);
  for (const [x, y, s] of clouds) cloud(r, x, y, s, R);
}

function barkTrunk(r, shape, box, lightEdgeX, R) {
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

// ---------------------------------------------------------------------------
// Decors
// ---------------------------------------------------------------------------

export function paintOrchard(r) {
  const R = createRng('bg.orchard');
  sky(r, 150, R, [[128, 30, 14], [168, 72, 9], [96, 82, 7]]);
  hill(r, (x) => 122 + 5 * Math.sin(x * 0.035 + 1) + 3 * Math.sin(x * 0.09), HILL_FAR, 170);
  hill(r, (x) => 136 + 4 * Math.sin(x * 0.05 + 2.5) + 2 * Math.sin(x * 0.13), [HILL_FAR[1], HILL_FAR[2]], 170);
  // far trees along the horizon
  for (let x = 92; x < 190; x += 13) {
    const cx = x + R.int(-3, 3);
    const cy = 134 + R.int(-3, 2);
    r.rect(cx - 1, cy + 4, 2, 6, P.d);
    crown(r, [[cx, cy, 6, 5.5], [cx + 3, cy + 2, 4, 3.5]], ['#8fc66a', '#5fa24c', '#3f7f44'], null, R, { leaves: false });
  }
  // meadow (middle plane) then ground
  grassField(r, 144, 228, MEADOW, R, 0.012);
  grassField(r, 228, 320, [P.v, P.V, P.F], R, 0.03);
  for (let x = 0; x < 180; x++) if (bayer(x, 228) < 0.5) r.set(x, 228, MEADOW[2]);
  // fence (behind the tree)
  rail(r, 54, 179, 193);
  rail(r, 54, 179, 205);
  for (const x of [62, 90, 118, 146, 174]) post(r, x, 186, 5, 36);
  // clover and flowers on the ground
  for (let i = 0; i < 26; i++) {
    const x = R.int(40, 175);
    const y = R.int(236, 315);
    if (R.chance(0.35)) flower(r, x, y, ['#ffffff', '#f4f0ff', '#d8d0e8'], '#f7a1bf');
    else r.plot([[x, y, P.v], [x + 1, y, P.v], [x, y + 1, P.V], [x + 1, y - 1, P.F]]);
  }
  for (let i = 0; i < 18; i++) flower(r, R.int(70, 178), R.int(150, 220), [P.W, P.W, P.w], P.Y);
  // apple tree: trunk, fork at (40,132), low branch out to the perch
  const trunk = polygon([
    [2, 320], [4, 304], [12, 296], [18, 250], [20, 200], [22, 160], [18, 120], [10, 70], [22, 66], [30, 116],
    [38, 136], [44, 128], [62, 92], [72, 96], [54, 134], [46, 152], [44, 200], [46, 250], [50, 296], [60, 304], [64, 320],
  ]);
  barkTrunk(r, trunk, [0, 60, 80, 320], 0, R);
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
  // knot hole and roots shadow
  r.fill(ellipse(32, 238, 3, 4.5), P.K);
  r.fill(ellipse(32.5, 238.5, 1.8, 3), '#1e1418');
  r.fill(ellipse(33, 312, 30, 5), (x, y) => (r.has(x, y) && r.is(x, y, P.T) ? undefined : bayer(x, y) < 0.5 ? P.F : undefined));
  // canopy with apples
  const leafRamp = ['#9ad25e', '#5fa24c', '#3a7d44'];
  const canopy = crown(r, [
    [26, 26, 22, 18], [58, 24, 22, 17], [86, 44, 18, 15], [12, 58, 18, 16], [44, 56, 26, 20],
    [76, 76, 18, 14], [22, 92, 18, 14], [52, 94, 18, 13], [92, 72, 10, 9],
  ], leafRamp, P.f, R);
  for (let i = 0; i < 16; i++) {
    const x = R.int(8, 96);
    const y = R.int(14, 104);
    if (!canopy(x, y) || !canopy(x + 3, y + 3)) continue;
    r.plot([[x + 1, y, APPLE[1]], [x, y + 1, APPLE[1]], [x + 1, y + 1, APPLE[0]], [x + 2, y + 1, APPLE[1]], [x + 1, y + 2, APPLE[2]], [x + 2, y + 2, APPLE[2]], [x, y + 2, APPLE[1]], [x + 1, y - 1, P.d]]);
  }
  // a leafy shoot on the low branch, close to the trunk
  crown(r, [[52, 168, 6, 4.5], [47, 165, 4.5, 3.5]], leafRamp, P.f, R);
  r.plot([[54, 168, APPLE[1]], [55, 168, APPLE[1]], [54, 169, APPLE[2]], [55, 169, APPLE[2]]]);
  // fallen apples and tall grass at the trunk foot
  r.plot([[70, 300, APPLE[1]], [71, 300, APPLE[0]], [70, 301, APPLE[2]], [71, 301, APPLE[1]], [72, 301, APPLE[2]]]);
  r.plot([[96, 292, APPLE[1]], [97, 292, APPLE[0]], [96, 293, APPLE[2]], [97, 293, APPLE[2]]]);
  for (let x = 0; x < 180; x += 2) {
    const h = 3 + Math.round(3 * Math.abs(Math.sin(x * 0.7)));
    for (let j = 0; j < h; j++) r.set(x + (j > h / 2 ? 1 : 0), 319 - j, j > h - 2 ? P.v : P.V);
  }
}

export function paintPond(r) {
  const R = createRng('bg.pond');
  sky(r, 140, R, [[46, 36, 13], [140, 58, 10], [104, 22, 6]]);
  hill(r, (x) => 116 + 4 * Math.sin(x * 0.04), HILL_FAR, 160);
  // tree line
  const blobs = [];
  for (let x = -6; x < 190; x += 11) blobs.push([x + R.int(-2, 2), 132 + R.int(-5, 4), R.range(8, 11), R.range(9, 12)]);
  crown(r, blobs, ['#7cbc5c', '#4e9448', '#30683e'], P.f, R);
  grassField(r, 150, 210, MEADOW, R, 0.015);
  // water
  const top = (x) => 204 + 2 * Math.sin(x * 0.08) + 1.5 * Math.sin(x * 0.21);
  const bottom = (x) => 262 + 3 * Math.sin(x * 0.06 + 1) + 1.5 * Math.sin(x * 0.19);
  for (let x = 0; x < 180; x++) {
    const t0 = Math.round(top(x));
    const b0 = Math.round(bottom(x));
    for (let y = t0; y <= b0; y++) {
      const depth = (y - t0) / (b0 - t0);
      let c = depth < 0.18 ? (bayer(x, y) < 0.6 ? P.a : P.A) : depth < 0.75 ? P.A : bayer(x, y) < (depth - 0.75) * 4 ? P.N : P.A;
      if (y === t0) c = P.F;
      r.set(x, y, c);
    }
    r.set(x, b0 + 1, P.y);
  }
  for (let i = 0; i < 40; i++) {
    const x = R.int(4, 170);
    const y = R.int(212, 256);
    const len = R.int(3, 10);
    if (r.is(x, y, P.A) && r.is(x + len, y, P.A)) r.hline(x, x + len, y, R.chance(0.7) ? P.a : P.c);
  }
  // lily pads
  for (const [x, y, rx] of [[44, 230, 7], [62, 246, 5], [96, 222, 6], [140, 252, 6], [28, 252, 5]]) {
    const pad = ellipse(x, y, rx, rx * 0.42);
    const notch = polygon([[x, y], [x + rx + 1, y - 2], [x + rx + 1, y + 1]]);
    r.fill((px, py) => pad(px, py) && !notch(px, py), (px, py) => (!pad(px, py + 1) ? P.f : !pad(px, py - 1) ? P.v : P.V), pad.box);
  }
  flower(r, 44, 228, [P.W, P.p, '#d8708e'], P.Y);
  flower(r, 140, 250, [P.W, P.p, '#d8708e'], P.Y);
  // front bank
  grassField(r, 266, 320, [P.v, P.V, P.F], R, 0.03);
  for (let x = 0; x < 180; x++) {
    const b0 = Math.round(bottom(x));
    for (let y = b0 + 1; y < b0 + 6; y++) r.set(x, y, y < b0 + 3 ? P.y : bayer(x, y) < 0.5 ? P.y : P.v);
  }
  for (let i = 0; i < 14; i++) pebble(r, R.int(4, 176), R.int(268, 274), R);
  // pontoon (right)
  const dockTop = 236;
  for (let x = 116; x < 180; x++) {
    for (let y = dockTop; y < dockTop + 8; y++) r.set(x, y, (x - 116) % 7 === 0 ? P.T : y === dockTop ? '#f0c088' : P.t);
    r.set(x, dockTop + 8, P.T);
    r.set(x, dockTop + 9, P.d);
    r.set(x, dockTop + 10, P.K);
  }
  r.vline(115, dockTop, dockTop + 10, P.K);
  for (const x of [120, 142, 164]) {
    r.rect(x, dockTop + 11, 3, 14, P.d);
    r.vline(x, dockTop + 11, dockTop + 24, P.T);
    r.hline(x - 2, x + 4, dockTop + 25, P.a);
  }
  r.fill((x, y) => x > 116 && y > dockTop + 10 && y < dockTop + 22 && r.is(x, y, P.A), P.N, [116, dockTop + 10, 180, dockTop + 22]);
  // old post on the far bank: perch.branch (perch point (56,182)) is tied to it, rows 181-188
  perchPost(r, 17, 174, 9, 32, 181, 188);
  // reeds and cattails (left)
  for (let i = 0; i < 16; i++) {
    const x = R.int(0, 26);
    const h = R.int(40, 80);
    const base = R.int(262, 278);
    for (let j = 0; j < h; j++) r.set(x + Math.round(Math.sin(j * 0.05) * 1.5), base - j, j % 9 === 0 ? P.V : P.F);
    if (R.chance(0.55)) {
      const tx = x + Math.round(Math.sin((h - 6) * 0.05) * 1.5);
      r.rect(tx - 1, base - h + 2, 3, 7, P.T);
      r.vline(tx + 1, base - h + 2, base - h + 8, P.d);
      r.set(tx - 1, base - h + 2, P.t);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = R.int(150, 178);
    const base = R.int(270, 282);
    for (let j = 0; j < 22; j++) r.set(x + Math.round(j * 0.2), base - j, j % 6 === 0 ? P.V : P.F);
  }
}

export function paintWoods(r) {
  const R = createRng('bg.woods');
  vgrad(r, 0, 230, ['#a8d098', '#88bc78', '#6ea862', '#5a9452']);
  // far misty trunks
  for (let x = 4; x < 180; x += R.int(12, 24)) {
    const w = R.int(3, 7);
    const far = R.chance(0.5);
    const base = far ? ['#b0c8a0', '#9cb890'] : ['#9cb890', '#7e9e76'];
    for (let y = 40; y < 230; y++) for (let i = 0; i < w; i++) r.set(x + i, y, i === 0 ? base[0] : base[1]);
  }
  // canopy at the top
  const blobs = [];
  for (let x = -10; x < 200; x += 16) blobs.push([x + R.int(-4, 4), 18 + R.int(-6, 10), R.range(16, 22), R.range(14, 20)]);
  for (let x = 0; x < 190; x += 24) blobs.push([x + R.int(-4, 4), 52 + R.int(-6, 8), R.range(10, 14), R.range(8, 11)]);
  crown(r, blobs, ['#7cbc5c', '#3f8a46', '#285e3a'], P.f, R);
  for (let i = 0; i < 8; i++) {
    const x = R.int(10, 170);
    const y = R.int(4, 30);
    r.fill(ellipse(x, y, R.range(2, 4), R.range(1.5, 3)), P.c);
  }
  // birches (right) and oak (left)
  for (const [x, w] of [[150, 9], [124, 5]]) {
    for (let y = 30; y < 300; y++) {
      for (let i = 0; i < w; i++) r.set(x + i, y, i === 0 ? '#ffffff' : i >= w - 2 ? P.w : P.W);
    }
    for (let y = 40; y < 296; y += R.int(7, 14)) {
      const len = R.int(2, w - 1);
      const sx = x + R.int(0, w - len);
      r.hline(sx, sx + len - 1, y, P.K);
      if (R.chance(0.5)) r.set(sx + 1, y + 1, P.k);
    }
    r.vline(x - 1, 30, 299, P.K);
    r.vline(x + w, 30, 299, P.K);
  }
  const oak = polygon([[0, 20], [24, 20], [28, 200], [34, 290], [46, 304], [0, 304]]);
  barkTrunk(r, oak, [0, 20, 50, 306], 0, R);
  // ground
  vgrad(r, 226, 320, ['#7aa04a', '#5e8a3e', '#4c7434', '#3e6030']);
  for (let x = 0; x < 180; x++) if (bayer(x, 226) < 0.5) r.set(x, 226, '#5a7a3a');
  const bushes = [];
  for (let x = 30; x < 190; x += 13) bushes.push([x + R.int(-3, 3), 224 + R.int(-3, 2), R.range(7, 10), R.range(5, 7)]);
  crown(r, bushes, ['#6aa84e', '#3f7a40', '#2a5a34'], P.f, R);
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
  // ferns
  for (const [fx, fy, s] of [[58, 270, 1.6], [96, 306, 1.8], [168, 262, 1.4], [8, 300, 1.6]]) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 14 * s; j++) {
        const x = Math.round(fx + side * j * 0.9);
        const y = Math.round(fy - j * 0.9 + (j * j) * 0.04 * side * side);
        r.set(x, y, P.F);
        for (let l = 1; l < 4 - j / (6 * s); l++) {
          r.set(x + side, y - l, l === 1 ? '#7cbc5c' : P.V);
        }
      }
    }
    r.vline(fx, fy - 2, fy + 2, P.f);
  }
  // mossy stump
  const sx = 112;
  const sy = 246;
  r.fill(polygon([[sx, sy], [sx + 32, sy], [sx + 34, sy + 22], [sx - 2, sy + 22]]), (x, y) => (x < sx + 3 ? P.t : x > sx + 28 ? P.d : P.T));
  r.fill(ellipse(sx + 16, sy, 16, 4.5), (x, y) => (Math.round(Math.hypot((x - sx - 16) / 4, y - sy)) % 2 ? P.t : P.y));
  r.fill(ellipse(sx + 16, sy, 2, 1), P.T);
  r.fill(ellipse(sx + 10, sy - 1, 9, 3), (x, y) => (bayer(x, y) < 0.6 ? '#94c45a' : P.V));
  r.fill(ellipse(sx + 30, sy + 10, 4, 7), (x, y) => (bayer(x, y) < 0.5 ? P.V : P.F));
  r.fill((x, y) => r.has(x, y) && (x === sx - 2 || x === sx + 34) && y > sy && y < sy + 22, P.K, [sx - 2, sy, sx + 35, sy + 22]);
  r.hline(sx - 2, sx + 34, sy + 22, '#2e3a22');
  // mushrooms
  for (const [mx, my] of [[104, 270], [150, 276], [70, 290]]) {
    r.rect(mx - 1, my - 3, 3, 4, P.W);
    r.vline(mx + 1, my - 3, my, P.w);
    r.fill(ellipse(mx + 0.5, my - 4, 4.5, 2.8), (x, y) => (y > my - 3 ? '#a8302a' : x < mx - 1 ? '#f0705a' : '#d9493c'));
    r.plot([[mx - 1, my - 5, P.W], [mx + 2, my - 4, P.W], [mx, my - 6, P.W]]);
  }
  // light rays
  const ray = (x, y) => {
    const u = (x - y * 0.55 + 400) % 70;
    return y < 300 && (u < 9 || (u > 30 && u < 34));
  };
  tint(r, ray, '#fff6c8', 0.18);
}

export function paintMeadow(r) {
  const R = createRng('bg.meadow');
  sky(r, 168, R, [[40, 40, 16], [130, 70, 12], [92, 24, 7], [160, 112, 8]]);
  // sun
  r.fill(ellipse(152, 26, 11, 11), '#fff2b0');
  r.fill(ellipse(152, 26, 8, 8), (x, y) => (ellipse(150, 24, 4, 4)(x, y) ? '#fff8d8' : P.Y));
  hill(r, (x) => 150 + 6 * Math.sin(x * 0.03 + 0.4), ['#c4e0d0', '#9cc7b8'], 175);
  hill(r, (x) => 168 - 26 * Math.exp(-((x - 48) ** 2) / 2600) + 2 * Math.sin(x * 0.1), MEADOW, 230);
  grassField(r, 186, 230, MEADOW, R, 0.01);
  for (let i = 0; i < 60; i++) {
    const x = R.int(0, 179);
    const y = R.int(176, 226);
    if (r.has(x, y)) r.set(x, y, R.pick([POPPY[1], CORNFLOWER[1], P.W, P.Y]));
  }
  grassField(r, 230, 320, [P.v, P.V, P.F], R, 0.035);
  for (let x = 0; x < 180; x++) if (bayer(x, 230) < 0.5) r.set(x, 230, MEADOW[2]);
  // fence post with wire
  post(r, 150, 196, 6, 66);
  r.hline(150, 155, 196, P.t);
  r.line(0, 214, 150, 206, P.S);
  r.line(0, 232, 150, 226, P.S);
  r.vline(156, 198, 261, P.K);
  // post planted in the hillside, holding the wires: perch.branch (perch point (60,184)) is tied to it, rows 183-190
  perchPost(r, 23, 177, 7, 62, 183, 190);
  // flowers, bigger near the bottom
  for (let i = 0; i < 70; i++) {
    const y = R.int(236, 318);
    const x = R.int(2, 177);
    const kind = R.next();
    stem(r, x, y + 2, R.int(2, 4));
    if (kind < 0.45) flower(r, x, y, POPPY, '#2e1d26');
    else if (kind < 0.75) flower(r, x, y, CORNFLOWER, '#3a56b0');
    else flower(r, x, y, ['#ffffff', P.W, P.w], P.Y);
  }
  for (let i = 0; i < 12; i++) {
    const x = R.int(6, 172);
    const y = R.int(282, 314);
    r.fill(ellipse(x, y, 2.6, 2.2), (px, py) => (py < y - 0.5 ? POPPY[0] : POPPY[1]));
    r.set(Math.floor(x), Math.floor(y), '#2e1d26');
  }
}

// ---------------------------------------------------------------------------
// Foregrounds (180x64, transparent above the grass)
// ---------------------------------------------------------------------------

function fgGrass(r, R, ramp, height = 26) {
  for (let x = 0; x < 180; x++) {
    const h = Math.round(height * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.37) * Math.cos(x * 0.11)))) + R.int(0, 4);
    const lean = R.chance(0.5) ? 1 : -1;
    for (let j = 0; j < h; j++) {
      const xx = x + Math.round(((j / h) ** 2) * 3 * lean);
      r.set(xx, 63 - j, j > h - 3 ? ramp[0] : j > h / 2 ? ramp[1] : ramp[2]);
    }
  }
}

export function paintForeground(decor) {
  return (r) => {
    const R = createRng(`fg.${decor}`);
    if (decor === 'pond') {
      for (const x0 of [0, 150]) {
        for (let i = 0; i < 10; i++) {
          const x = x0 + R.int(0, 28);
          const h = R.int(22, 56);
          for (let j = 0; j < h; j++) r.set(x, 63 - j, j % 7 === 0 ? P.V : P.F);
          if (R.chance(0.5)) r.rect(x - 1, 63 - h, 3, 6, P.T);
        }
      }
      fgGrass(r, R, [P.v, P.V, P.F], 10);
    } else if (decor === 'woods') {
      for (const [fx, s] of [[14, 1.3], [170, 1.2]]) {
        for (const side of [-1, 1]) {
          for (let j = 0; j < 20 * s; j++) {
            const x = Math.round(fx + side * j * 0.8);
            const y = Math.round(60 - j * 1.4 + j * j * 0.05);
            r.set(x, y, P.F);
            for (let l = 1; l < 5 - j / (5 * s); l++) r.set(x + side, y - l, l === 1 ? '#7cbc5c' : P.V);
          }
        }
      }
      fgGrass(r, R, ['#94b04e', '#5e8a3e', '#3e6030'], 8);
    } else if (decor === 'meadow') {
      fgGrass(r, R, [P.v, P.V, P.F], 30);
      for (let i = 0; i < 9; i++) {
        const x = R.int(4, 176);
        const y = R.int(26, 44);
        stem(r, x, y + 2, 63 - y - 2);
        flower(r, x, y, i % 2 ? POPPY : CORNFLOWER, i % 2 ? '#2e1d26' : '#3a56b0');
      }
    } else {
      fgGrass(r, R, [P.v, P.V, P.F], 24);
      for (let i = 0; i < 6; i++) {
        const x = R.int(6, 174);
        const y = R.int(40, 52);
        stem(r, x, y + 1, 63 - y - 1, P.V);
        flower(r, x, y, ['#ffffff', '#f4f0ff', '#d8d0e8'], '#f7a1bf');
      }
    }
  };
}

export const DECOR_PAINTERS = {
  orchard: paintOrchard,
  pond: paintPond,
  woods: paintWoods,
  meadow: paintMeadow,
};
