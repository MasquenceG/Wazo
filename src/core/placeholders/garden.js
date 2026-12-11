/**
 * Placeholder painters of the v1.1 garden-side objects: perches moon /
 * teacup / cherry (64x32), the planter (24x32, 8 stage tags), the birdhouse
 * (24x32, 3 build stages) and the 4 seed packets (16x16).
 * Same recipe as objects.js: 3-tone fill lit from the top-left, warm outline,
 * details over the outline.
 */
import { ellipse, polygon, rectTest, and, or, not, ellipseTone, bevelTone } from '../raster.js';
import { K, WOOD, LEAF, DARK_LEAF, GOLD, RED, PINK, SOIL, STRAW, sprite, shade, ball, blossom } from './common.js';

const MOON = ['#fffbe2', '#f6e29a', '#d2aa58'];
const CHINA = ['#ffffff', '#f4f0f6', '#c8c4dc'];
const TEA = ['#e8a868', '#b87440', '#8a5028'];
const BARK = ['#b87a6a', '#7a4a42', '#4a2a28'];
const SAKURA = ['#fff0f4', '#ffc4d6', '#e890aa'];
const FRESH = ['#f4d4a0', '#d8a868', '#a07040']; // freshly sawn planks
const ROOF = ['#e07a5a', '#b8503a', '#7a2e24'];
const KRAFT = ['#f0d8a8', '#d4b078', '#9a7848'];
const SUN = ['#fff09a', '#f2c83c', '#c08a1c'];
const LILAC = ['#d8c0f0', '#a888d8', '#6e56a0'];
const ELDER = ['#7a5a9a', '#4a2e6a', '#2a1a40'];

// ---------------------------------------------------------------------------
// Perches (64x32). origin = surface where the bird's feet go (x <= 32).
// ---------------------------------------------------------------------------

export const PERCH_ORIGINS_V11 = { moon: { x: 32, y: 21 }, teacup: { x: 29, y: 12 }, cherry: { x: 32, y: 13 } };

export const paintPerchV11 = {
  /** Crescent moon hung by two cords, horns up; the bird sits in its hollow. */
  moon: sprite((L) => {
    const outer = ellipse(32, 6, 25, 22);
    const inner = ellipse(32, 1, 23, 20);
    const moon = and(outer, not(inner), (x, y) => y >= 3);
    moon.box = outer.box;
    const bevel = bevelTone(moon);
    L.fill(moon, (x, y) => {
      const t = bevel(x, y);
      if (t === 0) return MOON[0];
      const d = ((x + 0.5 - 32) / 25) ** 2 + ((y + 0.5 - 6) / 22) ** 2;
      if (t === 2 || (d > 0.8 && x > 30)) return MOON[2];
      return MOON[1];
    });
    // craters: shadowed top-left, lit rim bottom-right
    for (const [x, y, big] of [[16, 20, 1], [26, 24, 0], [39, 24, 1], [49, 18, 0], [11, 13, 0], [33, 26, 0]]) {
      L.plot(big ? [[x, y], [x + 1, y], [x, y + 1]] : [[x, y]], MOON[2]);
      L.plot(big ? [[x + 1, y + 1], [x + 2, y + 1], [x + 1, y + 2]] : [[x + 1, y + 1]], MOON[0]);
    }
    return (l) => {
      // cords from the horn tips to the top of the frame
      l.vline(8, 0, 2, STRAW[2]);
      l.vline(55, 0, 2, STRAW[2]);
      l.plot([[8, 0, STRAW[0]], [55, 0, STRAW[0]]]);
      // twinkles around the horns (no outline)
      l.plot([[3, 6, '#fff2a8'], [2, 7, '#ffffff'], [3, 8, '#fff2a8'], [1, 7, '#fff2a8'], [4, 7, '#fff2a8']]);
      l.plot([[60, 10, '#ffffff'], [61, 4, '#fff2a8']]);
    };
  }),
  /** Porcelain teacup on its saucer (the bird perches on the rim). */
  teacup: sprite((L) => {
    const saucer = ellipse(29, 28.5, 26, 3.2);
    L.fill(saucer, (x, y) => (y < 28 ? CHINA[0] : y > 29 ? CHINA[2] : CHINA[1]));
    const handle = and(ellipse(47.5, 17, 6.5, 5.5), not(ellipse(47.5, 17, 3.4, 2.6)), (x) => x >= 45);
    handle.box = [44, 10, 56, 24];
    L.fillTone(handle, CHINA, bevelTone(handle));
    const body = and(ellipse(29, 10, 18, 16.5), (x, y) => y >= 10);
    body.box = [10, 9, 48, 28];
    L.fillTone(body, CHINA, ellipseTone(27, 12, 18, 15));
    shade(L, rectTest(21, 25, 16, 2), CHINA);
    const rim = ellipse(29, 10, 18, 3.6);
    L.fill(rim, CHINA[0]);
    const tea = ellipse(29, 10.2, 15.6, 2.3);
    L.fill(tea, (x, y) => (y < 10 ? TEA[0] : x > 36 ? TEA[2] : TEA[1]));
    return (l) => {
      // gold rim lines
      for (let x = 11; x <= 47; x++) if (body(x, 13) && !body(x, 12)) l.set(x, 13, GOLD[1]);
      l.hline(13, 45, 14, GOLD[1]);
      l.hline(14, 44, 15, GOLD[2]);
      l.hline(22, 36, 25, GOLD[1]);
      // tiny pink roses with leaves
      for (const [x, y] of [[18, 19], [29, 21], [40, 18]]) {
        l.plot([[x, y, PINK[1]], [x + 1, y, PINK[2]], [x, y + 1, PINK[2]], [x + 1, y + 1, PINK[1]], [x - 1, y, PINK[0]], [x, y - 1, PINK[0]]]);
        l.plot([[x - 2, y + 1, LEAF[1]], [x + 2, y + 1, LEAF[2]]]);
      }
      // highlight on the tea, steam curls on the left
      l.hline(20, 23, 9, '#ffd8a8');
      l.plot([[13, 7, '#ffffff'], [12, 6, '#ffffff'], [12, 5, '#ffffff'], [13, 4, '#ffffff'], [13, 3, '#ffffff'], [12, 2, '#ffffff']]);
      l.set(14, 22, CHINA[0]);
    };
  }),
  /** Cherry-tree branch in bloom: reddish bark, lenticels, pink blossoms. */
  cherry: sprite((L) => {
    const b = polygon([[0, 12], [20, 12], [40, 13], [58, 12], [63, 11], [63, 14], [44, 17], [22, 18], [0, 19]]);
    shade(L, b, BARK);
    const twig = polygon([[45, 13], [53, 5], [55, 6], [48, 14]]);
    shade(L, twig, BARK);
    const twig2 = polygon([[10, 17], [5, 24], [7, 25], [13, 17]]);
    shade(L, twig2, BARK);
    for (const [x, y, a] of [[58, 8, 0.6], [16, 21, 0.5], [3, 9, -0.4]]) {
      const lf = ellipse(x, y, 3.2, 1.6, a);
      L.fillTone(lf, LEAF, ellipseTone(x, y, 3.2, 1.6, a));
    }
    for (const [x, y, r] of [[54, 4, 3.2], [61, 8, 2.6], [6, 9, 3], [5, 25, 3], [12, 23, 2.4], [30, 21, 2.8], [47, 20, 2.6]]) {
      blossom(L, x, y, r, SAKURA, '#e8507a');
    }
    return (l) => {
      // lenticels: short pale dashes along the bark
      for (const [x, y] of [[4, 15], [13, 16], [27, 15], [36, 16], [51, 14], [59, 12]]) l.hline(x, x + 1, y, '#d8a898');
      for (const [x, y] of [[8, 17], [20, 17], [44, 15]]) l.set(x, y, BARK[2]);
      // stamens and a few falling petals
      for (const [x, y] of [[54, 4], [6, 9], [5, 25], [30, 21]]) l.plot([[x - 1, y - 1, '#ffd84f'], [x + 1, y - 1, '#ffd84f']]);
      l.plot([[22, 26, SAKURA[1]], [40, 27, SAKURA[1]], [36, 4, SAKURA[0]]]);
    };
  }),
};

// ---------------------------------------------------------------------------
// Planter (24x32, origin (12,31)): one tag per stage / plant.
// ---------------------------------------------------------------------------

export const PLANTER_TAGS = ['empty', 'seeded', 'sprout', 'bud', 'sunflower', 'teasel', 'holly', 'elder'];

function planterBox(L) {
  const box = rectTest(1, 19, 22, 13);
  L.fill(box, (x, y) => {
    if (x === 1 || x === 22) return x === 1 ? WOOD[0] : WOOD[2];
    if (y === 19) return WOOD[0];
    if (y === 31) return WOOD[2];
    return y === 23 || y === 27 ? WOOD[2] : WOOD[1];
  });
  const soil = ellipse(12, 19.2, 10.5, 1.8);
  L.fill(and(soil, (x, y) => y <= 19), SOIL[1], soil.box);
}

function planterDetails(l, tag) {
  // plank grain, corner nails, a little heart carved in the middle
  for (const [x, y] of [[5, 21], [17, 25], [8, 29]]) l.hline(x, x + 2, y, WOOD[0]);
  l.plot([[3, 21, K], [20, 21, K], [3, 29, K], [20, 29, K]]);
  l.plot([[10, 24], [11, 24], [13, 24], [14, 24], [10, 25], [11, 25], [12, 25], [13, 25], [14, 25], [11, 26], [12, 26], [13, 26]], '#e8807a');
  l.plot([[10, 24, '#ffb0a0'], [12, 26, '#b8504a'], [13, 26, '#b8504a']]);
  if (tag === 'empty' || tag === 'seeded') l.plot([[6, 18, SOIL[0]], [15, 18, SOIL[0]], [10, 19, SOIL[2]]]);
}

function stem(L, x, y0, y1, c = LEAF[2]) {
  L.vline(x, y0, y1, c);
}

function leaf(L, x, y, rx, ry, a, ramp = LEAF) {
  L.fillTone(ellipse(x, y, rx, ry, a), ramp, ellipseTone(x, y, rx, ry, a));
}

const PLANT = {
  empty() {},
  seeded(L) {
    // fresh soil mound + the empty packet pinned on a little stick
    L.fill(ellipse(12, 18.6, 7, 1.6), SOIL[0]);
    L.vline(16, 9, 18, WOOD[1]);
    const pk = rectTest(13, 4, 7, 7);
    L.fill(pk, (x, y) => (y === 4 ? '#f2c83c' : x === 13 ? KRAFT[0] : x === 19 ? KRAFT[2] : KRAFT[1]));
    return (l) => {
      l.plot([[15, 7, LEAF[1]], [16, 6, LEAF[0]], [17, 7, LEAF[1]], [16, 8, LEAF[2]]]);
      l.plot([[8, 18, SOIL[2]], [11, 17, SOIL[2]]]);
    };
  },
  sprout(L) {
    stem(L, 12, 13, 18);
    leaf(L, 9.6, 12.6, 2.6, 1.3, 0.35);
    leaf(L, 14.4, 11.8, 2.6, 1.3, -0.35);
  },
  bud(L) {
    stem(L, 12, 7, 18);
    leaf(L, 8.6, 15, 3.4, 1.5, 0.45);
    leaf(L, 15.4, 12.5, 3.4, 1.5, -0.45);
    ball(L, 12, 5.5, 2.2, 3, LEAF);
    return (l) => l.plot([[11, 3, PINK[1]], [12, 2, PINK[0]], [13, 3, PINK[1]]]);
  },
  sunflower(L) {
    stem(L, 12, 9, 18);
    stem(L, 11, 12, 18, LEAF[1]);
    leaf(L, 7.4, 15, 4, 1.8, 0.4);
    leaf(L, 16.6, 12.6, 4, 1.8, -0.4);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const px = 12 + Math.cos(a) * 4.6;
      const py = 5.5 + Math.sin(a) * 4.2;
      L.fillTone(ellipse(px, py, 2.2, 1.3, a), SUN, () => (py < 5 || px < 11 ? 0 : 1));
    }
    ball(L, 12, 5.5, 3, 2.8, ['#a0683a', '#6a4024', '#3e2414']);
    return (l) => {
      l.plot([[11, 4, '#c08a50'], [13, 6, '#3e2414'], [11, 6, '#3e2414'], [13, 4, '#3e2414']]);
      l.plot([[19, 5, SUN[2]], [5, 6, SUN[1]]]);
    };
  },
  teasel(L) {
    stem(L, 9, 6, 18);
    stem(L, 15, 9, 18);
    leaf(L, 6, 15, 3.6, 1.3, 0.3, DARK_LEAF);
    leaf(L, 18, 14, 3.6, 1.3, -0.3, DARK_LEAF);
    for (const [x, y] of [[9, 4.5], [15, 7.5]]) {
      const head = ellipse(x, y, 2.2, 3.4);
      L.fill(head, (px, py) => (Math.abs(py + 0.5 - y) < 1 ? LILAC[1] : (px + py) % 2 ? '#b8a068' : '#8a7444'));
    }
    return (l) => {
      // spiny bracts curling up around each head
      l.plot([[6, 6, DARK_LEAF[1]], [12, 6, DARK_LEAF[1]], [12, 9, DARK_LEAF[1]], [18, 9, DARK_LEAF[1]]]);
      l.plot([[8, 1, '#d8c890'], [14, 4, '#d8c890'], [8, 4, LILAC[0]], [14, 7, LILAC[0]]]);
    };
  },
  holly(L) {
    const bush = or(ellipse(12, 12, 8.5, 6.5), ellipse(7, 15, 5, 3.6), ellipse(17, 15, 5, 3.6));
    L.fill(bush, (x, y) => {
      const v = (x * 7 + y * 11) % 9;
      if (y < 9 || (x < 8 && y < 13)) return v < 3 ? DARK_LEAF[0] : DARK_LEAF[1];
      return v < 2 ? DARK_LEAF[0] : v < 6 ? DARK_LEAF[1] : DARK_LEAF[2];
    }, [0, 4, 24, 20]);
    return (l) => {
      // spiky leaf tips poking out of the outline
      l.plot([[4, 9, DARK_LEAF[1]], [12, 4, DARK_LEAF[1]], [20, 9, DARK_LEAF[1]], [8, 5, DARK_LEAF[0]], [17, 6, DARK_LEAF[1]]]);
      for (const [x, y] of [[9, 9], [14, 11], [11, 14], [17, 14], [6, 13]]) {
        l.plot([[x, y, RED[1]], [x + 1, y, RED[2]], [x, y + 1, RED[2]], [x + 1, y + 1, RED[2]]]);
        l.set(x, y, '#ff9a9a');
      }
    };
  },
  elder(L) {
    L.line(12, 18, 12, 8, '#8a4a3a');
    L.line(12, 12, 6, 6, '#8a4a3a');
    L.line(12, 11, 18, 5, '#8a4a3a');
    for (const [x, y, a] of [[7, 13, 0.5], [17, 12, -0.5], [9, 9, 0.9], [16, 8, -0.9], [13, 15, 0.2]]) leaf(L, x, y, 2.8, 1.2, a);
    for (const [cx, cy] of [[6, 4.5], [18, 3.5], [12, 6]]) {
      L.fill(ellipse(cx, cy, 3.4, 2.2), (x, y) => ((x + y) % 2 ? ELDER[1] : y < cy ? ELDER[0] : ELDER[2]));
    }
    return (l) => l.plot([[5, 3, '#b89ad8'], [17, 2, '#b89ad8'], [11, 5, '#b89ad8']]);
  },
};

export const paintPlanter = sprite((L, { tag }) => {
  const plant = PLANT[tag] || PLANT.empty;
  const post = plant(L);
  planterBox(L);
  return (l) => {
    planterDetails(l, tag);
    if (typeof post === 'function') post(l);
  };
});

// ---------------------------------------------------------------------------
// Birdhouse (24x32, origin (12,31)): planks → box with roof → finished.
// ---------------------------------------------------------------------------

export const BIRDHOUSE_TAGS = ['planks', 'roof', 'done'];

export const paintBirdhouse = sprite((L, { tag }) => {
  if (tag === 'planks') {
    // planks leaning against the trunk, a small pile on the ground, a hammer
    for (const [x0, x1] of [[3, 9], [8, 13], [12, 18]]) {
      const p = polygon([[x0, 31], [x0 + 3, 31], [x1 + 3, 4 + x0 / 2], [x1, 4 + x0 / 2]]);
      L.fill(p, (x, y) => (p(x - 1, y) ? (p(x + 1, y) ? FRESH[1] : FRESH[2]) : FRESH[0]));
    }
    shade(L, rectTest(13, 27, 10, 2), FRESH);
    shade(L, rectTest(14, 29, 9, 2), FRESH);
    return (l) => {
      l.plot([[6, 20, FRESH[2]], [11, 14, FRESH[2]], [15, 22, FRESH[2]], [16, 27, K], [21, 29, K]]);
      l.line(2, 30, 6, 26, '#8a5a3a');
      l.plot([[5, 25, '#8a8e9a'], [6, 25, '#5a5e6a'], [7, 26, '#5a5e6a']]);
    };
  }
  const done = tag === 'done';
  const wood = done ? ['#a8dcd0', '#6cb4a8', '#3e8078'] : FRESH;
  const roof = done ? ROOF : FRESH;
  shade(L, rectTest(10, 24, 4, 8), WOOD);
  const box = rectTest(4, 9, 16, 16);
  L.fill(box, (x, y) => (x === 4 ? wood[0] : x === 19 || y === 24 ? wood[2] : wood[1]));
  const r = polygon([[0, 11], [12, 1], [24, 11], [21, 12], [12, 4.5], [3, 12]]);
  L.fill(r, (x, y) => (x < 12 ? (r(x, y + 1) ? roof[0] : roof[1]) : r(x, y + 1) ? roof[1] : roof[2]));
  L.fill(polygon([[3.5, 11.5], [12, 4.5], [20.5, 11.5]]), wood[1]);
  if (done) {
    L.fill(ellipse(12, 15, 2.6, 2.6), '#2e1d26');
    shade(L, rectTest(10, 20, 4, 1), WOOD);
  }
  return (l) => {
    if (done) {
      l.plot([[11, 14, '#5a3a3a'], [10, 15, '#5a3a3a']]);
      // a little painted flower and heart
      l.plot([[7, 21, '#ffd84f'], [6, 21, '#ffffff'], [8, 21, '#ffffff'], [7, 20, '#ffffff'], [7, 22, '#ffffff']]);
      l.plot([[16, 20, '#f06a8a'], [17, 20, '#f06a8a'], [16, 21, '#c8405e']]);
      l.plot([[12, 1, roof[0]], [11, 2, roof[0]]]);
    } else {
      // raw box: plank seams and nails
      l.hline(5, 18, 14, FRESH[2]);
      l.hline(5, 18, 19, FRESH[2]);
      l.plot([[6, 10, K], [17, 10, K], [6, 23, K], [17, 23, K]]);
      l.plot([[12, 6, FRESH[2]]]);
    }
  };
});

// ---------------------------------------------------------------------------
// Seed packets (16x16): same kraft packet, colour band + plant picture.
// ---------------------------------------------------------------------------

const PACKETS = {
  sunflower: { band: SUN, pic(l) {
    l.plot([[7, 7, SUN[1]], [8, 7, SUN[1]], [6, 8, SUN[1]], [9, 8, SUN[1]], [6, 9, SUN[1]], [9, 9, SUN[1]], [7, 10, SUN[1]], [8, 10, SUN[1]]]);
    l.plot([[7, 8, '#6a4024'], [8, 8, '#6a4024'], [7, 9, '#6a4024'], [8, 9, '#3e2414'], [5, 8, SUN[0]], [10, 9, SUN[2]]]);
    l.plot([[7, 11, LEAF[2]], [7, 12, LEAF[2]], [6, 12, LEAF[1]]]);
  } },
  teasel: { band: LILAC, pic(l) {
    l.plot([[7, 7, '#b8a068'], [8, 7, '#8a7444'], [7, 8, LILAC[1]], [8, 8, LILAC[1]], [7, 9, '#b8a068'], [8, 9, '#8a7444'], [7, 10, '#8a7444']]);
    l.plot([[6, 8, DARK_LEAF[1]], [9, 8, DARK_LEAF[1]], [7, 11, DARK_LEAF[2]], [7, 12, DARK_LEAF[2]]]);
  } },
  holly: { band: RED, pic(l) {
    l.plot([[5, 9, DARK_LEAF[1]], [6, 8, DARK_LEAF[1]], [6, 10, DARK_LEAF[2]], [10, 9, DARK_LEAF[1]], [9, 8, DARK_LEAF[0]], [9, 10, DARK_LEAF[2]], [7, 11, DARK_LEAF[1]]]);
    l.plot([[7, 8, '#ff9a9a'], [8, 8, RED[1]], [7, 9, RED[1]], [8, 9, RED[2]]]);
  } },
  elder: { band: ELDER, pic(l) {
    l.plot([[6, 8, ELDER[0]], [8, 8, ELDER[1]], [7, 9, ELDER[1]], [9, 9, ELDER[0]], [6, 10, ELDER[2]], [8, 10, ELDER[1]], [10, 8, ELDER[2]]]);
    l.plot([[5, 7, '#fffbe8'], [10, 11, LEAF[1]], [7, 11, '#8a4a3a'], [7, 12, '#8a4a3a']]);
  } },
};

export const SEED_IDS = Object.keys(PACKETS);

export const paintSeed = Object.fromEntries(SEED_IDS.map((id) => [id, sprite((L) => {
  const { band, pic } = PACKETS[id];
  const pk = polygon([[2.5, 2.5], [13.5, 2.5], [13.5, 15], [2.5, 15]]);
  L.fill(pk, (x, y) => {
    if (y <= 4) return y === 2 && x % 2 ? undefined : band[y === 4 ? 2 : 1];
    return x === 2 ? KRAFT[0] : x === 13 || y === 14 ? KRAFT[2] : KRAFT[1];
  });
  // picture window
  L.fill(rectTest(4, 6, 8, 7), (x, y) => (y === 6 || x === 4 ? '#fffbf0' : '#f4ecd8'));
  return (l) => {
    l.hline(4, 11, 13, KRAFT[2]);
    l.plot([[3, 3, band[0]], [5, 3, band[0]]]);
    pic(l);
  };
})]));
