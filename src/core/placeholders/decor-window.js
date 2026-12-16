/**
 * Placeholder of the v1.1 decor `bg.window` « Le Rebord de fenêtre » (180x320)
 * and of its optional foreground `fg.window` (180x64, drawn at y = 256).
 *
 * Cosy interior with a warm light: the wooden window sill is the ground
 * (y 262), long gingham curtains tied back, a linen café curtain hanging from a
 * brass rod (the perch hook, y 196), a little shelf on the left holding the nest
 * basket and a steaming cup, a hanging plant. Behind the glass (upper part):
 * sky, a garden fence, a branch on each side; the feeder stands on the right
 * branch. Season particles are meant to stay behind the glass (y < 200).
 *
 * Scene points (GDD §4.6 / §10.2) — every point lands on something drawn here:
 *   perch (100,196) perch stand on the sill · ground y 262, x 20..160 (sill) · nest (36,150) shelf
 *   bath (140,266) · pumpkin (70,266) · planter (34,262) · feeder (150,112) right branch
 *   visitors (150,112) right branch, (40,96) left branch, (120,170) / (76,170) fence rail.
 */
import { Raster, ellipse, polygon, and, or, rectTest, ellipseTone, bayer } from '../raster.js';
import { createRng } from '../prng.js';
import { P, vgrad, vgradTones, cloud, crown, crownKeep, tint, perchPost, rampFn, drawTufts, leafOf, blossomBunch } from './decors.js';
import {
  SNOW, BARE, LAUREL, HAWTHORN_BERRY, seasonOrReference, skyColors, maskOf, snowGround, snowCap, frostSpeckle,
  growBranches, stampBranches, drawBranches, windowFrost,
} from './season-kit.js';

export const WINDOW_LAYOUT = Object.freeze({
  frame: Object.freeze({ x0: 16, y0: 18, x1: 167, y1: 251 }), // painted window frame (inclusive)
  glass: Object.freeze({ x0: 21, y0: 23, x1: 162, y1: 195 }), // visible glass, above the café rod
  mullionX: 90, // vertical bar, 4 px
  transomY: 128, // horizontal bar, 4 px
  rodY: 196, // café-curtain rod (2 px) = perch hook line
  shelf: Object.freeze({ x0: 14, x1: 63, y: 151 }),
  sillTop: 252,
  sillEdge: 269,
  sillFace: 270,
  sillLine: 276,
  tieY: 150,
  hemY: 298,
});

const Lw = WINDOW_LAYOUT;

const WALL = ['#fbead4', '#f4dcc0', '#ead0b2'];
const FRAME = { hi: '#ffffff', base: '#f3ece2', shade: '#d8cab4', line: '#a48e76' };
const SILL = ['#f6d4a0', '#e2b47a', '#b88452', '#7e5634'];
const BRASS = ['#fff2b4', '#e6b64a', '#a2742a'];
const LINEN = ['#fffbf4', '#f5ebdd', '#e4d4be'];
const STITCH = '#e06c66';
// v1.2: the garden behind the glass takes the ramps of the day (sky, grass, far, leaf; GDD §4.9).
const FOLIAGE = ['#9ad064', '#5ea24c', '#3a7a44']; // the hanging plant (indoor: always green)
const FENCE = ['#ece0cc', '#c8b49a', '#8e7a62'];
const BARK = ['#b8906c', '#8a6644', '#5a3e2a'];
const PANEL = ['#dcb890', '#cba47a', '#b08a64'];
const CUP = ['#ff9a8a', '#e85a56', '#a83a3a'];
const TERRA = ['#f0a070', '#c86a3c', '#8a4424'];
const CURTAIN_LINE = '#9a4c46';
const GINGHAM = [
  ['#fff6ea', '#f6b8ae', '#ea7a70'],
  ['#f6e8d8', '#eca69e', '#da6860'],
  ['#e8d4c2', '#d68a82', '#bc524c'],
];

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

/** Inner edge of the LEFT curtain at row y (pixels with x < edge belong to it). */
export function curtainEdge(y) {
  if (y < Lw.tieY) {
    const t = Math.max(0, (y - 10) / (Lw.tieY - 10));
    return 13 + 14 * (1 - t) ** 1.4; // 27 under the rod, 13 at the tie-back
  }
  const t = Math.min(1, (y - Lw.tieY) / (Lw.hemY - Lw.tieY));
  return 13 + 8.5 * Math.sin((t * Math.PI) / 2) ** 0.8; // flares towards the hem
}

/** 'left' | 'right' | null: which curtain covers (x, y). */
export function curtainAt(x, y) {
  if (y < 10 || y > Lw.hemY) return null;
  const e = curtainEdge(y);
  if (x + 0.5 < e) return 'left';
  if (179 - x + 0.5 < e) return 'right';
  return null;
}

function isOpening(x, y) {
  const g = Lw.glass;
  if (x < g.x0 || x > g.x1 || y < g.y0 || y > 245) return false;
  if (x >= Lw.mullionX && x <= Lw.mullionX + 3) return false;
  if (y >= Lw.transomY && y <= Lw.transomY + 3) return false;
  return true;
}

function isFrame(x, y) {
  const f = Lw.frame;
  return x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1 && !isOpening(x, y);
}

function inGlass(x, y) {
  return isOpening(x, y) && y <= Lw.glass.y1;
}

function gingham(x, y, tone) {
  const vx = ((x % 6) + 6) % 6 < 3;
  const hy = ((y % 6) + 6) % 6 < 3;
  const g = GINGHAM[tone];
  return vx && hy ? g[2] : vx || hy ? g[1] : g[0];
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

function paintWall(r) {
  vgrad(r, 0, 320, [WALL[0], WALL[1], WALL[1], WALL[2]]);
  // tiny wallpaper flowers on a diagonal grid
  for (let y = 3; y < 320; y += 8) {
    for (let x = ((y >> 3) % 2) * 6 + 2; x < 180; x += 12) {
      r.plot([[x, y, '#f2c8b4'], [x - 1, y + 1, '#f2c8b4'], [x + 1, y + 1, '#f2c8b4'], [x, y + 2, '#f2c8b4'], [x, y + 1, '#f6dca0']]);
    }
  }
}

// Left tree crown and the small crowns of the two branches (behind the glass).
const LEFT_CROWN = [[24, 30, 20, 15], [50, 25, 16, 11], [32, 58, 14, 11], [62, 44, 10, 8], [14, 78, 10, 10]];
const LEFT_TIP = [[64, 85, 5, 4], [58, 81, 4, 3.5], [69, 89, 3, 2.5]];
const RIGHT_TIPS = [[125, 99, 4, 3], [168, 102, 7, 5.5], [137, 119, 4, 2.8], [160, 120, 4, 3]];
// Master branches of the left tree (from the trunk towards the tufts of its crown).
const LEFT_LIMBS = [
  { pts: [[28, 70], [38, 56], [46, 40], [52, 26]], w0: 4, w1: 2 },
  { pts: [[29, 84], [42, 70], [54, 56], [62, 46]], w0: 3, w1: 2 },
  { pts: [[28, 46], [34, 34], [36, 20]], w0: 3, w1: 1 },
  { pts: [[28, 30], [40, 20], [54, 14]], w0: 3, w1: 1 },
  { pts: [[30, 60], [36, 62], [42, 60]], w0: 2, w1: 1 },
];
// Points the pane frost keeps clear of (feeder, the 4 visitor points: feet, the body is above).
const FROST_AVOID = [{ x: 150, y: 112 }, { x: 138, y: 100 }, { x: 40, y: 96 }, { x: 120, y: 170 }, { x: 76, y: 170 }];
const PANES = [
  { x0: 21, y0: 23, x1: 89, y1: 127 }, { x0: 94, y0: 23, x1: 162, y1: 127 },
  { x0: 21, y0: 132, x1: 89, y1: 195 }, { x0: 94, y0: 132, x1: 162, y1: 195 },
];

function paintOutside(O, R, S) {
  const p = S.p;
  vgrad(O, 0, 146, skyColors(S.ramps.sky).slice(1)); // the 4 lightest tones: a low sky seen through the window
  cloud(O, 56, 42, 9, R);
  cloud(O, 134, 34, 7, R);
  cloud(O, 112, 98, 5, R);
  // far trees on the horizon (distances of the day), then the lawn
  const far = [];
  for (let x = 54; x < 178; x += 11) far.push([x + R.int(-2, 2), 133 + R.int(-3, 3), R.range(7, 10), R.range(6, 8)]);
  const farCrown = crown(O, far, S.ramps.far, null, R, { leaves: false });
  snowCap(O, { shape: farCrown, snow: p.snow, seed: 'bg.window:far', box: farCrown.box });
  const grassCol = rampFn(S.ramps.grass);
  vgradTones(O, 141, 200, grassCol, [0, 1, 1, 2]);
  const tufts = [];
  for (let i = 0; i < 70; i++) tufts.push({ x: R.int(22, 162), y: R.int(176, 196), light: 0, u: R.next() });
  const lawn = (x, y) => y >= 141 && y < 200 && !farCrown(x, y);
  const snowy = snowGround(O, { mask: lawn, snow: p.snow, seed: 'bg.window', box: [0, 128, 180, 200] });
  frostSpeckle(O, { mask: lawn, frost: p.frost, box: [0, 141, 180, 200], skip: snowy });
  drawTufts(O, tufts, grassCol, { snow: p.snow, frost: p.frost, snowy });
  // hedge behind the fence: 60 % deciduous hawthorn (foliage, blossom, red berries), 40 % evergreen laurel
  const hedge = [];
  for (let x = 16; x < 176; x += 10) hedge.push([x + R.int(-2, 2), 157 + R.int(-2, 2), R.range(7, 9), R.range(5, 7)]);
  const isLaurel = (i) => i % 5 === 1 || i % 5 === 3;
  const thorn = hedge.filter((_, i) => !isLaurel(i));
  const laurel = hedge.filter((_, i) => isLaurel(i));
  const Rt = createRng('bg.window:hawthorn');
  const thornTwigs = [];
  thorn.forEach(([bx, by, rx, ry]) => {
    growBranches(Rt, bx, by + ry - 1, -Math.PI / 2, ry + 3, 1, 2, { spread: 0.85, up: 0.1, out: thornTwigs });
  });
  const thornShape = or(...thorn.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry)));
  const tsk = stampBranches(thornTwigs, { clip: thornShape });
  drawBranches(O, tsk, { light: BARE.twig, mid: BARE.twig, dark: BARE.twig, twig: BARE.twig });
  const leaf = leafOf(S, 'bg.window');
  const thornCrown = crown(O, thorn, leaf.ramp, leaf.outline, R, { keep: crownKeep('bg.window:hedge', p.foliage, thorn, 3), turn: leaf.turn });
  const laurelCrown = crown(O, laurel, LAUREL, LAUREL[2], R);
  const Rf = createRng('bg.window:blossom');
  for (let i = 0; i < 14; i++) {
    const [bx, by, rx, ry] = thorn[i % thorn.length];
    const x = Math.round(bx + Rf.range(-rx * 0.7, rx * 0.7));
    const y = Math.round(by + Rf.range(-ry * 0.7, ry * 0.4));
    const n = Rf.int(3, 5);
    if (Rf.next() < p.blossom) blossomBunch(O, x, y, n);
  }
  const Rb = createRng('bg.window:berries');
  for (let i = 0; i < 10; i++) {
    const [bx, by, rx, ry] = thorn[(i * 3) % thorn.length];
    const x = Math.round(bx + Rb.range(-rx * 0.6, rx * 0.6));
    const y = Math.round(by + Rb.range(-ry * 0.5, ry * 0.5));
    if (Rb.next() < p.berries) O.plot([[x, y, HAWTHORN_BERRY[0]], [x + 1, y, HAWTHORN_BERRY[1]], [x, y + 1, HAWTHORN_BERRY[1]]]);
  }
  snowCap(O, { shape: thornCrown.eff, snow: p.snow, seed: 'bg.window:thorn', box: thornCrown.box });
  snowCap(O, { shape: (x, y) => tsk.twig(x, y) || tsk.thick(x, y), snow: p.snow, seed: 'bg.window:thorntwigs', box: thornCrown.box, mode: 'above', blocked: thornCrown.eff, minCols: 1 });
  snowCap(O, { shape: laurelCrown, snow: p.snow, seed: 'bg.window:laurel', box: laurelCrown.box });
  // garden fence: rails (top rail = the visitors' perch, y 170) and pointed posts
  const railAt = (y) => {
    for (let x = 0; x < 180; x++) {
      O.set(x, y, FENCE[0]);
      O.set(x, y + 1, FENCE[1]);
      O.set(x, y + 2, FENCE[2]);
    }
  };
  railAt(170);
  railAt(184);
  const postXs = [27, 55, 99, 143];
  for (const px of postXs) {
    for (let y = 165; y < 200; y++) {
      for (let i = 0; i < 4; i++) O.set(px + i, y, i === 0 ? FENCE[0] : i === 3 ? FENCE[2] : FENCE[1]);
    }
    O.plot([[px + 1, 163, FENCE[0]], [px + 2, 163, FENCE[1]], [px, 164, FENCE[0]], [px + 1, 164, FENCE[0]], [px + 2, 164, FENCE[1]], [px + 3, 164, FENCE[2]]]);
    O.plot([[px + 1, 162, P.k], [px + 2, 162, P.k]]);
    O.vline(px - 1, 164, 199, '#a8947a');
  }
  const onPost = (x, y) => postXs.some((px) => x >= px - 1 && x <= px + 3 && y >= 162);
  const rails = (x, y) => (y >= 170 && y <= 172) || (y >= 184 && y <= 186);
  snowCap(O, { shape: rails, snow: p.snow, seed: 'bg.window:rails', box: [0, 166, 180, 188], mode: 'above', blocked: onPost, minCols: 1 });
  if (p.snow >= 0.15) for (const px of postXs) O.plot([[px + 1, 162, SNOW.light], [px + 2, 162, SNOW.light], [px + 1, 161, p.snow >= 0.6 ? SNOW.light : undefined]].filter((q) => q[2]));
  // left tree: trunk, the branch of the visitor (40,96), skeleton under the crown in the top-left corner
  const trunk = polygon([[8, 0], [30, 0], [29, 60], [31, 110], [34, 150], [37, 200], [8, 200]]);
  const crownShape = or(...LEFT_CROWN.map(([x, y, rx, ry]) => ellipse(x, y, rx, ry)));
  const inCrown = maskOf(crownShape, [0, 0, 90, 96]);
  const Rs = createRng('bg.window:tree');
  const segs = LEFT_LIMBS.map((l) => ({ ...l }));
  for (const l of LEFT_LIMBS) {
    const [ex, ey] = l.pts[l.pts.length - 1];
    const [px, py] = l.pts[l.pts.length - 2];
    growBranches(Rs, ex, ey, Math.atan2(ey - py, ex - px), 10, Math.max(1, l.w1), 2, { spread: 0.6, within: (x, y) => inCrown(x, y) && y > 1, out: segs });
  }
  const sk = stampBranches(segs, { clip: (x, y) => y > 1 && (inCrown(x, y) || trunk(x, y)) });
  drawBranches(O, sk, { light: BARK[0], mid: BARK[1], dark: BARK[2], twig: BARE.twig }, [0, 0, 90, 100]);
  O.fill(trunk, (x, y) => (!trunk(x + 1, y) || !trunk(x + 2, y) ? BARK[2] : !trunk(x - 2, y) ? BARK[0] : BARK[1]), [0, 0, 40, 200]);
  for (let i = 0; i < 18; i++) {
    let x = R.int(22, 32);
    let y = R.int(20, 190);
    for (let j = 0; j < R.int(4, 9); j++) {
      if (trunk(x, y) && trunk(x + 2, y)) O.set(x, y, BARK[2]);
      y++;
      if (R.chance(0.3)) x += R.chance(0.5) ? 1 : -1;
    }
  }
  const branch = polygon([[26, 94], [40, 94.6], [52, 93.4], [64, 89.5], [67, 90.5], [55, 97], [42, 99.6], [26, 100.5]]);
  O.fill(branch, (x, y) => (!branch(x, y - 1) ? BARK[0] : !branch(x, y + 1) ? BARK[2] : BARK[1]), [24, 86, 70, 104]);
  O.line(52, 93, 58, 85, BARK[1]);
  O.line(53, 93, 59, 85, BARK[2]);
  const keepOf = (blobs) => crownKeep('bg.window:foliage', p.foliage, blobs, 6);
  const leftCrown = crown(O, LEFT_CROWN, leaf.ramp, leaf.outline, R, { keep: keepOf(LEFT_CROWN), turn: leaf.turn });
  const leftTip = crown(O, LEFT_TIP, leaf.ramp, leaf.outline, R, { keep: keepOf(LEFT_TIP), turn: leaf.turn });
  // right branch carrying the feeder (top row 110-112 at x = 150)
  const rb = polygon([[172, 106], [158, 109.4], [146, 110], [134, 109.4], [123, 106.5], [123, 108.5], [134, 112.5], [148, 114.6], [160, 115.6], [172, 117]]);
  O.fill(rb, (x, y) => (!rb(x, y - 1) ? BARK[0] : !rb(x, y + 1) ? BARK[2] : BARK[1]), [120, 102, 176, 120]);
  O.line(130, 109, 125, 101, BARK[1]);
  // side shoot rising from the branch: the visitor point (138,100) stands on it (v1.2: it floated in the sky)
  const shoot = polygon([[127, 107], [133, 102.4], [140, 99.4], [147, 98.6], [147, 100.6], [140, 101.8], [134, 104.6], [129, 108.6]]);
  O.fill(shoot, (x, y) => (!shoot(x, y - 1) ? BARK[0] : !shoot(x, y + 1) ? BARK[2] : BARK[1]), [124, 96, 150, 110]);
  O.line(166, 108, 170, 99, BARE.twig);
  O.line(168, 104, 164, 98, BARE.twig);
  O.line(158, 114, 161, 119, BARE.twig);
  O.line(139, 112, 137, 118, BARE.twig);
  const rightTips = crown(O, RIGHT_TIPS, leaf.ramp, leaf.outline, R, { keep: keepOf(RIGHT_TIPS), turn: leaf.turn });
  // snow on the branches, the trunk's shoulders and what remains of the crowns
  const skel = (x, y) => sk.thick(x, y) || sk.twig(x, y);
  snowCap(O, { shape: skel, snow: p.snow, seed: 'bg.window:twigs', box: [0, 2, 90, 100], mode: 'above', blocked: (x, y) => trunk(x, y) || leftCrown.eff(x, y) || y < 2, minCols: 1 });
  snowCap(O, { shape: branch, snow: p.snow, seed: 'bg.window:branch', box: [24, 86, 70, 104], blocked: leftTip.eff });
  snowCap(O, { shape: (x, y) => rb(x, y) || shoot(x, y), snow: p.snow, seed: 'bg.window:feederbranch', box: [120, 96, 176, 120], blocked: rightTips.eff });
  for (const c of [leftCrown, leftTip, rightTips]) snowCap(O, { shape: c.eff, snow: p.snow, seed: 'bg.window:crowns', box: c.box, blocked: (x, y) => y < 2 });
}

function paintGlass(r, R, S) {
  const O = new Raster(180, 320);
  paintOutside(O, R, S);
  const g = Lw.glass;
  for (let y = g.y0; y <= g.y1; y++) {
    for (let x = g.x0; x <= g.x1; x++) {
      if (!inGlass(x, y)) continue;
      r.set(x, y, O.get(x, y));
    }
  }
  // soft shadow of the frame on the glass (top and left edges of each pane)
  tint(r, (x, y) => inGlass(x, y) && (!inGlass(x, y - 1) || !inGlass(x - 1, y)), '#4a5a72', 0.28, [g.x0, g.y0, g.x1 + 1, g.y1 + 1]);
  // reflections: a wide and a thin diagonal streak on two panes
  const streak = (x, y) => {
    if (!inGlass(x, y)) return false;
    const u = x + y * 0.7;
    return (u > 214 && u < 220) || (u > 224 && u < 226) || (u > 120 && u < 124 && y > 132) || (u > 248 && u < 251 && x > 94 && y < 128);
  };
  tint(r, streak, '#ffffff', 0.3, [g.x0, g.y0, g.x1 + 1, g.y1 + 1]);
  // frost in the corners of the 4 panes (clear of the feeder and of the visitors)
  for (const pane of PANES) windowFrost(r, pane, S.p.frost, { avoid: FROST_AVOID, clear: 19 });
}

function paintFrame(r) {
  const f = Lw.frame;
  for (let y = f.y0; y <= f.y1; y++) {
    for (let x = f.x0; x <= f.x1; x++) {
      if (!isFrame(x, y)) continue;
      let c = FRAME.base;
      if (!isFrame(x + 1, y) || !isFrame(x, y + 1)) c = FRAME.shade;
      else if (!isFrame(x - 1, y) || !isFrame(x, y - 1)) c = FRAME.hi;
      r.set(x, y, c);
    }
  }
  // outer outline against the wall, and the inner corners of the panes
  for (let y = f.y0 - 1; y <= f.y1; y++) {
    r.set(f.x0 - 1, y, FRAME.line);
    r.set(f.x1 + 1, y, FRAME.line);
  }
  r.hline(f.x0 - 1, f.x1 + 1, f.y0 - 1, FRAME.line);
  for (let y = Lw.glass.y0; y <= Lw.glass.y1; y++) {
    for (let x = Lw.glass.x0; x <= Lw.glass.x1; x++) {
      if (inGlass(x, y) && isFrame(x + 1, y) && isFrame(x, y + 1)) r.set(x, y, FRAME.line);
    }
  }
}

function paintCafe(r) {
  const x0 = Lw.glass.x0;
  const x1 = Lw.glass.x1;
  const top = Lw.rodY + 2;
  for (let y = top; y <= 249; y++) {
    for (let x = x0; x <= x1; x++) {
      const kx = (x - x0) % 10;
      const bottom = 246 + Math.round(2 * Math.sin((Math.PI * (kx + 0.5)) / 10));
      if (y > bottom) continue;
      let c = LINEN[kx <= 1 ? 0 : kx >= 7 ? 2 : 1];
      if (y <= top + 1) c = (x + y) % 2 ? LINEN[1] : LINEN[2]; // gathered heading
      if (y === bottom) c = LINEN[2];
      r.set(x, y, c);
    }
  }
  // embroidered hearts and a running stitch above the scallops
  for (let x = x0; x <= x1; x += 10) {
    r.plot([[x + 3, 238], [x + 5, 238], [x + 3, 239], [x + 4, 239], [x + 5, 239], [x + 4, 240]], STITCH);
    for (let i = 0; i < 10; i += 3) { r.set(x + i, 243, STITCH); r.set(x + i + 1, 243, STITCH); }
  }
  // brass rod with its rings
  r.hline(x0 - 1, x1 + 1, Lw.rodY, BRASS[0]);
  r.hline(x0 - 1, x1 + 1, Lw.rodY + 1, BRASS[2]);
  for (let x = x0 + 4; x < x1; x += 10) {
    r.plot([[x - 1, Lw.rodY - 1, BRASS[2]], [x, Lw.rodY - 1, BRASS[1]], [x + 1, Lw.rodY - 1, BRASS[2]], [x - 1, Lw.rodY + 2, BRASS[1]], [x + 1, Lw.rodY + 2, BRASS[1]], [x, Lw.rodY + 2, BRASS[2]]]);
  }
  // the hook in the middle (perch point x = 100)
  r.plot([[99, Lw.rodY - 2, BRASS[1]], [100, Lw.rodY - 2, BRASS[0]], [101, Lw.rodY - 2, BRASS[2]], [101, Lw.rodY - 3, BRASS[2]]]);
}

function paintShelf(r) {
  const { x0, x1, y } = Lw.shelf;
  for (let x = x0; x <= x1; x++) {
    r.set(x, y, SILL[0]);
    r.set(x, y + 1, SILL[1]);
    r.set(x, y + 2, SILL[1]);
    r.set(x, y + 3, SILL[2]);
    r.set(x, y + 4, SILL[3]);
  }
  r.vline(x0, y, y + 4, SILL[3]);
  r.vline(x1, y, y + 4, SILL[3]);
  r.hline(x0, x1, y - 1, SILL[3]);
  for (const bx of [21, 54]) {
    const br = polygon([[bx, y + 5], [bx + 4, y + 5], [bx + 1, y + 12]]);
    r.fill(br, (px) => (px === bx ? SILL[1] : SILL[2]));
    r.line(bx + 4, y + 5, bx + 1, y + 12, SILL[3]);
    r.vline(bx - 1, y + 5, y + 11, SILL[3]);
  }
  // steaming cup on its saucer, right of the nest basket
  const cy = y - 1;
  r.hline(51, 63, cy, '#d8d0d4');
  r.hline(52, 62, cy - 1, '#ffffff');
  const body = rectTest(54, cy - 8, 7, 7);
  r.fill(body, (x, yy) => (x === 54 ? CUP[0] : x === 60 ? CUP[2] : (x + yy) % 4 === 0 ? '#fff6ee' : CUP[1]));
  r.hline(54, 60, cy - 9, '#fff6ee');
  r.hline(55, 59, cy - 9, '#8a5430');
  r.vline(53, cy - 9, cy - 2, P.K);
  r.vline(61, cy - 9, cy - 2, P.K);
  r.hline(53, 61, cy - 10, P.K);
  r.plot([[62, cy - 7, P.K], [63, cy - 6, P.K], [63, cy - 5, P.K], [62, cy - 4, P.K], [62, cy - 6, CUP[1]], [62, cy - 5, CUP[2]]]);
  // steam
  for (let i = 0; i < 12; i++) {
    const yy = cy - 12 - i;
    r.set(56 + Math.round(Math.sin(i * 0.7) * 1.5), yy, i % 3 === 2 ? '#e4eef6' : '#ffffff');
    if (i < 8) r.set(59 + Math.round(Math.sin(i * 0.7 + 2) * 1.2), yy - 2, '#eef4fa');
  }
}

function paintHangingPlant(r) {
  // macramé cords from the curtain rod, terracotta bowl, trailing pothos
  r.line(141, 10, 145, 31, '#e8d8b8');
  r.line(155, 10, 151, 31, '#e8d8b8');
  r.line(148, 10, 148, 31, '#d8c49c');
  const pot = and(ellipse(148, 33, 7, 8), (x, y) => y >= 32);
  pot.box = [140, 31, 157, 42];
  r.fillTone(pot, TERRA, ellipseTone(148, 33, 7, 8));
  r.hline(141, 155, 31, TERRA[0]);
  r.hline(141, 155, 32, TERRA[1]);
  r.fill((x, y) => pot(x, y) && (!pot(x - 1, y) || !pot(x + 1, y) || !pot(x, y + 1)), P.K, pot.box);
  r.plot([[140, 31, P.K], [156, 31, P.K], [140, 32, P.K], [156, 32, P.K]]);
  const leaves = [[142, 28], [147, 26], [152, 28], [155, 30], [139, 33], [138, 38], [137, 44], [139, 50], [138, 56], [157, 36], [158, 42], [156, 48], [146, 42], [151, 44]];
  leaves.forEach(([x, y], i) => {
    const lf = ellipse(x, y, 2.2, 1.6, i % 2 ? 0.5 : -0.5);
    r.fill(lf, (px, py) => (py + 0.5 < y ? FOLIAGE[0] : FOLIAGE[1]));
    r.set(Math.floor(x + 1), Math.floor(y + 1), FOLIAGE[2]);
  });
  r.line(139, 34, 138, 56, FOLIAGE[2]);
  r.line(157, 34, 156, 48, FOLIAGE[2]);
}

function paintSill(r, R, S) {
  const { sillTop, sillEdge, sillFace, sillLine } = Lw;
  // warm light: the pool widens when it is cold outside (threshold + 0.2 × cold from cold 0.4)
  const cold = S.p.cold;
  const warm = cold >= WARM_COLD ? 0.2 * cold : 0;
  const poolRows = 9 + Math.round(warm * 20);
  for (let y = sillTop; y < sillEdge; y++) {
    for (let x = 0; x < 180; x++) {
      let c = y < sillTop + 3 ? SILL[0] : SILL[1];
      // warm light pool from the window on the back of the sill
      if (y < sillTop + poolRows && x > 24 - warm * 40 && x < 156 + warm * 40 && bayer(x, y) < 0.5 + warm - (y - sillTop) * 0.05) c = SILL[0];
      r.set(x, y, c);
    }
  }
  for (const gy of [257, 263]) {
    let x = R.int(0, 8);
    while (x < 180) {
      const len = R.int(6, 22);
      r.hline(x, Math.min(179, x + len), gy, SILL[2]);
      x += len + R.int(4, 14);
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = R.int(30, 150);
    const y = R.int(255, 266);
    r.plot([[x, y, SILL[2]], [x + 1, y, SILL[3]], [x + 2, y, SILL[2]]]);
  }
  r.hline(0, 179, sillTop - 1, SILL[3]);
  r.hline(0, 179, sillEdge, '#fde8c4');
  for (let y = sillFace; y < sillLine; y++) r.hline(0, 179, y, y === sillFace ? SILL[1] : SILL[2]);
  r.hline(0, 179, sillLine, SILL[3]);
}

function paintWainscot(r) {
  const y0 = Lw.sillLine + 1;
  for (let y = y0; y < 320; y++) {
    for (let x = 0; x < 180; x++) {
      let c = PANEL[1];
      if (y < y0 + 2) c = PANEL[2]; // shadow under the sill
      else if (y < y0 + 5) c = y === y0 + 2 ? PANEL[0] : PANEL[1];
      else if (y === y0 + 5) c = PANEL[2];
      else if (x % 12 === 0) c = PANEL[2];
      else if (x % 12 === 1) c = PANEL[0];
      r.set(x, y, c);
    }
  }
}

function paintCurtains(r) {
  // rod with finials
  r.hline(2, 177, 7, BRASS[0]);
  r.hline(2, 177, 8, BRASS[1]);
  r.hline(2, 177, 9, BRASS[2]);
  for (const cx of [2, 177]) r.fillTone(ellipse(cx + 0.5, 8.5, 2.6, 2.6), BRASS, ellipseTone(cx + 0.5, 8.5, 2.6, 2.6));
  for (let y = 10; y <= Lw.hemY; y++) {
    const e = curtainEdge(y);
    for (let x = 0; x < 180; x++) {
      const side = curtainAt(x, y);
      if (!side) continue;
      const d = side === 'left' ? x : 179 - x; // distance from the wall side
      const u = d / e;
      const s = Math.sin(u * Math.PI * 4 + 0.6);
      let tone = s > 0.45 ? 0 : s < -0.45 ? 2 : 1;
      if (side === 'right' && tone === 0) tone = 1; // the right curtain is a bit further from the light
      let c = gingham(x, y, tone);
      if (d + 1.5 > e) c = CURTAIN_LINE; // inner edge
      if (y < 13) c = (x % 3 === 0) ? GINGHAM[2][1] : GINGHAM[0][1]; // pleated heading
      if (y >= Lw.hemY - 2) c = y === Lw.hemY ? CURTAIN_LINE : '#fff6ea'; // hem band
      r.set(x, y, c);
    }
  }
  // curtain rings on the rod
  for (let x = 4; x < 176; x += 6) if (curtainAt(x, 12)) r.plot([[x, 9, BRASS[2]], [x, 10, BRASS[1]], [x + 1, 10, BRASS[2]]]);
  // tie-backs: red band with a bow on the inner edge
  for (const side of ['left', 'right']) {
    for (let y = Lw.tieY - 3; y <= Lw.tieY + 2; y++) {
      for (let x = 0; x < 180; x++) {
        if (curtainAt(x, y) !== side) continue;
        r.set(x, y, y === Lw.tieY - 3 ? '#f28a7a' : y === Lw.tieY + 2 ? '#9c3030' : '#d8504a');
      }
    }
    const e = Math.round(curtainEdge(Lw.tieY));
    const bx = side === 'left' ? e - 1 : 179 - e + 1;
    const s = side === 'left' ? 1 : -1;
    r.plot([[bx, Lw.tieY - 4, '#d8504a'], [bx + s, Lw.tieY - 4, '#d8504a'], [bx + s, Lw.tieY - 3, '#9c3030'], [bx + 2 * s, Lw.tieY - 2, '#d8504a'], [bx + s, Lw.tieY + 3, '#d8504a'], [bx + 2 * s, Lw.tieY + 4, '#9c3030'], [bx, Lw.tieY + 3, '#9c3030']]);
  }
}

// ---------------------------------------------------------------------------
// Painters
// ---------------------------------------------------------------------------

/** cold from which the warm light of the sill widens (TUNING.season.windowWarm.cold, GDD §4.9). */
const WARM_COLD = 0.4;

function paintFull(r, S) {
  const R = createRng('bg.window');
  paintWall(r);
  paintGlass(r, R, S);
  paintFrame(r);
  paintCafe(r);
  paintShelf(r);
  paintHangingPlant(r);
  paintSill(r, R, S);
  paintPerchStand(r);
  paintWainscot(r);
  paintCurtains(r);
}

/**
 * Indoor perch stand standing on the sill: perch.branch (perch point (100,196),
 * rows 195-202, left end at x = 68) is tied to the top of its upright.
 */
function paintPerchStand(r) {
  const foot = Lw.sillTop + 3;
  perchPost(r, 63, 190, 7, foot - 190, 195, 202, { moss: false });
  for (let x = 57; x <= 75; x++) {
    r.set(x, foot - 1, x === 57 || x === 75 ? SILL[3] : SILL[0]);
    r.set(x, foot, x === 57 || x === 75 ? SILL[3] : SILL[1]);
    r.set(x, foot + 1, SILL[3]);
  }
  r.hline(58, 74, foot - 2, SILL[3]);
}

// Painted decors per season key (the foreground reuses the reference one: the inside never changes).
const cache = new Map();

function full(season = null) {
  const S = seasonOrReference(season);
  const key = `${S.key}${S.forced ? '!' : ''}`;
  let r = cache.get(key);
  if (!r) {
    r = new Raster(180, 320);
    paintFull(r, S);
    cache.set(key, r);
    if (cache.size > 3) cache.delete(cache.keys().next().value);
  }
  return r;
}

/** bg.window (180x320, 1 frame) of the day: the garden behind the glass follows the season. */
export function paintWindow(r, { season = null } = {}) {
  r.blit(full(season));
}

/** Rows of the foreground: what is in front of the props (sill edge, curtain hems). */
export function inWindowForeground(x, y) {
  return y >= Lw.sillFace && (y <= Lw.sillLine || curtainAt(x, y) !== null);
}

/** fg.window (180x64, drawn at y = 256): copy of the bg where it stands in front. */
export function paintWindowForeground(r) {
  const src = full();
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 180; x++) {
      if (inWindowForeground(x, y + 256)) r.set(x, y, src.get(x, y + 256));
    }
  }
}
