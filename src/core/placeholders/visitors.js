/**
 * Placeholder painters of the 16 wild visitors (24x24, facing right, feet on
 * row 22). Real plumage colours (never key colours), one shared small-bird
 * geometry + per-species details. Tags: idle 2@400 pingpong, hop 2@100, fly 2@90.
 */
import { Raster, ellipse, polygon, and, or, ellipseTone, bevelTone } from '../raster.js';

const K = '#2e1d26';
const E = '#1e1422';
const H = '#ffffff';
const WHITE = ['#ffffff', '#eef0f4', '#c8ccd8'];
const BLACK = ['#5a5462', '#3a3440', '#221e28'];

export const VISITOR_FRAME = 24;
export const VISITOR_FEET = Object.freeze({ x: 12, y: 22 });
export const VISITOR_ANIMS = [['idle', 2, 400, 'pingpong'], ['hop', 2, 100], ['fly', 2, 90]];

const POSES = {
  idle: [{}, { hy: 1, tail: 1 }],
  hop: [{ oy: 1 }, { oy: -3, air: true }],
  fly: [{ oy: -4, wing: 'up', air: true }, { oy: -3, wing: 'down', air: true }],
};

// ---------------------------------------------------------------------------
// Geometry and generic parts
// ---------------------------------------------------------------------------

function geo(sp, p) {
  const s = sp.size || 1;
  const legLen = sp.legLen || 1;
  const bry = 4.5 * s * (sp.tall || 1);
  const brx = 6.5 * s * (sp.long || 1);
  const by = 22 - legLen - bry + (p.oy || 0);
  const bx = 11.5 + (sp.dx || 0);
  const hr = 4.2 * s * (sp.headScale || 1);
  const hx = bx + brx * 0.66 + (p.hx || 0);
  const hy = by - bry - hr * 0.35 + 1.5 + (p.hy || 0);
  return { s, bx, by, brx, bry, hx, hy, hr, legLen, ex: Math.floor(hx) + 1, ey: Math.floor(hy) - 1 };
}

function within(L, test, color) {
  // paints only over pixels already drawn (keeps the silhouette)
  L.fill((x, y) => test(x, y) && L.has(x, y), color, test.box);
}

function stripe(L, x0, y0, x1, y1, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n);
    const y = Math.round(y0 + ((y1 - y0) * i) / n);
    if (L.has(x, y)) L.set(x, y, c);
  }
}

function smallWing(g, kind) {
  const { bx, by, s } = g;
  if (kind === 'up') return ellipse(bx - 1, by - 6.5 * s, 2.6 * s, 5 * s, -0.5);
  if (kind === 'down') return ellipse(bx - 1.5, by + 3.5 * s, 2.4 * s, 4.5 * s, 0.5);
  return or(
    ellipse(bx - 1.5 * s, by - 0.8 * s, 4.8 * s, 2.6 * s, 0.35),
    polygon([[bx - 4.5 * s, by - 1.5 * s], [bx - 8.5 * s, by + 2 * s], [bx - 3.5 * s, by + 2 * s]]),
  );
}

function drawSmall(L, sp, p) {
  const g = geo(sp, p);
  const { bx, by, brx, bry, hx, hy, hr, s } = g;
  const body = ellipse(bx, by, brx, bry);
  const head = ellipse(hx, hy, hr, hr);
  g.body = body;
  g.head = head;
  const wingKind = p.wing || 'fold';
  const wingRamp = sp.wing || sp.back;

  if (wingKind !== 'fold') {
    const far = smallWing({ ...g, bx: bx + 2, by: by - 1 }, wingKind);
    L.fillTone(far, [wingRamp[1], wingRamp[2], wingRamp[2]], bevelTone(far));
  }
  // tail
  const tl = sp.tailLen || 1;
  const tu = (sp.tailUp || 0) + (p.tail || 0);
  const root = bx - brx + 2;
  const tip = bx - brx - 4.5 * tl;
  const tail = sp.fork
    ? polygon([[root, by - 1.5], [tip, by - 0.5 - tu], [tip + 3, by + 0.8 - tu], [tip, by + 2.5 - tu], [root, by + 2.5]])
    : polygon([[root, by - 1.5], [tip, by + 0.5 - tu], [tip, by + 2 - tu], [root, by + 2.5]]);
  L.fillTone(tail, sp.tail || wingRamp, bevelTone(tail));
  // body, belly, breast
  L.fillTone(body, sp.back, ellipseTone(bx, by, brx, bry));
  if (sp.belly) {
    const be = ellipse(bx + 2.5 * s, by + 1.6 * s, 4.8 * s, 3.2 * s);
    L.fillTone(and(body, be), sp.belly, ellipseTone(bx + 2.5 * s, by + 1.6 * s, 4.8 * s, 3.2 * s), be.box);
  }
  // head
  L.fillTone(head, sp.head || sp.back, ellipseTone(hx, hy, hr, hr));
  if (sp.face) {
    const fa = ellipse(hx + 1.6 * s, hy + 1.8 * s, 2.8 * s, 2.4 * s);
    L.fillTone(and(head, fa), sp.face, ellipseTone(hx + 1.6 * s, hy + 1.8 * s, 2.8 * s, 2.4 * s), fa.box);
  }
  if (sp.breast) {
    const br = ellipse(hx + 0.5 * s, hy + 3.8 * s, 3.6 * s, 3.8 * s);
    L.fillTone(and(or(body, head), br), sp.breast, ellipseTone(hx + 0.5 * s, hy + 3.8 * s, 3.6 * s, 3.8 * s), br.box);
  }
  if (sp.pre) sp.pre(L, g, p);
  // wing
  const wing = smallWing(g, wingKind);
  L.fillTone(wing, wingRamp, bevelTone(wing));
  if (sp.wingDetail && wingKind === 'fold') sp.wingDetail(L, g, wing);
  L.outline(K);
  // beak (after outline: stays delicate)
  const bl = sp.beakLen || 2;
  const x0 = Math.floor(hx + hr - 0.5) + 1;
  const y0 = Math.floor(hy) + (sp.beakDy || 0);
  const beak = sp.beak || ['#5a4a48', '#3a2c2e'];
  for (let i = 0; i < bl; i++) L.set(x0 + i, y0, beak[0]);
  for (let i = 0; i < Math.max(1, bl - 1); i++) L.set(x0 + i, y0 + 1, beak[1]);
  if (sp.thickBeak) L.set(x0, y0 - 1, beak[0]);
  // legs
  const legC = sp.legs || '#9a7060';
  const bottom = Math.floor(by + bry - 0.5) + 1;
  for (const lx of [Math.floor(bx) - 2, Math.floor(bx) + 1]) {
    if (p.air) {
      L.set(lx, bottom, legC);
    } else {
      for (let y = bottom; y <= 21; y++) L.set(lx, y, legC);
      L.set(lx, 22, legC);
      L.set(lx + 1, 22, legC);
    }
  }
  if (sp.post) sp.post(L, g, p);
  // eye
  const eyeC = sp.eye || E;
  if (sp.eyeRing) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (head(g.ex + dx, g.ey + dy)) L.set(g.ex + dx, g.ey + dy, sp.eyeRing);
  L.set(g.ex, g.ey, eyeC);
}

// ---------------------------------------------------------------------------
// Species
// ---------------------------------------------------------------------------

const SPECIES = {
  robin: {
    back: ['#b8a07a', '#8f7654', '#614c36'],
    wing: ['#a88c66', '#7a6046', '#52402e'],
    belly: ['#fffaf0', '#efe4d2', '#cbbba3'],
    pre(L, g) {
      const o = ellipse(g.hx + 1, g.hy + 3, 4.4, 4.6);
      within(L, o, '#f28a3a');
      within(L, and(o, ellipse(g.hx + 0.4, g.hy + 2, 2.6, 2.6)), '#ffb070');
      within(L, and(o, (x, y) => !ellipse(g.hx + 0.6, g.hy + 2.4, 4.4, 4.6)(x, y)), '#c2622a');
      stripe(L, g.hx - 3, g.hy, g.hx - 2, g.hy + 5, '#a8b4cc');
    },
    beak: ['#4a3a3a', '#2e2224'],
    legs: '#9a6e5e',
  },
  bluetit: {
    back: ['#d0dc7a', '#a2b452', '#6e7c34'],
    head: WHITE,
    belly: ['#fff27a', '#f2d43c', '#b89a1c'],
    wing: ['#9cc0f4', '#5a84d8', '#34549e'],
    tail: ['#9cc0f4', '#5a84d8', '#34549e'],
    breast: ['#fff27a', '#f2d43c', '#b89a1c'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.2), '#5a90e6');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2.6), '#9cc8ff');
      stripe(L, g.hx + 4, g.hy, g.hx - 4, g.hy, '#2a3266');
      stripe(L, g.hx - 3, g.hy + 1, g.hx - 1, g.hy + 4, '#2a3266');
      stripe(L, g.hx + 1, g.hy + 3, g.hx + 3, g.hy + 3, '#2a3266');
    },
    wingDetail(L, g, wing) { stripe(L, g.bx - 4, g.by - 1, g.bx + 1, g.by - 2, '#ffffff'); },
    beak: ['#4a4450', '#2e2a32'],
    legs: '#7a86a8',
  },
  sparrow: {
    back: ['#d8aa72', '#ac7c4a', '#704c2c'],
    head: ['#c8c8cc', '#9c9ca4', '#6c6c74'],
    belly: ['#e8e6e0', '#c8c6c0', '#9c9a92'],
    wing: ['#c89a68', '#9a6a40', '#664226'],
    pre(L, g) {
      within(L, and(g.body, (x, y) => (x * 7 + y * 3) % 5 === 0 && y < g.by), '#4a3020');
      stripe(L, g.hx, g.hy - 1, g.hx - 4, g.hy + 1, '#9c5a32');
      stripe(L, g.hx, g.hy - 2, g.hx - 3, g.hy - 1, '#9c5a32');
      within(L, ellipse(g.hx + 0.5, g.hy + 1.6, 2, 1.4), '#ececea');
      within(L, ellipse(g.hx + 2.6, g.hy + 3.4, 2, 2.4), '#2e2a2e');
    },
    wingDetail(L, g) { stripe(L, g.bx - 3, g.by - 2, g.bx + 1, g.by - 3, '#f4f0e8'); },
    beak: ['#4a4448', '#2e2a2e'],
    thickBeak: true,
    legs: '#c89a8a',
  },
  blackbird: {
    size: 1.05,
    tailLen: 1.25,
    back: BLACK,
    wing: ['#4e4856', '#322c38', '#1c1a22'],
    beak: ['#ffc24a', '#e8962c'],
    eyeRing: '#f2b03b',
    legs: '#4a3a30',
  },
  nuthatch: {
    back: ['#b0c2dc', '#7c94bc', '#52668e'],
    belly: ['#ffd4a4', '#eaa268', '#b2703e'],
    face: WHITE,
    tailLen: 0.7,
    beakLen: 3,
    pre(L, g) { stripe(L, g.hx + 4, g.hy - 1, g.hx - 4, g.hy, '#262230'); },
    beak: ['#5a5460', '#3a3640'],
    legs: '#b08a6a',
  },
  chaffinch: {
    back: ['#cc8e64', '#9e6442', '#6a402a'],
    head: ['#acbcdc', '#7c8ebc', '#505e8c'],
    face: ['#fac0a8', '#e2907c', '#aa5e52'],
    breast: ['#fac0a8', '#e2907c', '#aa5e52'],
    belly: ['#fff0e8', '#f2d4c8', '#c8a89c'],
    wing: ['#5a5260', '#3c3644', '#24202a'],
    tail: ['#5a5260', '#3c3644', '#24202a'],
    wingDetail(L, g) {
      stripe(L, g.bx - 3, g.by - 2, g.bx + 1, g.by - 3, '#ffffff');
      stripe(L, g.bx - 5, g.by, g.bx - 1, g.by - 1, '#f0f0e0');
    },
    beak: ['#9aaac4', '#6a7a94'],
    thickBeak: true,
    legs: '#b08a7a',
  },
  wagtail: {
    long: 1.05,
    tall: 0.9,
    tailLen: 1.9,
    back: ['#c8ccd4', '#9ea4b0', '#6e7480'],
    head: WHITE,
    belly: WHITE,
    wing: ['#7a7884', '#4a4852', '#2a2830'],
    tail: BLACK,
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.5), '#2a2630');
      within(L, ellipse(g.hx + 1.2, g.hy + 3.6, 3, 2.8), '#2a2630');
    },
    wingDetail(L, g, wing) { stripe(L, g.bx - 4, g.by - 1, g.bx + 1, g.by - 2, '#f4f4f8'); },
    post(L, g) {
      const y = Math.floor(g.by + 2);
      const x = Math.floor(g.bx - g.brx - 6);
      L.set(x, y, '#ffffff');
      L.set(x + 1, y, '#ffffff');
    },
    beak: ['#3a3440', '#24202a'],
    legs: '#2e2a30',
  },
  moorhen: {
    size: 1.12,
    legLen: 3,
    head: BLACK,
    tailLen: 0.6,
    tailUp: 2.5,
    back: ['#727284', '#4e4e60', '#30303e'],
    wing: ['#7e6e4e', '#5c4c34', '#3c3022'],
    tail: ['#4e4e60', '#30303e', '#30303e'],
    pre(L, g) {
      stripe(L, g.bx - 5, g.by + 0.5, g.bx + 3, g.by - 0.5, '#f4f4f0');
      const tx = Math.floor(g.bx - g.brx - 1);
      const ty = Math.floor(g.by - 3);
      L.set(tx, ty, '#ffffff');
      L.set(tx - 1, ty - 1, '#ffffff');
    },
    post(L, g) {
      const x0 = Math.floor(g.hx + g.hr - 0.5);
      const y0 = Math.floor(g.hy);
      L.plot([[x0, y0 - 1, '#d83a32'], [x0, y0 - 2, '#d83a32'], [x0 - 1, y0 - 2, '#e85a4a'], [x0 + 3, y0, '#f2d43c'], [x0 + 3, y0 + 1, '#d8b42c']]);
    },
    beak: ['#e04a3a', '#b8302a'],
    beakLen: 3,
    eye: '#c02a2a',
    legs: '#b8c84a',
  },
  goldfinch: {
    back: ['#ecd0a8', '#caa474', '#8c6c46'],
    head: WHITE,
    belly: ['#fffaf2', '#f0e6d8', '#c8bca8'],
    wing: ['#5a5260', '#3a3440', '#24202a'],
    tail: ['#5a5260', '#3a3440', '#24202a'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => x + 0.5 < g.hx - 1), '#2a2630');
      within(L, ellipse(g.hx + 3, g.hy + 0.5, 2.4, 2.6), '#e0403a');
      within(L, ellipse(g.hx + 3.5, g.hy - 0.5, 1.2, 1.2), '#ff7a6a');
    },
    wingDetail(L, g) {
      stripe(L, g.bx - 4, g.by - 1, g.bx + 1, g.by - 2, '#ffd83a');
      stripe(L, g.bx - 4, g.by, g.bx, g.by - 1, '#f2b81c');
    },
    beak: ['#f4e2d0', '#d8bca8'],
    legs: '#d0aa9a',
  },
  skylark: {
    tailLen: 1.2,
    back: ['#dcbc8e', '#b48e5e', '#7c5c3a'],
    belly: ['#fff4e0', '#ecdec4', '#c4b496'],
    wing: ['#c8a272', '#9a764a', '#68502e'],
    pre(L, g) {
      within(L, and(or(g.body, g.head), (x, y) => (x * 5 + y * 7) % 6 === 0 && (y < g.by - 1 || x < g.hx)), '#5a3e26');
      stripe(L, g.hx + 3, g.hy - 2, g.hx - 2, g.hy - 2, '#f4e6c8');
      const cx = Math.floor(g.hx - 1);
      const cy = Math.ceil(g.hy - g.hr - 0.5);
      L.plot([[cx, cy - 1, '#9a764a'], [cx - 1, cy - 1, '#9a764a'], [cx - 1, cy - 2, '#7c5c3a'], [cx - 2, cy - 2, '#7c5c3a']]);
      within(L, and(ellipse(g.hx + 1, g.hy + 4.5, 3, 2), (x, y) => (x + y) % 2 === 0), '#9a764a');
    },
    beak: ['#dcc0a0', '#b49a7a'],
    legs: '#d0a080',
  },
  swallow: {
    long: 1.05,
    tall: 0.85,
    tailLen: 2.3,
    fork: true,
    back: ['#5060b0', '#2e367c', '#1c204c'],
    belly: ['#fff4e2', '#f0dcc6', '#c8b49a'],
    wing: ['#40488c', '#262c62', '#16183c'],
    tail: ['#40488c', '#262c62', '#16183c'],
    pre(L, g) {
      within(L, ellipse(g.hx + 2.4, g.hy + 2.4, 2.4, 2.2), '#c8442e');
      within(L, ellipse(g.hx + 3.6, g.hy - 1, 1.2, 1), '#c8442e');
      stripe(L, g.hx - 1, g.hy + 4, g.hx + 3, g.hy + 4.5, '#2e367c');
    },
    beak: ['#2e2a32', '#1c1a20'],
    beakLen: 1,
    legs: '#3a2a2a',
  },
  jay: {
    size: 1.12,
    back: ['#ecc0ac', '#cc9884', '#986a5a'],
    wing: ['#5a5260', '#3a3440', '#24202a'],
    tail: BLACK,
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.8), '#f4ece8');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.8 && (x + y) % 2 === 0), '#3a3440');
      stripe(L, g.hx + 3, g.hy + 1, g.hx + 1, g.hy + 3, '#24202a');
    },
    wingDetail(L, g) {
      const y = Math.floor(g.by - 2);
      for (let i = 0; i < 5; i++) {
        const x = Math.floor(g.bx - 3 + i);
        L.set(x, y, i % 2 ? '#1e2a5a' : '#5a96f0');
        L.set(x, y + 1, i % 2 ? '#5a96f0' : '#ffffff');
      }
      L.set(Math.floor(g.bx - 5), Math.floor(g.by + 1), '#ffffff');
    },
    post(L, g) { L.set(Math.floor(g.bx - g.brx + 1), Math.floor(g.by - 1), '#ffffff'); },
    beak: ['#4a4450', '#2e2a32'],
    thickBeak: true,
    eye: '#5a8ad0',
    legs: '#c0a090',
  },
  woodpecker: {
    back: ['#4c4652', '#302c34', '#1c1a20'],
    head: WHITE,
    belly: ['#fff8ea', '#ece0cc', '#c4b8a0'],
    wing: ['#4c4652', '#302c34', '#1c1a20'],
    tail: ['#4c4652', '#302c34', '#1c1a20'],
    beakLen: 3,
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2), '#24202a');
      stripe(L, g.hx + 3, g.hy + 1.5, g.hx - 3, g.hy + 2, '#24202a');
      stripe(L, g.hx - 3, g.hy - 1, g.hx - 3, g.hy + 1, '#d8303a');
      stripe(L, g.hx - 4, g.hy - 1, g.hx - 4, g.hy + 1, '#d8303a');
      within(L, ellipse(g.bx - 0.5, g.by - 2.2, 2.6, 1.4), '#ffffff');
      const vx = Math.floor(g.bx - g.brx + 2);
      const vy = Math.floor(g.by + 2);
      L.plot([[vx, vy, '#d8303a'], [vx + 1, vy + 1, '#d8303a'], [vx, vy + 1, '#e8505a']]);
    },
    wingDetail(L, g, wing) {
      for (let i = 0; i < 3; i++) L.set(Math.floor(g.bx - 5 + i * 2), Math.floor(g.by + 1), '#f4f4f0');
    },
    beak: ['#5a5460', '#3a3640'],
    legs: '#6a6a72',
  },
  kingfisher: {
    head: ['#7ae4f4', '#2cacdc', '#1a6c9c'],
    long: 0.85,
    tailLen: 0.55,
    beakLen: 4,
    back: ['#7ae4f4', '#2cacdc', '#1a6c9c'],
    belly: ['#ffb474', '#f07c2e', '#b2501c'],
    breast: ['#ffb474', '#f07c2e', '#b2501c'],
    wing: ['#5cc4dc', '#2a8cbc', '#1a5484'],
    tail: ['#5cc4dc', '#2a8cbc', '#1a5484'],
    headScale: 1.15,
    pre(L, g) {
      within(L, ellipse(g.hx - 0.5, g.hy + 0.8, 2.2, 1.2), '#f07c2e');
      within(L, ellipse(g.hx - 3, g.hy + 1.6, 1.2, 1.2), '#ffffff');
      within(L, ellipse(g.hx + 2.4, g.hy + 2.6, 1.4, 1), '#ffffff');
      stripe(L, g.bx - 5, g.by - 2.5, g.bx + 1, g.by - 4, '#a8f6ff');
    },
    wingDetail(L, g) { L.set(Math.floor(g.bx - 2), Math.floor(g.by - 2), '#a8f6ff'); L.set(Math.floor(g.bx), Math.floor(g.by - 1), '#a8f6ff'); },
    beak: ['#4a3e44', '#2a2228'],
    legs: '#f05a3a',
  },
  goldcrest: {
    size: 0.82,
    back: ['#d4e090', '#a8b85e', '#727e3a'],
    belly: ['#f6f2d4', '#e2deb8', '#bab690'],
    wing: ['#9aa858', '#6e7a3a', '#4a5226'],
    pre(L, g) {
      const top = Math.ceil(g.hy - g.hr - 0.5);
      const cx = Math.floor(g.hx);
      L.plot([[cx - 2, top, '#2a2a20'], [cx - 1, top, '#ffd23a'], [cx, top, '#ff9a2a'], [cx + 1, top, '#ffd23a'], [cx + 2, top, '#2a2a20']]);
      L.plot([[cx - 2, top + 1, '#2a2a20'], [cx + 2, top + 1, '#2a2a20'], [cx - 1, top + 1, '#ffd23a'], [cx, top + 1, '#ffd23a']]);
    },
    wingDetail(L, g) { stripe(L, g.bx - 3, g.by - 1, g.bx, g.by - 2, '#f4f4e0'); },
    eyeRing: '#f4f4e8',
    beak: ['#4a4038', '#2e2824'],
    beakLen: 1,
    legs: '#b09a70',
  },
};

// Owl: round front-facing bird, its own painter.
const OWL = ['#c8946a', '#9a6a44', '#6a4428'];
const OWL_PALE = ['#f0d4ac', '#dcb486', '#b0865a'];

function drawOwl(L, p) {
  const oy = p.oy || 0;
  const sq = p.oy > 0 ? 1 : 0;
  const bx = 12;
  const by = 14 + oy + sq * 0.5;
  const brx = 7.4 + sq * 0.6;
  const bry = 7.8 - sq * 0.6;
  const body = ellipse(bx, by, brx, bry);
  if (p.wing) {
    const up = p.wing === 'up';
    for (const s of [-1, 1]) {
      const w = ellipse(bx + s * 8, by + (up ? -3 : 2), 4.5, 2.6, s * (up ? -0.5 : 0.4));
      L.fillTone(w, OWL, bevelTone(w));
    }
  }
  L.fillTone(body, OWL, ellipseTone(bx, by, brx, bry));
  const belly = ellipse(bx, by + 3.5, 5, 4.2);
  L.fillTone(and(body, belly), OWL_PALE, ellipseTone(bx, by + 3.5, 5, 4.2), belly.box);
  L.fill(and(body, belly, (x, y) => (x + Math.floor(y / 2)) % 3 === 0 && y % 2 === 0), '#8a5a38', belly.box);
  for (const s of [-1, 1]) {
    const side = ellipse(bx + s * 6, by + 1, 2.2, 5.5, s * -0.15);
    L.fillTone(and(body, side), ['#a87a54', '#7a5032', '#5a3820'], bevelTone(side), side.box);
  }
  const disc = or(ellipse(bx - 2.5, by - 2.6, 3.2, 3), ellipse(bx + 2.5, by - 2.6, 3.2, 3));
  L.fillTone(disc, ['#f6e2c0', '#ecd2aa', '#c49a6a'], bevelTone(disc));
  L.set(bx, Math.floor(by - 6), '#e8c8a0');
  L.set(bx - 1, Math.floor(by - 6), '#e8c8a0');
  L.outline(K);
  const ey = Math.floor(by - 3);
  if (p.blink) {
    L.plot([[bx - 4, ey + 1], [bx - 3, ey + 1], [bx - 2, ey + 1], [bx + 1, ey + 1], [bx + 2, ey + 1], [bx + 3, ey + 1]], E);
  } else {
    L.rect(bx - 4, ey, 2, 2, E);
    L.rect(bx + 2, ey, 2, 2, E);
    L.set(bx - 4, ey, H);
    L.set(bx + 2, ey, H);
  }
  L.plot([[bx - 1, ey + 2, '#f4e2a8'], [bx, ey + 2, '#e8c870'], [bx - 1, ey + 3, '#c8a050']]);
  const bottom = Math.floor(by + bry - 0.5) + 1;
  for (const lx of [bx - 3, bx + 1]) {
    if (oy < 0) L.set(lx, bottom, '#e8c8a0');
    else {
      for (let y = bottom; y <= 22; y++) L.set(lx, y, '#e8c8a0');
      L.set(lx + 1, 22, '#e8c8a0');
      L.set(lx, 22, '#5a4a40');
    }
  }
}

const OWL_POSES = {
  idle: [{}, { blink: true }],
  hop: [{ oy: 1 }, { oy: -3 }],
  fly: [{ oy: -3, wing: 'up' }, { oy: -2, wing: 'down' }],
};

export const VISITOR_IDS = [
  'robin', 'bluetit', 'sparrow', 'blackbird', 'nuthatch', 'chaffinch', 'wagtail', 'moorhen',
  'goldfinch', 'skylark', 'swallow', 'jay', 'woodpecker', 'kingfisher', 'goldcrest', 'owl',
];

/** Returns the painter of `visitor.<species>`. */
export function visitorPainter(species) {
  return (r, { tag, i }) => {
    const L = new Raster(VISITOR_FRAME, VISITOR_FRAME);
    if (species === 'owl') {
      drawOwl(L, (OWL_POSES[tag] || OWL_POSES.idle)[i] || {});
    } else {
      const sp = SPECIES[species];
      const p = (POSES[tag] || POSES.idle)[i] || {};
      drawSmall(L, sp, p);
    }
    r.blit(L);
  };
}
