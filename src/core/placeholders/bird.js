/**
 * Placeholder painter of the main bird (`bird`, 48x48, facing right, feet at
 * (24,46)). Parametric: every frame is a pose (body/head ellipses, wings,
 * beak, eyes...) painted with the exact key colours of docs/TECH.md, so the
 * same recolouring path works as for the future Aseprite sprite.
 * Anchor markers (#00ff00 head, #00ffff neck) in every frame except `sleep`.
 * No ground shadow in the sprite (renderer.drawShadow).
 */
import { Raster, ellipse, polygon, and, or, ellipseTone, bevelTone } from '../raster.js';
import { KEY_RAMPS, MARKERS } from '../pixels.js';

const KB = KEY_RAMPS.body;
const KW = KEY_RAMPS.wing;
const KY = KEY_RAMPS.belly;
const KA = KEY_RAMPS.accent;

const K = '#2e1d26'; // outline (warm plum-brown)
const E = '#1e1422'; // pupil
const H = '#ffffff'; // eye highlight
const BEAK_PAL = { o: '#ffd37a', O: '#f29e3b', U: '#b45f2b', m: '#c8505e' };
const LEG = '#b45f2b';
const TOE = '#f29e3b';

export const BIRD_FRAME = 48;
export const BIRD_FEET = Object.freeze({ x: 24, y: 46 });

/** [tag, frames, ms, dir] — docs/GDD.md §6 (72 frames, `wave` added in v1.1). */
export const BIRD_ANIMS = [
  ['idle', 4, 220, 'pingpong'],
  ['blink', 2, 90],
  ['hop', 4, 70],
  ['fly', 4, 70],
  ['eat', 4, 110],
  ['pet', 4, 150, 'pingpong'],
  ['happy', 4, 90],
  ['sing', 3, 140, 'pingpong'],
  ['sleep', 2, 700, 'pingpong'],
  ['sulk', 2, 450, 'pingpong'],
  ['bathe', 4, 90],
  ['shake', 4, 60],
  ['preen', 4, 140],
  ['yawn', 3, 180],
  ['dizzy', 4, 100],
  ['dance', 6, 110],
  ['bow', 4, 160],
  ['spin', 6, 70],
  ['wave', 4, 140],
];

// ---------------------------------------------------------------------------
// Poses
// ---------------------------------------------------------------------------
// b: [dx, dy, drx, dry] body; h: [dx, dy, dr] head; ox/oy: whole bird.

const POSES = {
  idle: [{}, { b: [0, 0, 0.5, 0] }, { b: [0, 0.5, 1, 0.5], h: [0, 1, 0] }, { b: [0, 0.5, 1.2, 0.6], h: [0, 1, 0], tail: 1 }],
  blink: [{ eye: 'half' }, { eye: 'closed' }],
  hop: [
    { oy: 1, b: [0, 0, 0.6, -0.4] },
    { oy: -3, tail: -1 },
    { oy: -5, legs: 'tuck', tail: -1, wing: 'lift' },
    { oy: 1, b: [0, 0, 0.6, -0.4] },
  ],
  fly: [
    { oy: -8, legs: 'tuck', wing: 'up', far: true, tail: -2, h: [1, 1, 0] },
    { oy: -9, legs: 'tuck', wing: 'mid', far: true, tail: -2, h: [1, 1, 0] },
    { oy: -8, legs: 'tuck', wing: 'down', far: true, tail: -1, h: [1, 1, 0] },
    { oy: -7, legs: 'tuck', wing: 'mid', far: true, tail: -1, h: [1, 1, 0] },
  ],
  eat: [
    { h: [1, 2, 0], b: [0.5, 0, 0, 0], tail: -1 },
    { h: [2, 6, 0], b: [1, 0.5, 0, 0], beak: 'down', tail: -3, eye: 'closed' },
    { h: [2, 4, 0], b: [1, 0.5, 0, 0], beak: 'down', tail: -2 },
    { h: [1, 1, 0], tail: -1 },
  ],
  pet: [
    { b: [0, 0, 1.5, 1], h: [0, 1, 0.3], eye: 'happy', cheek: 2 },
    { b: [0, 0, 1.8, 1.2], h: [-1, 1, 0.3], eye: 'happy', cheek: 2 },
    { b: [0, 0.5, 2, 1.3], h: [-1, 2, 0.4], eye: 'happy', cheek: 2 },
    { b: [0, 0.5, 2.2, 1.4], h: [0, 2, 0.4], eye: 'happy', cheek: 2, tail: 1 },
  ],
  happy: [
    { oy: 1, wing: 'up', far: true, eye: 'happy', beak: 'open' },
    { oy: -5, wing: 'up', far: true, eye: 'happy', beak: 'open', tail: -2 },
    { oy: -6, legs: 'tuck', wing: 'down', far: true, eye: 'happy', beak: 'open', tail: -1 },
    { wing: 'mid', far: true, eye: 'happy' },
  ],
  sing: [
    { h: [0, -1, 0], beak: 'open', throat: 1 },
    { h: [0, -1, 0], beak: 'open', throat: 1.6, eye: 'happy' },
    { h: [1, -2, 0], beak: 'wide', throat: 2.2, eye: 'happy' },
  ],
  sleep: [
    { b: [0, 1, 1.5, 1], h: [-3, 5, 0], eye: 'sleep', beak: 'tuck', legs: 'toes', markers: false, cheek: 0 },
    { b: [0, 1, 1.9, 1.3], h: [-3, 5.5, 0], eye: 'sleep', beak: 'tuck', legs: 'toes', markers: false, cheek: 0 },
  ],
  sulk: [
    { view: 'back', b: [0, -0.5, 1.2, 1], h: [0, 1, 0], peek: true },
    { view: 'back', b: [0, -0.5, 1.8, 1.4], h: [0, 1.5, 0.2], peek: true },
  ],
  bathe: [
    { oy: 3, legs: 'none', wing: 'out', far: true, h: [1, 1, 0], eye: 'happy' },
    { oy: 2, legs: 'none', wing: 'up', far: true, eye: 'closed' },
    { oy: 3, legs: 'none', wing: 'out', far: true, h: [2, 3, 0], beak: 'down', eye: 'closed' },
    { oy: 2, legs: 'none', wing: 'mid', far: true, eye: 'happy' },
  ],
  shake: [
    { b: [-1, 0, 0.8, 0.5], h: [1.5, 0, 0], eye: 'closed', ruffle: 1, wing: 'lift' },
    { b: [1, 0, 0.8, 0.5], h: [-1, 0, 0], eye: 'closed', ruffle: 2 },
    { b: [-1, 0, 0.8, 0.5], h: [1.5, -1, 0], eye: 'closed', ruffle: 3, wing: 'lift' },
    { ruffle: 4, eye: 'happy' },
  ],
  preen: [
    { headBack: true, h: [-5, 1, 0], wing: 'lift' },
    { headBack: true, h: [-6, 3, 0], beak: 'down', wing: 'lift', eye: 'closed' },
    { headBack: true, h: [-5, 2, 0], wing: 'lift', eye: 'closed' },
    { headBack: true, h: [-3, 0, 0] },
  ],
  yawn: [
    { beak: 'open', eye: 'half', h: [0, -1, 0] },
    { beak: 'wide', eye: 'closed', h: [0, -2, 0], b: [0, 0, 0.5, 0.5] },
    { beak: 'open', eye: 'sleep', h: [0, -1, 0] },
  ],
  dizzy: [
    { h: [1, 0, 0], eye: 'dizzy', beak: 'open' },
    { h: [0, 1, 0], b: [1, 0, 0, 0], eye: 'dizzy2' },
    { h: [-1, 0, 0], eye: 'dizzy', beak: 'open' },
    { h: [0, -1, 0], b: [-1, 0, 0, 0], eye: 'dizzy2' },
  ],
  dance: [
    { b: [-1, 0, 0, 0], h: [-1, 0, 0], wing: 'lift', eye: 'happy' },
    { oy: -2, wing: 'up', far: true, eye: 'happy', beak: 'open' },
    { b: [1, 0, 0, 0], h: [1, 0, 0], eye: 'happy' },
    { b: [1, 0, 0, 0], h: [2, 1, 0], wing: 'out', eye: 'happy', beak: 'open' },
    { oy: -2, wing: 'up', far: true, eye: 'happy' },
    { b: [-1, 0, 0, 0], eye: 'happy', tail: 1 },
  ],
  bow: [
    { wing: 'out' },
    { h: [2, 3, 0], b: [0.5, 0.5, 0, 0], tail: -2, wing: 'out', eye: 'closed' },
    { h: [3, 6, 0], b: [1, 1, 0, 0], tail: -4, wing: 'mid', eye: 'closed' },
    { h: [1, 3, 0], tail: -2, wing: 'out', eye: 'happy' },
  ],
  spin: [{ oy: -1 }, { view: 'front', oy: -2 }, { mirror: true, oy: -3 }, { view: 'back', oy: -2 }, { oy: -1 }, {}],
  // v1.1 "le Salut": near wing raised behind the head, swinging like a waving hand (pendulum over 4 frames).
  wave: [
    { wing: 'wave', wave: -0.6, eye: 'happy', cheek: 2 },
    { wing: 'wave', wave: -0.28, eye: 'happy', beak: 'open', h: [0, -1, 0], cheek: 2 },
    { wing: 'wave', wave: 0.02, eye: 'happy', beak: 'open', h: [0, -1, 0], b: [0, -0.5, 0.3, 0.3], cheek: 2 },
    { wing: 'wave', wave: -0.28, eye: 'happy', cheek: 2 },
  ],
};

function pose(o = {}) {
  const b = o.b || [0, 0, 0, 0];
  const h = o.h || [0, 0, 0];
  const ox = o.ox || 0;
  const oy = o.oy || 0;
  return {
    view: o.view || 'side',
    mirror: !!o.mirror,
    bx: 23 + b[0] + ox,
    by: 36 + b[1] + oy,
    brx: 10.5 + b[2],
    bry: 8 + b[3],
    hx: 29.5 + h[0] + ox,
    hy: 25.5 + h[1] + oy,
    hr: 7.5 + h[2],
    eye: o.eye || 'open',
    beak: o.beak || 'closed',
    wing: o.wing || 'fold',
    wave: o.wave || 0,
    far: !!o.far,
    tail: o.tail || 0,
    legs: o.legs || (oy < 0 ? 'dangle' : 'stand'),
    cheek: o.cheek ?? 1,
    crest: o.crest ?? true,
    throat: o.throat || 0,
    ruffle: o.ruffle || 0,
    headBack: !!o.headBack,
    markers: o.markers ?? true,
    peek: !!o.peek,
  };
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

function lineIn(L, test, x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n);
    const y = Math.round(y0 + ((y1 - y0) * i) / n);
    if (test(x, y)) L.set(x, y, c);
  }
}

/** Raised waving wing: root on the back, `a` = angle from vertical (radians, + = forward). */
function waveGeom(bx, by, a) {
  const rx = bx - 2;
  const ry = by - 4;
  const dir = (k, d) => [rx + Math.sin(k) * d, ry - Math.cos(k) * d];
  return { rx, ry, dir, perp: [Math.cos(a), Math.sin(a)] };
}

function waveShape(bx, by, a) {
  const { dir } = waveGeom(bx, by, a);
  const [cx, cy] = dir(a, 6.5);
  const parts = [ellipse(cx, cy, 3.7, 7.4, a)];
  for (const k of [-0.42, 0, 0.42]) {
    const [fx, fy] = dir(a + k, 12.2);
    parts.push(ellipse(fx, fy, 1.45, 3.3, a + k * 1.2));
  }
  return or(...parts);
}

function wingShape(kind, bx, by, a = 0) {
  switch (kind) {
    case 'wave':
      return waveShape(bx, by, a);
    case 'fold':
      return or(ellipse(bx - 3, by - 1.5, 7.2, 3.9, 0.3), polygon([[bx - 8, by - 2.5], [bx - 14.5, by + 2.5], [bx - 6.5, by + 2]]));
    case 'lift':
      return or(ellipse(bx - 3, by - 3.5, 7.2, 3.9, 0.15), polygon([[bx - 8, by - 4.5], [bx - 14.5, by - 0.5], [bx - 6.5, by + 0.5]]));
    case 'up':
      return or(ellipse(bx - 3.5, by - 10, 4.4, 8.5, -0.5), polygon([[bx - 7, by - 14], [bx - 12, by - 21], [bx - 4, by - 17]]));
    case 'mid':
      return or(ellipse(bx - 8, by - 3.5, 9.5, 3.6, -0.15), polygon([[bx - 13, by - 6], [bx - 20.5, by - 4.5], [bx - 13, by - 1.5]]));
    case 'down':
      return or(ellipse(bx - 3.5, by + 4, 4, 7.5, 0.55), polygon([[bx - 6, by + 8], [bx - 11, by + 13], [bx - 4, by + 11]]));
    case 'out':
      return ellipse(bx - 6.5, by + 1, 9.5, 4.4, 0.55);
    default:
      return null;
  }
}

const FEATHERS = {
  fold: (bx, by) => [[bx - 4, by - 0.5, bx - 12, by + 2], [bx - 7, by + 1, bx - 11, by + 2.5]],
  lift: (bx, by) => [[bx - 4, by - 2.5, bx - 12, by - 1], [bx - 7, by - 1, bx - 11, by - 0.5]],
  up: (bx, by) => [[bx - 3, by - 6, bx - 9, by - 17], [bx - 1, by - 8, bx - 5, by - 15]],
  mid: (bx, by) => [[bx - 5, by - 3, bx - 18, by - 4.5], [bx - 7, by - 1.5, bx - 15, by - 2.5]],
  down: (bx, by) => [[bx - 3, by + 2, bx - 6, by + 10], [bx - 1, by + 4, bx - 3, by + 9]],
  out: (bx, by) => [[bx - 2, by + 1, bx - 12, by + 5], [bx - 4, by + 3, bx - 10, by + 6]],
};

function drawWing(L, kind, bx, by, far, a = 0) {
  const shape = wingShape(kind, bx, by, a);
  if (!shape) return;
  const ramp = far ? [KW[1], KW[2], KW[2]] : KW;
  L.fillTone(shape, ramp, bevelTone(shape));
  if (far) return;
  if (kind === 'wave') {
    // primaries: one line per "finger", from the middle of the wing to the tip
    const { dir } = waveGeom(bx, by, a);
    for (const k of [-0.42, 0, 0.42]) {
      const [x0, y0] = dir(a + k * 0.4, 5);
      const [x1, y1] = dir(a + k, 12);
      lineIn(L, shape, x0, y0, x1, y1, KW[2]);
    }
    return;
  }
  for (const [x0, y0, x1, y1] of (FEATHERS[kind] ? FEATHERS[kind](bx, by) : [])) lineIn(L, shape, x0, y0, x1, y1, KW[2]);
}

function drawTail(L, bx, by, dy) {
  const shape = polygon([[bx - 7, by - 2.5], [bx - 17.5, by + 1 + dy], [bx - 17, by + 4.5 + dy], [bx - 6, by + 4]]);
  L.fillTone(shape, KW, bevelTone(shape));
  lineIn(L, shape, bx - 9, by + 1, bx - 16, by + 2.5 + dy, KW[2]);
}

const BEAKS = {
  closed: { dx: 0, dy: -1, rows: ['oO.', 'OOU', 'UU.'] },
  open: { dx: 0, dy: -2, rows: ['oO..', 'OOU.', 'mm..', 'UUU.'] },
  wide: { dx: 0, dy: -3, rows: ['.oO.', 'oOOU', 'mm..', 'mmm.', 'UUU.'] },
  down: { dx: -1, dy: -1, rows: ['oO', 'OO', 'OU', '.U'] },
  tuck: { dx: -2, dy: 1, rows: ['O', 'U'] },
};

function drawBeak(L, kind, hx, hy, hr, dir) {
  const b = BEAKS[kind] || BEAKS.closed;
  const y = Math.floor(hy) + b.dy;
  if (dir > 0) {
    const x0 = Math.floor(hx + hr - 0.5) + 1;
    L.grid(b.rows, BEAK_PAL, x0 + b.dx, y);
  } else {
    const x0 = Math.ceil(hx - hr - 0.5) - 1;
    const w = b.rows[0].length;
    L.grid(b.rows, BEAK_PAL, x0 - (w - 1) - b.dx, y, { flipX: true });
  }
}

function drawEye(L, kind, ex, ey) {
  switch (kind) {
    case 'open':
      L.rect(ex, ey, 2, 3, E);
      L.set(ex, ey, H);
      break;
    case 'half':
      L.hline(ex - 1, ex + 1, ey + 1, E);
      L.hline(ex, ex + 1, ey + 2, E);
      break;
    case 'closed':
      L.hline(ex - 1, ex + 1, ey + 2, E);
      break;
    case 'happy':
      L.plot([[ex - 1, ey + 2], [ex, ey + 1], [ex + 1, ey + 1], [ex + 2, ey + 2]], E);
      break;
    case 'sleep':
      L.plot([[ex - 1, ey + 1], [ex, ey + 2], [ex + 1, ey + 2], [ex + 2, ey + 1]], E);
      break;
    case 'dizzy':
      L.rect(ex - 1, ey, 3, 3, E);
      L.set(ex, ey + 1, H);
      break;
    case 'dizzy2':
      L.plot([[ex - 1, ey], [ex, ey], [ex + 1, ey], [ex + 1, ey + 1], [ex, ey + 2], [ex - 1, ey + 2], [ex - 1, ey + 1]], E);
      L.set(ex, ey + 1, H);
      break;
    default:
      break;
  }
}

function drawCheek(L, level, ex, ey, dir) {
  if (!level) return;
  const cx = dir > 0 ? ex - 1 : ex + 1;
  const y = ey + 4;
  if (level === 1) {
    L.set(cx, y, KA[0]);
    L.set(cx + dir, y, KA[1]);
  } else {
    L.set(cx - dir, y, KA[1]);
    L.set(cx, y, KA[0]);
    L.set(cx + dir, y, KA[1]);
    L.set(cx - dir, y + 1, KA[2]);
    L.set(cx, y + 1, KA[1]);
    L.set(cx + dir, y + 1, KA[1]);
  }
}

function drawCrest(L, hx, hy, hr, dir) {
  const top = Math.ceil(hy - hr - 0.5);
  const cx = Math.floor(hx) - (dir > 0 ? 1 : dir < 0 ? -1 : 0);
  const s = dir === 0 ? 1 : dir;
  const pts = dir === 0
    ? [[-1, -1, 1], [0, -1, 0], [1, -1, 1], [0, -2, 1], [1, -2, 0], [1, -3, 1]]
    : [[-1, -1, 1], [0, -1, 0], [1, -1, 1], [-2, -2, 1], [-1, -2, 0], [-3, -3, 1], [-2, -3, 1]];
  for (const [dx, dy, tone] of pts) L.set(cx + dx * s, top + dy, KA[tone]);
}

function drawLegs(L, kind, xs, bodyBottom, front = false) {
  for (const lx of xs) {
    if (kind === 'stand') {
      for (let y = bodyBottom; y <= 45; y++) L.set(lx, y, LEG);
      if (front) L.plot([[lx - 1, 46, LEG], [lx, 46, TOE], [lx + 1, 46, LEG]]);
      else L.plot([[lx - 1, 46, LEG], [lx, 46, TOE], [lx + 1, 46, TOE]]);
    } else if (kind === 'dangle') {
      L.plot([[lx, bodyBottom, LEG], [lx, bodyBottom + 1, LEG], [lx, bodyBottom + 2, TOE], [lx + 1, bodyBottom + 2, TOE]]);
    } else if (kind === 'tuck') {
      L.plot([[lx, bodyBottom, TOE], [lx + 1, bodyBottom, LEG]]);
    } else if (kind === 'toes') {
      L.plot([[lx, 46, TOE], [lx + 1, 46, LEG]]);
    }
  }
}

function ruffle(L, p) {
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = p.ruffle * 0.6 + (i * Math.PI * 2) / n;
    if (Math.sin(a) > 0.55) continue; // not under the belly
    const ex = p.bx + Math.cos(a) * (p.brx + 0.3);
    const ey = p.by + Math.sin(a) * (p.bry + 0.3);
    const c = Math.cos(a) < -0.3 ? KW[1] : KB[1];
    L.set(Math.floor(ex), Math.floor(ey), c);
    L.set(Math.floor(ex + Math.cos(a) * 1.2), Math.floor(ey + Math.sin(a) * 1.2), c);
  }
}

function markers(L, hx, hy, hr, neckDx) {
  L.set(Math.floor(hx), Math.ceil(hy - hr - 0.5), MARKERS.head);
  // Neck point = bottom-centre of a 16x16 neck accessory (collar band on rows 9-12, pendant below).
  L.set(Math.floor(hx) + neckDx, Math.min(47, Math.floor(hy + hr + 3)), MARKERS.neck);
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

function drawSide(L, p) {
  const { bx, by, brx, bry, hx, hy, hr } = p;
  const dir = p.headBack ? -1 : 1;
  const body = ellipse(bx, by, brx, bry);
  const head = ellipse(hx, hy, hr, hr);

  if (p.far) drawWing(L, p.wing, bx + 3, by - 1.5, true);
  drawTail(L, bx, by, p.tail);
  L.fillTone(body, KB, ellipseTone(bx, by, brx, bry));
  const bel = ellipse(bx + 4, by + 1.5, 6.5, 6);
  L.fillTone(and(body, bel), KY, ellipseTone(bx + 4, by + 1.5, 6.5, 6), bel.box);
  L.fillTone(head, KB, ellipseTone(hx, hy, hr, hr));
  const tx = hx + 3.5 * dir;
  const ty = hy + 5 + p.throat * 0.3;
  const trx = 4.5 + p.throat * 0.5;
  const try_ = 3.5 + p.throat * 0.6;
  const thr = ellipse(tx, ty, trx, try_);
  L.fillTone(and(or(head, body), thr), KY, ellipseTone(tx, ty, trx, try_, 0, { shadow: 0.15 }), thr.box);
  if (p.crest) drawCrest(L, hx, hy, hr, dir);
  drawWing(L, p.wing, bx, by, false, p.wave);
  drawBeak(L, p.beak, hx, hy, hr, dir);
  if (p.ruffle) ruffle(L, p);
  L.outline(K);

  const bodyBottom = Math.floor(by + bry - 0.5) + 1;
  drawLegs(L, p.legs, [Math.floor(bx) - 2, Math.floor(bx) + 3], bodyBottom);
  const ex = Math.floor(hx) + (dir > 0 ? 2 : -3);
  const ey = Math.floor(hy) - 2;
  drawEye(L, p.eye, ex, ey);
  drawCheek(L, p.cheek, ex, ey, dir);
  if (p.markers) markers(L, hx, hy, hr, 1);
}

function drawFront(L, p) {
  const bx = p.bx + 1;
  const by = p.by;
  const brx = p.brx - 0.5;
  const bry = p.bry;
  const hx = p.hx - 5.5;
  const hy = p.hy;
  const hr = p.hr;
  const body = ellipse(bx, by, brx, bry);
  const head = ellipse(hx, hy, hr, hr);

  L.fillTone(body, KB, ellipseTone(bx, by, brx, bry));
  const bel = ellipse(bx, by + 2, 6.5, 6);
  L.fillTone(and(body, bel), KY, ellipseTone(bx, by + 2, 6.5, 6), bel.box);
  for (const s of [-1, 1]) {
    const w = ellipse(bx + s * (brx - 1.5), by + 0.5, 3.4, 6.5, -s * 0.2);
    L.fillTone(w, KW, bevelTone(w));
  }
  L.fillTone(head, KB, ellipseTone(hx, hy, hr, hr));
  const thr = ellipse(hx, hy + 5.5, 4.5, 3);
  L.fillTone(and(head, thr), KY, ellipseTone(hx, hy + 5.5, 4.5, 3, 0, { shadow: 0.15 }), thr.box);
  if (p.crest) drawCrest(L, hx, hy, hr, 0);
  L.outline(K);

  const fx = Math.floor(hx);
  const fy = Math.floor(hy);
  L.grid(['oO', 'OU'], BEAK_PAL, fx - 1, fy + 1);
  drawLegs(L, p.legs, [Math.floor(bx) - 3, Math.floor(bx) + 2], Math.floor(by + bry - 0.5) + 1, true);
  drawEye(L, p.eye, fx - 4, fy - 2);
  drawEye(L, p.eye, fx + 2, fy - 2);
  L.plot([[fx - 6, fy + 2, KA[0]], [fx - 5, fy + 2, KA[1]], [fx + 4, fy + 2, KA[1]], [fx + 5, fy + 2, KA[0]]]);
  if (p.markers) markers(L, hx, hy, hr, 0);
}

function drawBack(L, p) {
  const bx = p.bx + 1;
  const by = p.by;
  const brx = p.brx;
  const bry = p.bry;
  const hx = p.hx - 5.5;
  const hy = p.hy;
  const hr = p.hr;
  const body = ellipse(bx, by, brx, bry);
  const head = ellipse(hx, hy, hr, hr);

  const tail = polygon([[bx - 3, by + 3], [bx + 3, by + 3], [bx + 2.5, by + 9.5], [bx - 2.5, by + 9.5]]);
  L.fillTone(tail, KW, bevelTone(tail));
  L.fillTone(body, KB, ellipseTone(bx, by, brx, bry));
  const lw = ellipse(bx - 4.2, by + 0.5, 6, 7.2, 0.25);
  const rw = ellipse(bx + 4.2, by + 0.5, 6, 7.2, -0.25);
  L.fillTone(and(lw, body), KW, bevelTone(lw), lw.box);
  L.fillTone(and(rw, body), KW, bevelTone(rw), rw.box);
  const seam = Math.floor(bx) - 1;
  for (let y = 0; y < 48; y++) if (lw(seam, y) && rw(seam, y) && body(seam, y)) L.set(seam, y, KW[2]);
  L.fillTone(head, KB, ellipseTone(hx, hy, hr, hr));
  if (p.crest) drawCrest(L, hx, hy, hr, 0);
  const left = Math.ceil(hx - hr - 0.5);
  if (p.peek) L.grid(['oO', '.U'], BEAK_PAL, left - 2, Math.floor(hy));
  L.outline(K);

  const bottom = Math.floor(by + bry - 0.5) + 1;
  for (const lx of [Math.floor(bx) - 5, Math.floor(bx) + 4]) {
    if (p.legs === 'stand') {
      for (let y = bottom; y <= 45; y++) L.set(lx, y, LEG);
      L.set(lx, 46, TOE);
    } else if (p.legs === 'dangle') {
      L.plot([[lx, bottom, LEG], [lx, bottom + 1, TOE]]);
    }
  }
  if (p.peek) L.plot([[left + 1, Math.floor(hy) + 2, KA[1]], [left + 2, Math.floor(hy) + 2, KA[0]]]);
  if (p.markers) markers(L, hx, hy, hr, 0);
}

/** Painter for one frame of `bird` (r = 48x48 frame view). */
export function paintBird(r, { tag, i }) {
  const list = POSES[tag] || POSES.idle;
  const p = pose(list[i] || list[0]);
  const L = new Raster(BIRD_FRAME, BIRD_FRAME);
  if (p.view === 'front') drawFront(L, p);
  else if (p.view === 'back') drawBack(L, p);
  else drawSide(L, p);
  if (p.mirror) L.flipX();
  r.blit(L);
}
