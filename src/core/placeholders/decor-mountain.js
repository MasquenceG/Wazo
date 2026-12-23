/**
 * Decor `bg.mountain` « La Montagne » (180x320, v1.3) and its foreground: an alpine pasture
 * under summits that stay white all year, an old Swiss stone pine on the left (its low branch
 * carries the perch), a far chalet, larches, a limestone wall with ledges and its scree on
 * the right.
 *
 * Seasons (same rules as ./decors.js): alpine climate (src/game/climate.js: earlier, deeper
 * and later snow), larches golden in autumn and bare in winter, evergreen stone pine and
 * spruces, crocuses at snowmelt, gentians and alpenrose in summer, cows in the summer pasture.
 */
import { ellipse, polygon, or, bayer, mixHex } from '../raster.js';
import { createRng } from '../prng.js';
import { localSnow } from '../../game/climate.js';
import {
  P, rampFn, hill, crown, grassField, drawTufts, flower, sky, barkTrunk, bottomLimit, snowBottomRow, fgGrass,
} from './decors.js';
import { stageRamp, boulder } from './decor-shore.js';
import {
  SNOW, FIR, CROCUS_VIOLET, YELLOW, seasonOrReference, skyColors, noise, hash2, keepTest, snowGround, snowCap, snowFoot, frostSpeckle, createMask,
} from './season-kit.js';

const PINE = ['#7fae84', '#4a8060', '#2b5847', '#1a3a35'];
const STONE = ['#ddd5cb', '#b6abaa', '#8d8391', '#5c5268'];
const GENTIAN = ['#6f8cf4', '#3454d0', '#2236a0'];
const ROSE = ['#ff9cb8', '#e8557e', '#b03060'];
const ALPENROSE_LEAF = ['#5e8a48', '#3c6a3c', '#264a32'];
/** Larch needles by leaf stage: the only conifer that turns golden and sheds them. */
const LARCH = {
  tender: ['#c6e88a', '#96c866', '#669a50'],
  summer: ['#9cc46c', '#6c9e54', '#467a48'],
  golden: ['#ffdc6c', '#eeb040', '#b87a2c'],
  russet: ['#f8c050', '#d98e30', '#9c6026'],
  brown: ['#c89a60', '#9a7048', '#6a4a30'],
};

const RIDGE = [[-6, 100], [10, 84], [22, 90], [36, 76], [50, 84], [62, 66], [70, 71], [84, 50], [97, 33], [106, 42], [113, 56], [124, 50], [136, 70], [148, 58], [158, 66], [172, 54], [186, 64]];
function ridgeAt(x) {
  let i = 1;
  while (i < RIDGE.length - 1 && RIDGE[i][0] < x) i++;
  const [ax, ay] = RIDGE[i - 1];
  const [bx, by] = RIDGE[i];
  return ay + ((by - ay) * (x - ax)) / (bx - ax);
}

/** Summits: lit and shaded faces, eternal snow down to a line that follows the season. */
function summits(r, S, snow) {
  const hz = skyColors(S.ramps.sky)[3];
  const mix = (c, k) => mixHex(c, hz, k);
  const lit = [mix('#ffffff', 0), mix('#e6ecf4', 0.05), mix('#b8b0b8', 0.2), mix('#9c949f', 0.2)];
  const dark = [mix('#c6d4ec', 0.05), mix('#aabce0', 0.08), mix('#8a849c', 0.2), mix('#726e8a', 0.2)];
  const jag = noise('bg.mountain:jag', 4, 3);
  const wig = noise('bg.mountain:wig', 9, 13);
  const gully = noise('bg.mountain:gully', 5, 24);
  const line = 70 + 66 * snow;
  for (let x = 0; x < 180; x++) {
    const t = Math.round(ridgeAt(x) + (jag(x, 0) - 0.5) * 4);
    for (let y = t; y < 142; y++) {
      const d = y - t;
      const u = x - 0.42 * d + (wig(x, y) - 0.5) * 13;
      const slope = ridgeAt(u + 2) - ridgeAt(u - 2);
      const face = slope < 0 ? lit : dark;
      const white = y < line + (gully(x + d * 0.25, y) - 0.5) * 46 - (slope < 0 ? 3 : -4);
      const rough = jag(x + d, y) < 0.32 ? 1 : 0;
      let c = face[(white ? 0 : 2) + rough];
      if (d === 0 && face === lit) c = white ? '#ffffff' : lit[2];
      r.set(x, y, y > 124 && bayer(x, y) < (y - 124) / 26 ? mix(c, 0.35) : c);
    }
  }
}

/** Small conifer (h px tall) standing on (x, y): larch (seasonal) or spruce (evergreen). */
function conifer(r, x, y, h, { larch, col, keep, snow, seed }) {
  const half = (j) => Math.max(0, (h - j) * 0.3 + ((h - j) % 3 === 0 ? 0.8 : 0));
  r.set(x, y, P.d);
  for (let j = 1; j <= h; j++) {
    const w = Math.round(half(j));
    for (let dx = -w; dx <= w; dx++) {
      const xx = x + dx;
      const yy = y - j;
      if (larch && !keep(xx, yy)) {
        if (dx === 0) r.set(xx, yy, '#7c6658');
        else if (hash2(xx, yy, 300 + seed) < 0.34) r.set(xx, yy, '#a08c80');
        continue;
      }
      const tn = dx < 0 ? 0 : dx === 0 ? 1 : 2;
      r.set(xx, yy, larch ? col(tn, xx, yy) : FIR[tn]);
      const top = Math.abs(dx) >= Math.round(half(j + 1)) && dx <= 0;
      if (snow > 0 && top && hash2(xx, yy, 500 + seed) < snow * 0.9) r.set(xx, yy, SNOW.light);
    }
  }
}

function chalet(r, x, y, snow, cold) {
  // stone base, larch boards browned by the sun, wide shingle roof
  r.rect(x + 2, y - 4, 18, 5, '#b4aaa8');
  for (let i = 0; i < 18; i += 3) r.set(x + 2 + i + (i % 2), y - 3 + (i % 3), '#8c8290');
  for (let j = 0; j < 7; j++) r.hline(x + 2, x + 19, y - 11 + j, j % 2 ? '#8a5a3a' : '#7a4c32');
  r.vline(x + 14, y - 11, y, '#5a3828');
  for (let j = 0; j < 11; j++) for (let i = 15; i < 20; i++) if (r.is(x + i, y - 11 + j, '#8a5a3a')) r.set(x + i, y - 11 + j, '#6a4230');
  r.rect(x + 5, y - 9, 3, 3, '#ffe6a0');
  r.vline(x + 4, y - 9, y - 7, '#4a7a58');
  r.vline(x + 8, y - 9, y - 7, '#4a7a58');
  r.hline(x + 4, x + 8, y - 6, '#d85a50');
  r.rect(x + 10, y - 5, 3, 6, '#4a3028');
  r.rect(x + 16, y - 9, 2, 2, '#ffe6a0');
  const roof = polygon([[x - 1, y - 10], [x + 5, y - 18], [x + 18, y - 18], [x + 23, y - 10]]);
  r.fill(roof, (px, py) => (snow > 0.35 ? (py > y - 12 ? SNOW.shade : py === y - 18 ? SNOW.light : SNOW.base) : (px + py * 2) % 5 === 0 ? '#6e6470' : py < y - 16 ? '#a89ca0' : '#8a7e86'));
  // under deep snow the roof is white on white: a cold blue rim keeps its shape readable
  if (snow > 0.35) r.fill((px, py) => !roof(px, py) && py < y - 9 && (roof(px, py + 1) || roof(px - 1, py) || roof(px + 1, py)), '#8fa2c8', [x - 3, y - 20, x + 26, y - 9]);
  r.hline(x - 1, x + 22, y - 10, '#4a3a40');
  if (!(snow > 0.35)) snowCap(r, { shape: roof, snow, seed: 'chalet', minCols: 1 });
  r.rect(x + 15, y - 21, 3, 5, '#a89ca0');
  r.vline(x + 17, y - 21, y - 17, '#746a78');
  if (snow > 0.2) r.hline(x + 15, x + 17, y - 22, SNOW.light);
  if (cold > 0.25) r.plot([[x + 16, y - 24], [x + 17, y - 25], [x + 17, y - 26], [x + 18, y - 27], [x + 19, y - 28], [x + 18, y - 28], [x + 20, y - 30], [x + 21, y - 30]], '#f4f2f4');
}

/** Tarine-like cow, 7x5, grazing. */
function cow(r, x, y, flip) {
  const s = flip ? -1 : 1;
  const px = (dx, dy, c) => r.set(x + dx * s, y + dy, c);
  for (let i = 0; i < 6; i++) { px(i, -4, '#d89a5c'); px(i, -3, '#c07c42'); }
  px(2, -3, '#fff6e6'); px(3, -3, '#fff6e6');
  px(6, -3, '#c07c42'); px(7, -2, '#9a5c34'); px(6, -4, '#9a5c34');
  for (const i of [0, 1, 4, 5]) px(i, -2, i % 2 ? '#7a4a30' : '#9a5c34');
  px(0, -1, '#7a4a30'); px(5, -1, '#7a4a30');
  px(6, -2, YELLOW); // the bell
}

const WALL = [[182, 96], [172, 101], [166, 110], [158, 114], [155, 126], [149, 131], [147, 143], [150, 154], [143, 163], [142, 176], [146, 188], [140, 197], [141, 212], [135, 224], [131, 240], [182, 246]];
const LEDGES = [[142, 168, 165], [141, 182, 198], [158, 182, 130], [150, 166, 222]]; // x0, x1, y

/** Limestone wall: vertical facets, cracks, lit ledges with a dark overhang below. */
function cliff(r, snow, grassCol) {
  const wall = polygon(WALL);
  const facet = noise('bg.mountain:facet', 7, 30);
  const strata = noise('bg.mountain:strata', 16, 4);
  r.fill(wall, (x, y) => {
    const v = facet(x + y * 0.12, y) * 0.75 + strata(x, y) * 0.3;
    if (!wall(x - 1, y)) return STONE[3];
    if (!wall(x - 2, y) || !wall(x, y - 1)) return STONE[0];
    return v < 0.3 ? STONE[0] : v < 0.66 ? STONE[1] : STONE[2];
  });
  // rust and dark seepage streaks, cracks
  const R = createRng('bg.mountain:cracks');
  for (let i = 0; i < 15; i++) {
    let x = R.int(146, 178);
    let y = R.int(112, 226);
    const len = R.int(8, 24);
    const c = R.chance(0.3) ? '#b8967c' : STONE[3];
    for (let j = 0; j < len; j++) {
      if (wall(x, y) && wall(x - 2, y)) r.set(x, y, c);
      y += 1;
      if (R.chance(0.28)) x += R.chance(0.6) ? -1 : 1;
    }
  }
  const tops = createMask();
  for (const [x0, x1, y] of LEDGES) {
    for (let x = x0; x < x1; x++) {
      const e = x < x0 + 2 || x > x1 - 3 ? 1 : 0;
      const yy = y + Math.round(0.8 * Math.sin(x * 0.4));
      r.set(x, yy - 1 + e, STONE[0]);
      r.set(x, yy + e, '#ece6dc');
      r.set(x, yy + 1, STONE[0]);
      r.set(x, yy + 2, STONE[1]);
      const drop = 2 + Math.round(3 * hash2(x >> 1, y, 12));
      for (let j = 0; j < drop; j++) r.set(x, yy + 3 + j, j < 2 ? STONE[3] : STONE[2]);
      for (let j = -1; j < 3; j++) tops.set(x, yy + j);
      if (hash2(x, y, 77) < 0.2) {
        r.set(x, yy - 2, grassCol(0, x, yy));
        r.set(x + 1, yy - 1, grassCol(1, x, yy));
      }
    }
  }
  snowCap(r, { shape: tops, snow, seed: 'mountain:ledges', box: [140, 120, 180, 230], minCols: 1 });
  snowCap(r, { shape: wall, snow, seed: 'mountain:wall', box: wall.box, blocked: (x, y) => y > 236 });
  return wall;
}

function scree(r, R, snowy) {
  const zone = polygon([[131, 236], [144, 230], [182, 226], [182, 262], [160, 264], [138, 260], [122, 256], [124, 246]]);
  const stones = [];
  for (let i = 0; i < 230; i++) stones.push([R.int(118, 180), R.int(230, 264), R.next(), R.next()]);
  stones.sort((a, b) => a[1] - b[1]);
  for (const [x, y, u, v] of stones) {
    if (!zone(x, y)) continue;
    if (snowy && snowy(x, y) && u < 0.72) continue;
    const c = v < 0.3 ? STONE[0] : STONE[1];
    const w = u < 0.25 ? 4 : u < 0.6 ? 3 : 2;
    r.hline(x, x + w - 1, y, c);
    r.hline(x, x + w - 1, y + 1, STONE[2]);
    if (w > 2) r.hline(x + 1, x + w - 2, y - 1, STONE[0]);
    r.hline(x, x + w - 1, y + 2, STONE[3]);
  }
}

const TRUNK = [[0, 34], [9, 26], [15, 26], [17, 60], [20, 110], [22, 150], [24, 178], [25, 214], [28, 246], [38, 268], [46, 276], [30, 278], [22, 284], [8, 280], [0, 284]];
const NEEDLES = [[8, 18, 17, 11], [32, 26, 14, 9], [6, 44, 15, 11], [30, 50, 18, 9], [50, 46, 9, 6], [8, 72, 15, 10], [34, 80, 17, 9], [54, 78, 8, 5], [6, 100, 13, 9]];

/** Bunches of needles over a crown: short fans of 3 strokes, light above. */
function needleFans(r, R, shape, n, snowOk) {
  const [x0, y0, x1, y1] = shape.box;
  for (let i = 0; i < n; i++) {
    const x = R.int(x0, x1);
    const y = R.int(y0, y1);
    const c = R.next();
    if (!shape(x, y) || !shape(x, y + 2) || snowOk(x, y)) continue;
    const col = c < 0.45 ? PINE[0] : c < 0.75 ? PINE[1] : PINE[3];
    r.plot([[x, y], [x, y - 1], [x - 1, y - 1], [x - 2, y - 2], [x + 1, y - 1], [x + 2, y - 2]].filter(([a, b]) => shape(a, b)), col);
  }
}

function stonePine(r, snow) {
  const R = createRng('bg.mountain:pine');
  const trunk = polygon(TRUNK);
  // boughs behind the needles
  for (const [x0, y0, x1, y1] of [[14, 40, 32, 30], [16, 62, 50, 48], [18, 92, 54, 80], [16, 84, 4, 74]]) {
    for (let k = 0; k < 3; k++) r.line(x0, y0 + k, x1, y1 + (k > 1 ? 1 : k), k === 0 ? '#8a7468' : k === 1 ? '#6a5450' : '#483838');
  }
  barkTrunk(r, trunk, [0, 24, 50, 286], 0, R);
  // rounded volume (light left, shade right), long fissures
  for (let y = 26; y < 284; y++) {
    let b = 0;
    for (let x = 50; x > 0; x--) if (trunk(x, y)) { b = x; break; }
    for (let x = 1; x < b - 1; x++) {
      if (!r.is(x, y, P.T)) continue;
      const f = x / b + (hash2(x >> 1, y >> 3, 71) - 0.5) * 0.3;
      if (f > 0.8) r.set(x, y, '#7f4f34');
      else if (f < 0.24) r.set(x, y, '#b87a4c');
      else if (hash2(x, y >> 4, 72) < 0.13) r.set(x, y, '#7f4f34');
    }
  }
  // silver-grey bark plates
  for (let i = 0; i < 40; i++) {
    const x = R.int(2, 24);
    const y = R.int(96, 268);
    if (trunk(x - 2, y) && trunk(x + 3, y)) r.plot([[x, y, '#b48c70'], [x + 1, y, '#c4a084'], [x, y + 1, '#8a644c']]);
  }
  snowCap(r, { shape: trunk, snow, seed: 'mountain:trunk', box: [0, 90, 50, 284] });
  // upper bough where a visitor lands (its top row is y = 130 around x = 36)
  const bough = polygon([[18, 136], [28, 131], [40, 130], [52, 126], [58, 123], [59, 125], [52, 130], [40, 134.4], [28, 137], [18, 143]]);
  // low branch: carried on by perch.branch (perch point (84,178) → left end x = 52, rows 177-184)
  const branch = polygon([[20, 177], [32, 177.6], [44, 176.4], [56.6, 175.8], [56.6, 186.2], [44, 186.8], [32, 189.4], [20, 194]]);
  for (const b of [bough, branch]) {
    r.fill(b, (x, y) => {
      if (trunk(x, y) && trunk(x + 2, y)) return undefined;
      if ((!b(x, y - 1) && !trunk(x, y - 1)) || (!b(x, y + 1) && !trunk(x, y + 1))) return P.K;
      if (!b(x, y - 2)) return P.t;
      if (!b(x, y + 2) || !b(x, y + 3)) return P.d;
      return P.T;
    });
    snowCap(r, { shape: b, snow, seed: 'mountain:bough', blocked: (x, y) => trunk(x, y) });
  }
  r.plot([[36, 184], [37, 184], [46, 182], [47, 182], [30, 187]], P.d);
  // needles
  const tips = [[56, 120, 8, 4.5], [48, 121, 5, 3]];
  const shoots = [[34, 171, 7, 4], [28, 167, 6, 4]];
  const low = [[44, 191, 6, 3.2], [36, 194, 6, 3.4]];
  for (const blobs of [NEEDLES, tips, shoots, low]) {
    const c = crown(r, blobs, PINE, PINE[3], R, { leaves: false });
    const n = Math.round(((c.box[2] - c.box[0]) * (c.box[3] - c.box[1])) / 15);
    needleFans(r, R, c, n, () => false);
    snowCap(r, { shape: or(...blobs.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry))), snow, seed: 'mountain:needles', box: c.box, blocked: (x, y) => y < 8 });
    if (snow > 0.4) {
      // cushions of snow on the upper side of each bunch
      for (const [x, y, rx, ry] of blobs) {
        const pad = ellipse(x - rx * 0.1, y - ry * 0.62, rx * 0.72, ry * 0.34 * Math.min(1, snow * 1.2));
        r.fill((a, b) => pad(a, b) && c(a, b) && b > 8, (a, b) => (!pad(a, b + 1) ? SNOW.shade : !pad(a, b - 1) ? SNOW.light : SNOW.base), pad.box);
      }
    }
  }
  // cones: violet-brown, upright
  for (const [x, y] of [[40, 40], [24, 58], [46, 71], [14, 34], [22, 88]]) r.plot([[x, y, '#9a78a0'], [x + 1, y, '#6a4a70'], [x, y + 1, '#7c5a80'], [x + 1, y + 1, '#4e3454'], [x, y + 2, '#6a4a70'], [x, y - 1, '#b898b8']]);
  return trunk;
}

function alpenrose(r, x, y, rx, ry, bloom, snow, seed) {
  const R = createRng(`bg.mountain:rose${seed}`);
  const c = crown(r, [[x, y, rx, ry], [x + rx * 0.7, y + 1, rx * 0.6, ry * 0.75]], ALPENROSE_LEAF, ALPENROSE_LEAF[2], R);
  for (let i = 0; i < 16; i++) {
    const a = Math.round(R.range(c.box[0] + 1, c.box[2] - 2));
    const b = Math.round(R.range(c.box[1] + 1, c.box[3] - 3));
    if (R.next() < bloom && c(a, b)) r.plot([[a, b, ROSE[0]], [a + 1, b, ROSE[1]], [a, b + 1, ROSE[1]], [a + 1, b + 1, ROSE[2]]]);
  }
  snowCap(r, { shape: c, snow, seed: `rose${seed}` });
  if (snow > 0.6) {
    const pad = ellipse(x + rx * 0.2, y - ry * 0.4, rx * 1.05, ry * 0.6);
    r.fill((a, b) => pad(a, b) && c(a, b), (a, b) => (!pad(a, b + 1) ? SNOW.shade : SNOW.base), pad.box);
  }
}

function gentian(r, x, y) {
  r.plot([[x, y - 2, GENTIAN[0]], [x - 1, y - 1, GENTIAN[1]], [x + 1, y - 1, GENTIAN[1]], [x, y - 1, '#fff6e6'], [x - 1, y - 2, GENTIAN[1]], [x + 1, y - 2, GENTIAN[2]], [x, y, GENTIAN[2]], [x, y + 1, '#3a7d44'], [x - 1, y + 1, '#5e9a48']]);
}

export function paintMountain(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const snow = localSnow(p, 'alpine');
  const R = createRng('bg.mountain');
  sky(r, 130, R, [[134, 28, 12], [64, 42, 9], [170, 46, 7]], S);
  summits(r, S, snow);

  // --- foothills with larches and spruces ---
  const far = rampFn(S.ramps.far);
  const footTop = (x) => 124 + 4 * Math.sin(x * 0.045 + 2) + 2 * Math.sin(x * 0.12);
  hill(r, footTop, far, 160, 0, 180, [1, 2]);
  const meadow = rampFn(S.ramps.meadow);
  const grass = rampFn(S.ramps.grass);
  const midTop = (x) => 147 + 5 * Math.sin(x * 0.032 + 0.8) + 1.5 * Math.sin(x * 0.11);
  snowGround(r, { mask: (x, y) => y >= Math.round(footTop(x)) && y < 160, snow, seed: 'bg.mountain:foot', box: [0, 114, 180, 160], thresholdMul: () => 1.25 });
  const larch = rampFn(stageRamp(S.stages.leaf, LARCH), keepTest('bg.mountain:turn', S.ramps.leaf.t, 5));
  const Rt = createRng('bg.mountain:trees');
  const trees = [];
  for (let i = 0; i < 74; i++) trees.push([Rt.int(26, 158), 0, Rt.range(0, 1), Rt.chance(0.6), Rt.int(7, 12)]);
  for (const t of trees) t[1] = Math.round(footTop(t[0]) + 3 + t[2] * (midTop(t[0]) - footTop(t[0]) - 1));
  trees.sort((a, b) => a[1] - b[1]);
  trees.forEach(([x, y, d, isLarch, h], i) => conifer(r, x, y, Math.round(h * (0.7 + 0.45 * d)), { larch: isLarch, col: larch, keep: keepTest(`bg.mountain:l${i % 7}`, p.foliage, 3), snow, seed: i }));

  // --- alpine pasture ---
  hill(r, midTop, meadow, 232, 0, 180, [0, 1]);
  const roll = noise('bg.mountain:roll', 46, 14);
  for (let y = 152; y < 232; y++) {
    for (let x = 0; x < 180; x++) {
      const v = roll(x + y * 0.8, y) + (bayer(x, y) - 0.5) * 0.12;
      if (v < 0.2) r.set(x, y, meadow(0, x, y));
      else if (v > 0.74) r.set(x, y, meadow(2, x, y));
    }
  }
  const midTufts = grassField(r, 232, 233, S.ramps.meadow, R, 0, { draw: false });
  for (let i = 0; i < 60; i++) {
    const y = R.int(156, 230);
    midTufts.push({ x: R.int(1, 178), y, light: y < 190 ? 0 : 1, u: R.next() });
  }
  const groundTufts = grassField(r, 232, 320, S.ramps.grass, R, 0.024, { draw: false });
  for (let x = 0; x < 180; x++) for (let j = 0; j < 4; j++) if (bayer(x, 232 + j) < 0.7 - j * 0.2) r.set(x, 232 + j, meadow(2, x, 232 + j));
  // footpath winding down from the chalet
  const pathX = (y) => 122 - 10 * Math.sin((y - 160) * 0.045) - (y - 160) * 0.12;
  const onPath = (x, y) => y >= 160 && y < 250 && Math.abs(x - pathX(y)) < 0.8 + (y - 160) * 0.032;
  for (let y = 160; y < 250; y++) for (let x = 60; x < 140; x++) if (onPath(x, y)) r.set(x, y, x < pathX(y) ? '#e4d0a4' : hash2(x, y, 9) < 0.25 ? '#b89a74' : '#d2b88c');

  // --- ground flora under the snow ---
  const Rf = createRng('bg.mountain:flora');
  const daisyP = Math.max(p.springFlowers * 0.8, p.summerFlowers);
  for (let i = 0; i < 46; i++) {
    const x = Rf.int(30, 150);
    const y = Rf.int(158, 228);
    const c = Rf.pick([P.W, YELLOW, GENTIAN[0], ROSE[0]]);
    if (Rf.next() < daisyP && !onPath(x, y)) r.set(x, y, c);
  }

  // --- snow ---
  const land = (x, y) => y >= Math.round(midTop(x)) && y < bottomLimit(snow);
  const snowy = snowGround(r, { mask: land, snow, seed: 'bg.mountain', box: [0, 138, 180, 320], shadow: ellipse(24, 281, 26, 4), thresholdMul: (x, y) => (y < 200 ? 1.2 : onPath(x, y) ? 0.8 : 1) });
  frostSpeckle(r, { mask: (x, y) => land(x, y) && y > 170, frost: p.frost, box: [0, 170, 180, 320], skip: snowy });
  if (!(snow > 0.3)) r.fill(ellipse(26, 281, 26, 4.5), (x, y) => (bayer(x, y) < 0.55 ? grass(2, x, y) : undefined));
  drawTufts(r, midTufts, meadow, { snow, frost: p.frost, snowy });

  // --- chalet, herd ---
  for (let x = 113; x < 137; x++) r.set(x, 161, snow > 0.4 ? SNOW.shade : meadow(2, x, 161));
  chalet(r, 114, 160, snow, p.cold);
  if (p.summerFlowers > 0.3) {
    cow(r, 122, 176, false);
    cow(r, 112, 171, true);
    cow(r, 137, 170, true);
  }

  // --- wall, scree, boulders ---
  cliff(r, snow, grass);
  scree(r, createRng('bg.mountain:scree'), snowy);
  r.fill(ellipse(152, 261, 17, 3), (x, y) => (snow > 0.5 ? SNOW.shade : grass(2, x, y)));
  const rock = boulder(r, [[137, 261], [139, 252], [144, 247], [158, 247], [164, 252], [167, 261]], STONE, 'mountain:rock');
  r.plot([[147, 253, STONE[3]], [148, 254, STONE[3]], [148, 255, STONE[3]], [156, 256, STONE[3]], [157, 257, STONE[3]]]);
  r.plot([[142, 257, '#c8b058'], [143, 257, '#e0cc78'], [143, 258, '#c8b058'], [160, 254, '#c8b058'], [161, 255, '#e0cc78']]); // lichen
  snowCap(r, { shape: rock, snow, seed: 'mountain:rock' });
  snowFoot(r, 136, 167, 262, snow);
  const small = boulder(r, [[112, 254], [114, 249], [119, 247], [124, 250], [126, 254]], STONE, 'mountain:small');
  snowCap(r, { shape: small, snow, seed: 'mountain:small' });

  // --- stone pine ---
  const trunk = stonePine(r, snow);

  // --- shrubs and flowers, at snowmelt then in summer ---
  alpenrose(r, 60, 241, 9, 5, p.summerFlowers, snow, 1);
  alpenrose(r, 98, 236, 7, 4, p.summerFlowers, snow, 2);
  alpenrose(r, 172, 268, 9, 5, p.summerFlowers, snow, 3);
  drawTufts(r, groundTufts.filter((t) => !trunk(t.x, t.y) && !rock(t.x, t.y) && !(t.y < 266 && t.x > 118)), grass, { snow, frost: p.frost, snowy });
  const Rc = createRng('bg.mountain:crocus');
  const melt = Math.min(1, p.springFlowers * 1.6) * (1 - p.summerFlowers);
  for (let i = 0; i < 34; i++) {
    const x = Rc.int(36, 174);
    const y = Rc.int(238, 314);
    const u = Rc.next();
    const white = Rc.chance(0.45);
    if (u >= Math.max(melt, p.bulbs * 0.35) || (snowy && snowy(x, y)) || (x > 116 && y < 268)) continue;
    const [a, b] = white ? ['#ffffff', '#dcd4f0'] : CROCUS_VIOLET;
    r.plot([[x, y - 3, a], [x - 1, y - 2, a], [x, y - 2, b], [x + 1, y - 2, a], [x, y - 1, b], [x, y, '#6cb04a'], [x - 1, y, '#6cb04a']]);
  }
  const Rg = createRng('bg.mountain:gentian');
  for (let i = 0; i < 26; i++) {
    const x = Rg.int(34, 174);
    const y = Rg.int(240, 314);
    const u = Rg.next();
    if (u >= p.summerFlowers || (x > 116 && y < 268)) continue;
    if (i % 3) gentian(r, x, y);
    else flower(r, x, y, ['#ffffff', P.W, P.w], P.Y);
  }
  snowBottomRow(r, snow);
}

/** Foreground: short alpine turf, a lichen-covered stone on the left, alpenrose on the right. */
export function paintMountainForeground(r, { season = null } = {}) {
  const S = seasonOrReference(season);
  const p = S.p;
  const snow = localSnow(p, 'alpine');
  const R = createRng('fg.mountain');
  const grass = rampFn(S.ramps.grass);
  alpenrose(r, 166, 52, 14, 9, p.summerFlowers, snow, 9);
  const rock = boulder(r, [[-2, 64], [-2, 45], [5, 41], [15, 43], [22, 51], [26, 64]], STONE, 'fg.mountain:rock');
  r.plot([[6, 47, '#c8b058'], [7, 47, '#e0cc78'], [7, 48, '#c8b058'], [14, 52, '#c8b058'], [15, 52, '#e0cc78']]);
  snowCap(r, { shape: rock, snow, seed: 'fg.mountain:rock' });
  fgGrass(r, R, grass, 15, { snow, frost: p.frost });
  const Rg = createRng('fg.mountain:gentian');
  for (let i = 0; i < 9; i++) {
    const x = Rg.int(28, 150);
    const y = Rg.int(48, 55);
    if (Rg.next() >= p.summerFlowers) continue;
    r.vline(x, y + 1, 62, grass(2, x, y));
    gentian(r, x, y);
  }
  snowBottomRow(r, snow);
}
