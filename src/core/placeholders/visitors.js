/**
 * Placeholder painters of the 44 wild visitors (24x24, facing right, feet on
 * row 22): 16 of v1.0 + 12 of v1.1 + 16 of v1.3 (GDD §4.7 / §10.2). Real plumage colours
 * (never key colours), one shared small-bird geometry + per-species details;
 * the owls (front view) and the grebe (floating, bottom cut by the water) have
 * their own painters. Tags: idle 2@400 pingpong, hop 2@100, fly 2@90.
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
  g.tail = tail;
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
  // catch-light so that a dark eye still reads on a black head
  if (sp.eyeShine) L.set(g.ex, g.ey - 1, sp.eyeShine === true ? '#ffffff' : sp.eyeShine);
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

  // ---- v1.1 -------------------------------------------------------------
  greattit: {
    // black head, white cheeks, yellow belly with a black band, olive back
    size: 1.05,
    back: ['#a8c060', '#7a9a3c', '#4e6a24'],
    head: ['#4a4652', '#2a2630', '#18161c'],
    belly: ['#fff07a', '#f2d03c', '#b8961c'],
    breast: ['#fff07a', '#f2d03c', '#b8961c'],
    wing: ['#a8b8cc', '#6c7e96', '#465468'],
    tail: ['#8a98ac', '#5a6a80', '#3a4658'],
    pre(L, g) {
      within(L, ellipse(g.hx + 1.2, g.hy + 3.7, 2.8, 1.9), '#24202a');
      for (const k of [0, 1]) stripe(L, g.hx + k, g.hy + 4, g.bx + 2 + k, g.by + g.bry, '#24202a');
      within(L, and(g.head, ellipse(g.hx + 0.9, g.hy + 1.5, 2.5, 1.6)), '#ffffff');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2.6 && x + 0.5 < g.hx), '#4e4a58');
      L.set(Math.floor(g.hx - g.hr + 1.5), Math.floor(g.hy + 0.5), '#f0ecc8'); // pale nape spot
    },
    wingDetail(L, g) { stripe(L, g.bx - 4, g.by - 1, g.bx + 1, g.by - 2, '#ffffff'); },
    eyeShine: true,
    beak: ['#3a3440', '#24202a'],
    legs: '#7a86a0',
  },
  wren: {
    // tiny, all russet brown, barred, tail cocked up
    size: 0.8,
    tall: 1.05,
    dx: 1,
    tailLen: 0.7,
    tailUp: 7,
    back: ['#c8986a', '#9a6a3c', '#664424'],
    belly: ['#ecd2ac', '#cfa678', '#9a7450'],
    wing: ['#b8875a', '#8a5c34', '#5c3c22'],
    tail: ['#b8875a', '#8a5c34', '#5c3c22'],
    pre(L, g) {
      within(L, and(g.tail, (x, y) => (x + y) % 2 === 0), '#4e321c');
      within(L, and(g.body, (x, y) => y > g.by + 0.5 && x < g.bx + 1 && (x + y * 2) % 3 === 0), '#7a5434');
      stripe(L, g.hx + 2.5, g.hy - 1.5, g.hx - 2.5, g.hy - 1, '#f4e2c4');
    },
    wingDetail(L, g, wing) { within(L, and(wing, (x) => x % 2 === 0), '#5c3c22'); },
    beak: ['#7a5a46', '#4a3428'],
    legs: '#b08a6a',
  },
  longtailedtit: {
    // round white-and-pink ball, black back, very long tail
    size: 0.85,
    long: 0.95,
    dx: 2.5,
    tailLen: 1.85,
    back: ['#5a5460', '#3a3440', '#221e28'],
    head: ['#ffffff', '#f6f0f2', '#d4ccd4'],
    belly: ['#ffffff', '#f0c8d0', '#c8909c'],
    breast: ['#ffffff', '#f6eaee', '#d8c4cc'],
    wing: ['#6a5e6a', '#40363f', '#262026'],
    tail: ['#5a5460', '#3a3440', '#221e28'],
    pre(L, g) {
      within(L, and(g.body, ellipse(g.bx + 0.5, g.by + 1.8, 4.6, 2.2)), '#f0b4c0');
      stripe(L, g.hx + 2, g.hy - 2, g.hx - 3.5, g.hy - 1.5, '#2a2630');
      stripe(L, g.hx + 1, g.hy - 1.5, g.hx - 3, g.hy - 0.5, '#2a2630');
      within(L, and(g.tail, (x, y) => !g.tail(x, y + 1)), '#ffffff');
    },
    wingDetail(L, g) { stripe(L, g.bx - 3, g.by - 1, g.bx + 1, g.by - 1.5, '#f0b4c0'); },
    eyeRing: '#e8848a',
    beak: ['#3a3440', '#24202a'],
    beakLen: 1,
    legs: '#4a4450',
  },
  bullfinch: {
    // rose-red breast and cheeks, black cap, grey back, black wings with a white bar
    size: 1.06,
    tall: 1.06,
    headScale: 1.05,
    tailLen: 0.95,
    back: ['#b8b8c4', '#8a8a96', '#5e5e6a'],
    head: ['#f49aa0', '#e0606a', '#a83a46'],
    belly: ['#f49aa0', '#e0606a', '#a83a46'],
    breast: ['#f49aa0', '#e0606a', '#a83a46'],
    wing: ['#5a5462', '#3a3440', '#221e28'],
    tail: ['#4a4652', '#2e2a34', '#1c1a22'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 0.6 || (x + 0.5 > g.hx + g.hr - 1.8 && y + 0.5 < g.hy + 1.4)), '#24202a');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2.7 && x + 0.5 < g.hx), '#4e4a58');
      within(L, ellipse(g.bx - 3, g.by + 3.2, 2.2, 1.4), '#f4f0f2');
    },
    wingDetail(L, g) { stripe(L, g.bx - 4, g.by - 0.5, g.bx + 1, g.by - 1.5, '#ece8f0'); },
    post(L, g) { L.plot([[Math.floor(g.bx - g.brx + 1), Math.floor(g.by - 1), '#ffffff'], [Math.floor(g.bx - g.brx + 2), Math.floor(g.by - 1), '#ffffff']]); },
    eyeShine: true,
    beak: ['#3a3440', '#1c1a22'],
    thickBeak: true,
    legs: '#8a6a60',
  },
  starling: {
    // glossy black with purple/green sheen, white speckles, yellow bill
    size: 1.05,
    long: 1.05,
    tailLen: 0.7,
    beakLen: 3,
    back: ['#4c4a60', '#2a2a3a', '#16161e'],
    head: ['#4c4a60', '#2a2a3a', '#16161e'],
    wing: ['#4a4656', '#2c2a36', '#18161e'],
    tail: ['#3a3846', '#24222c', '#16161e'],
    pre(L, g) {
      const all = or(g.body, g.head);
      within(L, and(all, (x, y) => (x * 5 + y * 3) % 7 === 0), '#7a4e9a');
      within(L, and(all, (x, y) => (x * 3 + y * 5) % 11 === 0), '#3e7a6a');
      within(L, and(all, (x, y) => (x * 7 + y * 2) % 5 === 0 && y > g.by - 2), '#f0ecdc');
    },
    wingDetail(L, g, wing) { within(L, and(wing, (x, y) => !wing(x, y + 1) && x % 2 === 0), '#c8a070'); },
    eyeShine: true,
    beak: ['#ffd84a', '#e0a82c'],
    legs: '#c87a6a',
  },
  brambling: {
    // orange breast and shoulder, grey-black head, white belly, mottled back
    back: ['#a07a5a', '#6a4c38', '#3e2c20'],
    head: ['#7a7884', '#4a4852', '#2a2830'],
    breast: ['#ffc070', '#f0a040', '#b8701c'],
    belly: WHITE,
    wing: ['#5a5260', '#3a3440', '#24202a'],
    tail: ['#5a5260', '#3a3440', '#24202a'],
    pre(L, g) {
      within(L, and(g.body, (x, y) => y < g.by - 1 && (x + y) % 3 === 0), '#2a2420');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2.5 && x + 0.5 < g.hx), '#8a8894');
    },
    wingDetail(L, g) {
      stripe(L, g.bx - 1, g.by - 2, g.bx + 2, g.by - 3, '#f0a040');
      stripe(L, g.bx - 4, g.by - 0.5, g.bx, g.by - 1.5, '#fff0d8');
    },
    post(L, g) { L.set(Math.floor(g.bx - g.brx + 1), Math.floor(g.by - 1), '#ffffff'); },
    eyeShine: true,
    beak: ['#f0d080', '#9a8048'],
    thickBeak: true,
    legs: '#c09a80',
  },
  fieldfare: {
    // big thrush: grey head and rump, chestnut back, ochre spotted breast, black tail
    size: 1.12,
    long: 1.05,
    dx: 1,
    tailLen: 1,
    back: ['#b8805a', '#8a5a3a', '#5a3a24'],
    head: ['#b8c0cc', '#8a92a0', '#5e6674'],
    breast: ['#ffe0a0', '#f0c070', '#c08c40'],
    belly: ['#fffaf0', '#f0e6d4', '#c8b8a0'],
    wing: ['#8a6448', '#5e4030', '#3e2a1e'],
    tail: BLACK,
    pre(L, g) {
      within(L, and(ellipse(g.hx - 0.5, g.hy + 5, 4.5, 4), (x, y) => (x * 2 + y) % 3 === 0), '#3a2a24');
      within(L, and(g.body, (x, y) => y > g.by && x < g.bx + 3 && (x + y * 2) % 4 === 0), '#5a3a2a');
      stripe(L, g.hx + 2, g.hy, g.hx + 3, g.hy, '#2a2630');
      within(L, ellipse(g.bx - g.brx + 2, g.by - 1, 2, 1.5), '#9aa2b0');
    },
    beak: ['#f0c850', '#6a5030'],
    legs: '#5a4438',
  },
  siskin: {
    // small yellow-green finch, black cap and chin, yellow wing bars
    size: 0.86,
    fork: true,
    tailLen: 0.95,
    back: ['#d8e070', '#a8b040', '#727a26'],
    head: ['#e8ec80', '#c8d040', '#8a9426'],
    breast: ['#fff27a', '#e8dc3c', '#b0a420'],
    belly: ['#fffbe0', '#f0eeb0', '#c8c480'],
    wing: ['#5a6040', '#3a3e2a', '#24261a'],
    tail: ['#5a6040', '#3a3e2a', '#24261a'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.4), '#24221e');
      within(L, ellipse(g.hx + 2.2, g.hy + 3, 1.4, 1), '#24221e');
      within(L, and(g.body, (x, y) => y < g.by - 0.5 && (x + y) % 3 === 0), '#6a7228');
      within(L, and(g.body, (x, y) => y > g.by + 1 && x < g.bx && (x * 2 + y) % 4 === 0), '#5a6a2a');
    },
    wingDetail(L, g) {
      stripe(L, g.bx - 4, g.by - 1, g.bx + 1, g.by - 2, '#f0e040');
      stripe(L, g.bx - 5, g.by + 1, g.bx - 1, g.by, '#d8d040');
    },
    beak: ['#e8d8c8', '#b0a090'],
    legs: '#9a8070',
  },
  greenwoodpecker: {
    // big green woodpecker: red crown, black mask with a pale eye, yellow rump
    size: 1.15,
    long: 1.1,
    headScale: 0.95,
    dx: -1,
    tailLen: 0.5,
    tailUp: -1.5,
    beakLen: 3,
    back: ['#a8cc6a', '#6a9a3a', '#466a24'],
    head: ['#a8cc6a', '#6a9a3a', '#466a24'],
    belly: ['#eaf0c0', '#ccd89c', '#9aac6a'],
    breast: ['#eaf0c0', '#ccd89c', '#9aac6a'],
    wing: ['#94b858', '#628c34', '#3e6020'],
    tail: ['#6a8a3a', '#4a6a2a', '#30461a'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.2 && x + 0.5 > g.hx - g.hr + 0.8), '#d03030');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 2.8 && x + 0.5 < g.hx + 1), '#f06a5a');
      stripe(L, g.hx - 1, g.hy, g.hx + g.hr, g.hy, '#22201e');
      stripe(L, g.hx + 3, g.hy + 1.5, g.hx, g.hy + 2.5, '#22201e');
      L.set(Math.floor(g.hx + 1.5), Math.floor(g.hy + 2), '#d03030');
      within(L, ellipse(g.bx - g.brx + 2.5, g.by - 1.5, 2, 1.4), '#e8e040');
    },
    wingDetail(L, g, wing) { within(L, and(wing, (x, y) => !wing(x, y + 1) && x % 2 === 1), '#d8e4a0'); },
    eye: '#f4f4ea',
    beak: ['#8a8a92', '#5a5a62'],
    legs: '#7a7a6a',
  },
  blackcap: {
    // slim grey warbler, black cap above the eye
    long: 1.05,
    tall: 0.95,
    tailLen: 1.1,
    back: ['#b8b8ae', '#8a8a82', '#5e5e58'],
    head: ['#c8c8c4', '#9a9a96', '#6a6a66'],
    belly: ['#f4f4f0', '#d8d8d4', '#acaca8'],
    breast: ['#e4e4e0', '#c4c4c0', '#9a9a96'],
    wing: ['#a4a49a', '#76766e', '#50504a'],
    tail: ['#8a8a82', '#5e5e58', '#3e3e3a'],
    pre(L, g) {
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.3 && x + 0.5 < g.hx + g.hr - 1.2), '#24202a');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 3 && x + 0.5 < g.hx), '#4e4a58');
    },
    beak: ['#4a4450', '#2e2a32'],
    legs: '#6a6070',
  },
  redstart: {
    // sooty grey-black, white wing panel, orange-red tail and rump
    tailLen: 1.15,
    back: ['#8a8a92', '#5e5e66', '#3e3e44'],
    head: ['#6a6a72', '#3e3e46', '#26262c'],
    breast: ['#4a4650', '#2e2a34', '#1a181e'],
    belly: ['#8a8890', '#62606a', '#46444c'],
    wing: ['#5a5660', '#3a3640', '#24222a'],
    tail: ['#f08a5a', '#d0603a', '#943a1e'],
    pre(L, g) {
      within(L, and(g.head, (x) => x + 0.5 > g.hx - 1), '#2a2830');
      within(L, ellipse(g.bx - g.brx + 2, g.by - 0.5, 2.2, 2), '#e07040');
    },
    wingDetail(L, g) { stripe(L, g.bx - 4, g.by - 0.5, g.bx, g.by - 1.5, '#e8e8ec'); },
    eyeShine: true,
    beak: ['#2e2a32', '#1c1a20'],
    legs: '#2e2a30',
  },

  // ---- v1.3 -------------------------------------------------------------
  herringgull: {
    size: 1.1, legLen: 3, dx: -1, tailLen: 0.8, headScale: 0.9,
    back: WHITE, head: WHITE, belly: WHITE, tail: BLACK,
    wing: ['#bcc6d4', '#a6b2c2', '#8e9aac'],
    beak: ['#f6c52e', '#dc2c1e'], beakLen: 3, legs: '#e89aa2',
  },
  oystercatcher: {
    size: 1.05, legLen: 3, dx: -2, tailLen: 0.7, headScale: 0.85,
    back: BLACK, belly: WHITE, wing: BLACK, tail: BLACK, breast: BLACK,
    beak: ['#ff7a34', '#e0481e'], beakLen: 6, eye: '#f0361e', legs: '#eca2a4',
  },
  cormorant: {
    size: 1.05, tall: 1.3, long: 0.85, legLen: 2, dx: -1, tailLen: 1.1, tailUp: -3, headScale: 0.75,
    back: ['#3c465c', '#1e222e', '#14161e'], wing: ['#5a4a36', '#443829', '#2e261e'], tail: BLACK,
    pre(L, g) { within(L, ellipse(g.hx + 1.5, g.hy + 1.6, 2, 1.6), '#eeeeea'); },
    beak: ['#a8acb0', '#7c8088'], beakLen: 4, eye: '#2ec08a', legs: '#1a181e',
  },
  turnstone: {
    size: 0.95, legLen: 2, tailLen: 0.7, headScale: 0.85,
    back: ['#da7e40', '#c2622c', '#a04a20'], head: WHITE, belly: WHITE, breast: BLACK,
    wing: ['#da7e40', '#c2622c', '#a04a20'], tail: BLACK,
    wingDetail(L, g, wing) { within(L, and(wing, (x, y) => (x + y * 2) % 4 === 0), '#24222a'); },
    beak: ['#2e2a32', '#1e1a22'], legs: '#f27a24',
  },
  egret: {
    size: 0.85, legLen: 7, dx: -2, tailLen: 0.6, headScale: 0.7,
    back: ['#ffffff', '#e0e5ee', '#b2bccf'],
    beak: ['#1a181e', '#2c2a32'], beakLen: 5, legs: '#1a181e',
    post(L, g, p) { if (!p.air) for (const x of [-2, -1, 1, 2]) L.set(Math.floor(g.bx) + x, 22, '#f0c81e'); },
  },
  puffin: {
    size: 1.05, tall: 1.2, long: 0.8, legLen: 2, tailLen: 0.5, headScale: 1,
    back: BLACK, belly: WHITE, wing: BLACK, tail: BLACK,
    pre(L, g) { within(L, and(g.head, ellipse(g.hx + 1.2, g.hy + 0.6, 3, 2.6)), '#e8eaef'); },
    beak: ['#f6d25a', '#e84a22'], beakLen: 3, thickBeak: true, legs: '#f27a24',
  },
  chough: {
    size: 1.1, legLen: 2, tailLen: 1.4, headScale: 0.9,
    back: BLACK, wing: ['#363948', '#272832', '#1a1a22'], tail: BLACK,
    eyeShine: true, beak: ['#ffe04a', '#dca420'], legs: '#e2402a',
  },
  nutcracker: {
    size: 1.1, legLen: 2, dx: -1,
    back: ['#7e5437', '#69432a', '#54341f'], wing: ['#363c4e', '#262a38', '#1a1c26'], tail: BLACK,
    pre(L, g) {
      within(L, and(or(g.body, g.head), (x, y) => (x + y * 2) % 4 === 0 && y > g.hy), '#f4efe6');
      within(L, and(g.head, (x, y) => y + 0.5 < g.hy - 1.5), '#3c271c');
      within(L, and(g.body, ellipse(g.bx - g.brx + 1, g.by + 2, 2.4, 2)), '#eeeef0');
    },
    beak: ['#3a3640', '#1a181e'], beakLen: 4, legs: '#2a2428',
  },
  snowfinch: {
    back: ['#a88664', '#92704f', '#7a5840'], head: ['#b0b7c3', '#98a0ae', '#7e8694'],
    belly: ['#ffffff', '#e8e4de', '#cfcac4'], wing: WHITE, tail: WHITE,
    pre(L, g) { within(L, ellipse(g.hx + 2, g.hy + 3, 1.6, 1.8), '#242228'); },
    beak: ['#3a3640', '#18161c'], legs: '#2a2428',
  },
  accentor: {
    back: ['#a69783', '#91826f', '#7a6c5c'], head: ['#a9aeb9', '#9297a4', '#7a7f8c'],
    breast: ['#a9aeb9', '#9297a4', '#7a7f8c'], belly: ['#d2743e', '#be5c2a', '#a4481e'],
    wing: ['#967052', '#805c42', '#6a4a34'],
    pre(L, g) { within(L, and(ellipse(g.hx + 1.5, g.hy + 2.6, 2, 1.4), (x, y) => (x + y) % 2 === 0), '#ffffff'); },
    wingDetail(L, g, wing) { within(L, and(wing, (x, y) => y === Math.floor(g.by - 1) && x % 2 === 0), '#ffffff'); },
    beak: ['#4a4048', '#f4c430'], legs: '#b0685a',
  },
  ringouzel: {
    size: 1.08, tailLen: 1.2,
    back: ['#4a4446', '#292527', '#1c191b'], wing: ['#8a868e', '#5e5a60', '#322d2f'], tail: BLACK,
    pre(L, g) { within(L, ellipse(g.hx, g.hy + 5, 3.4, 1.6), '#f4f3f1'); },
    eyeShine: true, beak: ['#f4c43a', '#d8a02a'], legs: '#5e483c',
  },
  wallcreeper: {
    size: 0.92, dx: -1.5, tailLen: 0.6, beakLen: 5,
    back: ['#adb2bd', '#959aa7', '#7c808e'], breast: BLACK, belly: ['#7e808c', '#6c6e7a', '#5a5c68'],
    wing: ['#e84866', '#d0244a', '#b01638'], tail: BLACK,
    beak: ['#1a161c', '#1a161c'], legs: '#1e1a20',
  },
  heron: {
    size: 0.95, legLen: 6, dx: -2, tailLen: 0.6, headScale: 0.75,
    back: ['#a7b3c5', '#8f9cb0', '#76839a'], head: WHITE, breast: WHITE, belly: WHITE,
    pre(L, g) { stripe(L, g.hx + 1, g.hy - 1.5, g.hx - 4, g.hy - 0.5, '#18161e'); },
    beak: ['#f0a030', '#d07820'], beakLen: 5, eye: '#f6d640', legs: '#8a7450',
  },
  hoopoe: {
    dx: -1.5, beakLen: 5, headScale: 0.85,
    back: ['#f8c296', '#dc9460', '#c87a48'], wing: BLACK, tail: BLACK,
    wingDetail(L, g, wing) { within(L, and(wing, (x) => x % 3 === 0), '#f6f2ec'); },
    post(L, g) {
      const x = Math.floor(g.hx - g.hr);
      const y = Math.floor(g.hy - 2);
      L.plot([[x, y, '#dc9460'], [x - 1, y - 1, '#dc9460'], [x, y - 1, '#dc9460'], [x - 2, y - 1, '#18141a'], [x - 3, y - 2, '#18141a'], [x - 1, y - 2, '#18141a']]);
    },
    beak: ['#4a4046', '#4a4046'], legs: '#7a7078',
  },
  treecreeper: {
    size: 0.8, tailLen: 1.1, tailUp: -2, beakLen: 3,
    back: ['#b28e6a', '#866446', '#6e5036'], belly: WHITE, breast: WHITE,
    wing: ['#967454', '#806044', '#6a4c34'],
    pre(L, g) {
      within(L, and(g.body, (x, y) => y < g.by && (x * 2 + y) % 4 === 0), '#dec8a4');
      stripe(L, g.hx + 2, g.hy - 2, g.hx - 3, g.hy - 1, '#fbf9f6');
    },
    beak: ['#3a2c28', '#3a2c28'], legs: '#a8897a',
  },
};

// Little grebe (v1.1): round dark-brown diver with chestnut cheeks and a yellow
// gape spot; on the water its bottom is cut by a ripple line (feet hidden).
const GREBE = ['#7a5844', '#5a3a2a', '#3a2418'];
const GREBE_NECK = ['#d8864e', '#a0502a', '#70341a'];
const GREBE_REAR = ['#c4a484', '#94765a', '#64503a'];
const RIPPLE = ['#e2f6fc', '#9ad6f0'];

function drawGrebe(L, p) {
  const oy = p.oy || 0;
  const air = !!p.air;
  const cut = air ? 99 : 20; // pixels at y >= cut are under water
  const above = (x, y) => y < cut;
  const bx = 10.5;
  const by = 16.5 + oy;
  const brx = 7.4;
  const bry = 5;
  const hx = bx + 6.4;
  const hy = by - 6.6;
  const hr = 3.5;
  const body = ellipse(bx, by, brx, bry);
  const neck = ellipse(bx + 5, by - 3.4, 2.7, 3.2);
  const head = ellipse(hx, hy, hr, hr);
  if (p.wing) {
    const far = ellipse(bx, by - (p.wing === 'up' ? 6 : -1), 2.4, 4.6, p.wing === 'up' ? -0.6 : 0.6);
    L.fillTone(far, [GREBE[1], GREBE[2], GREBE[2]], bevelTone(far));
  }
  const bodyAbove = and(body, above);
  L.fillTone(bodyAbove, GREBE, ellipseTone(bx, by, brx, bry), body.box);
  const rear = ellipse(bx - 5.2, by - 1.2, 3, 2.8);
  L.fillTone(and(body, rear, above), GREBE_REAR, ellipseTone(bx - 5.2, by - 1.2, 3, 2.8), rear.box);
  L.fillTone(and(neck, above), GREBE_NECK, ellipseTone(bx + 5, by - 3.4, 2.7, 3.2), neck.box);
  L.fillTone(head, GREBE, ellipseTone(hx, hy, hr, hr));
  const cheek = ellipse(hx + 0.6, hy + 1.6, 2.8, 2);
  L.fillTone(and(head, cheek), GREBE_NECK, ellipseTone(hx + 0.6, hy + 1.6, 2.8, 2), cheek.box);
  const wing = p.wing
    ? ellipse(bx - 1, by + (p.wing === 'up' ? -6.5 : 3), 2.8, 5, p.wing === 'up' ? -0.5 : 0.5)
    : ellipse(bx - 1, by - 1.2, 4.6, 2.4, 0.2);
  L.fillTone(and(wing, above), ['#6a4a38', '#4a2e20', '#2e1c14'], bevelTone(wing), wing.box);
  L.outline(K);
  // bill with the yellow gape spot
  const x0 = Math.floor(hx + hr - 0.5) + 1;
  const y0 = Math.floor(hy);
  L.plot([[x0, y0, '#3a3036'], [x0 + 1, y0, '#3a3036'], [x0 + 2, y0, '#24202a'], [x0, y0 + 1, '#e8e060'], [x0 + 1, y0 + 1, '#24202a']]);
  const ex = Math.floor(hx) + 1;
  const ey = Math.floor(hy) - 1;
  L.set(ex, ey, '#3a1414');
  L.set(ex, ey - 1, '#f0e8c0');
  if (air) {
    // lobed feet trailing / dangling
    const fy = Math.floor(by + bry - 0.5) + 1;
    L.plot([[Math.floor(bx) - 2, fy, '#5a6a4a'], [Math.floor(bx) - 3, fy + 1, '#7a8a5a'], [Math.floor(bx) + 1, fy, '#5a6a4a'], [Math.floor(bx), fy + 1, '#7a8a5a']]);
  } else {
    // water line: light ripples over the cut, a shorter one below
    for (let x = 1; x <= 21; x++) {
      if (L.has(x, cut) || L.has(x, cut - 1)) L.set(x, cut, x % 4 === 3 ? RIPPLE[1] : RIPPLE[0]);
    }
    L.set(0, cut, RIPPLE[1]);
    L.set(22, cut, RIPPLE[1]);
    for (let x = 4; x <= 17; x += 1) if (x % 3 !== 0) L.set(x, cut + 1, RIPPLE[1]);
  }
}

const GREBE_POSES = {
  idle: [{}, { oy: 0.5 }],
  hop: [{ oy: 1 }, { oy: -4, air: true }],
  fly: [{ oy: -5, wing: 'up', air: true }, { oy: -4, wing: 'down', air: true }],
};

// Owl: round front-facing bird, its own painter.
const OWL = ['#c8946a', '#9a6a44', '#6a4428'];
const OWL_PALE = ['#f0d4ac', '#dcb486', '#b0865a'];

// Colours of the front-view owls; the barn owl (v1.3) has a white face and front.
const TAWNY_OWL = {
  back: OWL,
  pale: OWL_PALE,
  dots: '#8a5a38',
  side: ['#a87a54', '#7a5032', '#5a3820'],
  disc: ['#f6e2c0', '#ecd2aa', '#c49a6a'],
};
const BARN_OWL = {
  back: ['#e2b26c', '#d09a52', '#b87e3a'],
  pale: WHITE,
  dots: '#aa9480',
  side: ['#dcaa62', '#c89048', '#b0762e'],
  disc: WHITE,
};

function drawOwl(L, p, c = TAWNY_OWL) {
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
      L.fillTone(w, c.back, bevelTone(w));
    }
  }
  L.fillTone(body, c.back, ellipseTone(bx, by, brx, bry));
  const belly = ellipse(bx, by + 3.5, 5, 4.2);
  L.fillTone(and(body, belly), c.pale, ellipseTone(bx, by + 3.5, 5, 4.2), belly.box);
  L.fill(and(body, belly, (x, y) => (x + Math.floor(y / 2)) % 3 === 0 && y % 2 === 0), c.dots, belly.box);
  for (const s of [-1, 1]) {
    const side = ellipse(bx + s * 6, by + 1, 2.2, 5.5, s * -0.15);
    L.fillTone(and(body, side), c.side, bevelTone(side), side.box);
  }
  const disc = or(ellipse(bx - 2.5, by - 2.6, 3.2, 3), ellipse(bx + 2.5, by - 2.6, 3.2, 3));
  L.fillTone(disc, c.disc, bevelTone(disc));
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

/** v1.1 species (GDD §6 "Nouveaux sprites v1.1"); the first 8 are P2, the last 4 P3. */
export const VISITOR_IDS_V11 = [
  'greattit', 'wren', 'longtailedtit', 'bullfinch', 'starling', 'brambling', 'fieldfare', 'siskin',
  'grebe', 'greenwoodpecker', 'blackcap', 'redstart',
];
export const VISITOR_P3 = ['grebe', 'greenwoodpecker', 'blackcap', 'redstart'];

/** v1.3 species (docs/V1.3.md): shore, mountain and newcomers. */
export const VISITOR_IDS_V13 = [
  'herringgull', 'oystercatcher', 'cormorant', 'turnstone', 'egret', 'puffin',
  'chough', 'nutcracker', 'snowfinch', 'accentor', 'ringouzel', 'wallcreeper',
  'heron', 'hoopoe', 'treecreeper', 'barnowl',
];

/** The 15 v1.0 day species, the 12 v1.1 species, the owl, then the 16 v1.3 species. */
export const VISITOR_IDS = [
  'robin', 'bluetit', 'sparrow', 'blackbird', 'nuthatch', 'chaffinch', 'wagtail', 'moorhen',
  'goldfinch', 'skylark', 'swallow', 'jay', 'woodpecker', 'kingfisher', 'goldcrest',
  ...VISITOR_IDS_V11,
  'owl',
  ...VISITOR_IDS_V13,
];

/** Returns the painter of `visitor.<species>`. */
export function visitorPainter(species) {
  return (r, { tag, i }) => {
    const L = new Raster(VISITOR_FRAME, VISITOR_FRAME);
    if (species === 'owl') {
      drawOwl(L, (OWL_POSES[tag] || OWL_POSES.idle)[i] || {});
    } else if (species === 'barnowl') {
      drawOwl(L, (OWL_POSES[tag] || OWL_POSES.idle)[i] || {}, BARN_OWL);
    } else if (species === 'grebe') {
      drawGrebe(L, (GREBE_POSES[tag] || GREBE_POSES.idle)[i] || {});
    } else {
      const sp = SPECIES[species];
      const p = (POSES[tag] || POSES.idle)[i] || {};
      drawSmall(L, sp, p);
    }
    r.blit(L);
  };
}
