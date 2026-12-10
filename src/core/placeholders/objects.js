/**
 * Placeholder painters of props, perches, foods, accessories, treasures and
 * mini-game objects. Small sprites: filled shapes with 3-tone shading (light
 * top-left), then a 1-px warm outline, then details.
 * Accessories (16x16): the middle of the bottom edge (8,15) sits on the anchor.
 */
import { Raster, ellipse, polygon, rectTest, and, or, ellipseTone, bevelTone } from '../raster.js';
import { KEY_RAMPS } from '../pixels.js';

const K = '#2e1d26';
const k = '#6b4344';
const W = '#fff6e6';
const WHITE = ['#ffffff', '#fff6e6', '#c8d2ea'];
const WOOD = ['#d9a066', '#a0663d', '#66402c'];
const STRAW = ['#f6e2b0', '#ecd29b', '#c4a060'];
const STONE = ['#e2dad6', '#c3b8b5', '#8c8088'];
const WATER = ['#a6e0f0', '#4a95d1', '#2c5f99'];
const LEAF = ['#b5dc63', '#6cb04a', '#3a7d44'];
const GOLD = ['#fff2a8', '#e8c040', '#a8801c'];
const RED = ['#ff8a8a', '#e04848', '#a02a32'];
const PINK = ['#ffd0dc', '#f29ab2', '#c0607e'];
const BLUE = ['#b8d4ff', '#6f9be8', '#3f62ad'];
const ORANGE = ['#ffb060', '#f08a2c', '#b85a1a'];
const BROWN = ['#e0a060', '#b8743a', '#7a4a22'];
const SILVER = ['#f4f6fa', '#b8bcc8', '#7a7e8a'];
const G = '#00000040';

/** Wraps a drawing function into a frame painter: fill → outline → details. */
function sprite(fn, { outline = true } = {}) {
  return (r, info) => {
    const L = new Raster(r.width, r.height);
    const post = fn(L, info);
    if (outline) L.outline(K);
    if (typeof post === 'function') post(L);
    r.blit(L);
  };
}

function shade(L, test, ramp, tone) {
  L.fillTone(test, ramp, tone || bevelTone(test));
}

function ball(L, cx, cy, rx, ry, ramp, angle = 0) {
  const e = ellipse(cx, cy, rx, ry, angle);
  L.fillTone(e, ramp, ellipseTone(cx, cy, rx, ry, angle));
  return e;
}

function heartTest(cx, cy, s) {
  return or(
    ellipse(cx - s * 0.5, cy - s * 0.25, s * 0.55, s * 0.55),
    ellipse(cx + s * 0.5, cy - s * 0.25, s * 0.55, s * 0.55),
    polygon([[cx - s * 1.05, cy - s * 0.1], [cx + s * 1.05, cy - s * 0.1], [cx, cy + s * 1.05]]),
  );
}

function star(cx, cy, ro, ri, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 ? ri : ro;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return polygon(pts);
}

// ---------------------------------------------------------------------------
// Egg (24x24): idle 1, wobble 4@90, crack 2@250, hatch 5@110
// ---------------------------------------------------------------------------

const EGG = ['#f4fbff', '#cfe6ee', '#8fb4c4'];
const SPECK = '#a87a5a';
const CHICK = ['#fffbe0', '#fff0a0', '#d8c060'];

function eggShape(L, lean, top = true, bottom = true) {
  const test = (x, y) => {
    const sx = x - lean * Math.max(0, (16 - y) / 10);
    const inside = ellipse(12, 13.5, 6.5, 8.5)(Math.round(sx), y);
    if (!inside) return false;
    if (!top && y < 12) return false;
    if (!bottom && y >= 12) return false;
    return true;
  };
  test.box = [2, 3, 22, 23];
  L.fillTone(test, EGG, (x, y) => ellipseTone(12 + lean * 0.4, 13.5, 6.5, 8.5)(x, y));
  for (const [x, y] of [[10, 9], [14, 12], [9, 15], [15, 17], [12, 19], [11, 12]]) {
    const sx = x + Math.round(lean * Math.max(0, (16 - y) / 10));
    if (test(sx, y)) L.set(sx, y, SPECK);
  }
}

function crackLine(L, n) {
  const pts = [[6, 12], [8, 11], [9, 13], [11, 11], [13, 13], [15, 11], [17, 13], [18, 12]];
  for (let i = 0; i < Math.min(n, pts.length - 1); i++) L.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], k);
}

function chickHead(L, y, eyesOpen, beakOpen) {
  const head = ellipse(12, y, 4.5, 4);
  L.fillTone(head, CHICK, ellipseTone(12, y, 4.5, 4));
  L.plot([[12, Math.floor(y - 4)], [11, Math.floor(y - 5)], [13, Math.floor(y - 5)]], CHICK[1]);
  return () => {
    const ey = Math.floor(y) - 1;
    if (eyesOpen) {
      L.plot([[10, ey, '#1e1422'], [14, ey, '#1e1422']]);
    } else {
      L.plot([[9, ey, '#1e1422'], [10, ey, '#1e1422'], [14, ey, '#1e1422'], [15, ey, '#1e1422']]);
    }
    L.plot([[12, ey + 1, '#f29e3b'], [13, ey + 1, '#f29e3b']]);
    if (beakOpen) L.plot([[12, ey + 2, '#b45f2b'], [13, ey + 2, '#c8505e']]);
  };
}

export const paintEgg = sprite((L, { tag, i }) => {
  if (tag === 'wobble') {
    eggShape(L, [-1.5, 0, 1.5, 0][i]);
  } else if (tag === 'crack') {
    eggShape(L, 0);
    return (l) => crackLine(l, i === 0 ? 3 : 7);
  } else if (tag === 'hatch') {
    if (i === 0) {
      eggShape(L, 0);
      return (l) => crackLine(l, 7);
    }
    const lift = [0, 2, 5, 7, 8][i];
    eggShape(L, 0, false, true);
    let post = null;
    if (i >= 2) post = chickHead(L, 12 - (i - 2) * 1.2, i >= 3, i === 4);
    if (i <= 3) {
      const capY = 7 - lift;
      const cap = and(ellipse(12 - (i === 1 ? 0 : 1), capY + 6.5, 6.5, 8.5), (x, y) => y < capY + 6 && y >= 0);
      cap.box = [2, 0, 22, 12];
      L.fillTone(cap, EGG, ellipseTone(12, capY + 6.5, 6.5, 8.5));
    }
    return (l) => {
      for (let x = 6; x <= 18; x += 2) l.set(x, 12, k);
      if (post) post();
    };
  } else {
    eggShape(L, 0);
  }
  return null;
});

// ---------------------------------------------------------------------------
// Perches (64x32). origin = top surface point where the bird's feet go.
// ---------------------------------------------------------------------------

export const PERCH_ORIGINS = { branch: { x: 32, y: 13 }, log: { x: 32, y: 11 }, ring: { x: 32, y: 28 }, swing: { x: 32, y: 26 } };

export const paintPerch = {
  branch: sprite((L) => {
    const b = polygon([[0, 12], [20, 12], [40, 13], [58, 12], [63, 12], [63, 15], [44, 17], [22, 18], [0, 19]]);
    shade(L, b, WOOD);
    const twig = polygon([[44, 13], [52, 6], [54, 7], [47, 14]]);
    shade(L, twig, WOOD);
    for (const [x, y, a] of [[54, 5, -0.6], [60, 9, 0.5], [12, 22, 0.7], [6, 9, -0.4], [28, 21, 0.3]]) {
      const lf = ellipse(x, y, 3.8, 2, a);
      L.fillTone(lf, LEAF, ellipseTone(x, y, 3.8, 2, a));
    }
    return (l) => {
      for (let x = 4; x < 60; x += 9) l.set(x, 15 + (x % 2), WOOD[2]);
      l.plot([[56, 6, LEAF[2]], [59, 9, LEAF[2]]]);
    };
  }),
  log: sprite((L) => {
    const body = rectTest(6, 11, 54, 17);
    shade(L, body, WOOD, (x, y) => (y < 13 ? 0 : y > 25 ? 2 : 1));
    const end = ellipse(6.5, 19.5, 4.5, 8.5);
    L.fill(end, (x, y) => (Math.round(Math.hypot((x - 6) / 1, (y - 19) / 1.9)) % 2 ? STRAW[1] : WOOD[0]));
    const moss = and(or(ellipse(26, 11, 14, 3.5), ellipse(46, 12, 9, 3)), (x, y) => y < 14);
    L.fillTone(moss, LEAF, ellipseTone(30, 10, 20, 4));
    return (l) => {
      for (let x = 14; x < 58; x += 7) l.vline(x, 16, 24, WOOD[2]);
      l.plot([[6, 19, WOOD[2]], [7, 19, WOOD[2]]]);
    };
  }),
  ring: sprite((L) => {
    const ring = and(ellipse(32, 16, 14, 13), (x, y) => !ellipse(32, 16, 11.5, 10.5)(x, y));
    ring.box = [16, 1, 48, 31];
    L.fill(ring, (x, y) => ((x + y) % 4 < 2 ? STRAW[0] : STRAW[2]));
    L.vline(32, 0, 3, STRAW[2]);
    L.vline(31, 0, 3, STRAW[1]);
    return (l) => l.plot([[30, 4, '#e04848'], [31, 4, '#e04848'], [32, 4, '#e04848'], [33, 4, '#a02a32']]);
  }),
  swing: sprite((L) => {
    const seat = rectTest(14, 26, 36, 4);
    shade(L, seat, WOOD, (x, y) => (y === 26 ? 0 : y === 29 ? 2 : 1));
    return (l) => {
      l.vline(17, 0, 25, STRAW[2]);
      l.vline(46, 0, 25, STRAW[2]);
      for (let y = 1; y < 25; y += 3) { l.set(17, y, STRAW[0]); l.set(46, y, STRAW[0]); }
    };
  }),
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export const paintNest = sprite((L, { tag, i }) => {
  const bowl = and(ellipse(16, 15, 14, 7.5), (x, y) => y >= 11);
  bowl.box = [1, 10, 31, 23];
  L.fillTone(bowl, STRAW, ellipseTone(16, 13, 14, 8));
  const rim = ellipse(16, 12, 14, 3.6);
  L.fillTone(rim, [STRAW[0], WOOD[0], WOOD[1]], ellipseTone(16, 11.5, 14, 3.6));
  const hollow = ellipse(16, 12, 10.5, 2.4);
  L.fill(hollow, WOOD[2]);
  return (l) => {
    for (let n = 0; n < 9; n++) {
      const x = 4 + n * 3;
      l.line(x, 15, x + 3, 20, n % 2 ? WOOD[1] : WOOD[0]);
    }
    for (const x of [3, 8, 24, 29]) l.set(x, 12, WOOD[2]);
    l.plot([[2, 11, WOOD[1]], [29, 10, WOOD[1]], [30, 10, WOOD[2]]]);
    if (tag === 'full') {
      l.fill(ellipse(16, 11.5, 6, 1.6), STRAW[0]);
      l.plot([[13, 11, GOLD[1]], [14, 11, GOLD[0]], [18, 11, '#9cb4f0'], [19, 12, WOOD[0]], [16, 11, GOLD[1]]]);
      const sx = i === 0 ? 20 : 11;
      const sy = i === 0 ? 7 : 8;
      l.plot([[sx, sy, '#ffffff'], [sx - 1, sy, GOLD[0]], [sx + 1, sy, GOLD[0]], [sx, sy - 1, GOLD[0]], [sx, sy + 1, GOLD[0]]]);
      if (i === 1) l.plot([[22, 5, '#ffffff'], [6, 9, GOLD[0]]]);
    }
  };
});

export const paintBath = sprite((L, { i }) => {
  const base = polygon([[14, 15], [26, 15], [28, 22], [12, 22]]);
  shade(L, base, STONE);
  const basin = and(ellipse(20, 11, 18.5, 8), (x, y) => y <= 16);
  basin.box = [0, 2, 40, 18];
  L.fillTone(basin, STONE, ellipseTone(20, 9, 18.5, 8));
  L.fill(ellipse(20, 9.5, 15, 4), WATER[1]);
  L.fill(ellipse(20, 9, 13.5, 3), (x, y) => (y < 8 ? WATER[0] : WATER[1]));
  return (l) => {
    const off = i === 0 ? 0 : 4;
    l.hline(10 + off, 15 + off, 9, '#ffffff');
    l.hline(22 - off, 25 - off, 11, WATER[0]);
    l.hline(5, 34, 6, STONE[0]);
    l.hline(4, 35, 13, STONE[2]);
  };
});

export const paintFeeder = sprite((L, { tag }) => {
  shade(L, rectTest(11, 16, 3, 16), WOOD);
  shade(L, rectTest(3, 13, 18, 4), WOOD, (x, y) => (y === 13 ? 0 : y === 16 ? 2 : 1));
  shade(L, rectTest(4, 7, 2, 6), WOOD);
  shade(L, rectTest(18, 7, 2, 6), WOOD);
  const roof = polygon([[0, 8], [12, 0], [24, 8]]);
  L.fillTone(roof, ['#e07a5a', '#b8503a', '#7a2e24'], (x, y) => (x < 12 ? (y === 7 ? 1 : 0) : y === 7 ? 2 : 1));
  if (tag === 'full') {
    const pile = ellipse(11.5, 13, 7, 2.5);
    L.fill(and(pile, (x, y) => y < 13), STRAW[1], pile.box);
  }
  return (l) => {
    if (tag === 'full') l.plot([[8, 12, WOOD[2]], [11, 11, WOOD[1]], [14, 12, '#3a302c'], [10, 12, '#3a302c'], [16, 12, WOOD[1]]]);
    l.hline(1, 22, 8, WOOD[2]);
  };
});

export const paintFeather = sprite((L) => {
  const f = ellipse(8.5, 10, 2.6, 5.6, 0.35);
  L.fillTone(f, ['#fff6f8', '#f6c4d4', '#c88aa0'], ellipseTone(8.5, 10, 2.6, 5.6, 0.35));
  return (l) => {
    l.vline(7, 0, 4, k);
    l.line(7, 5, 10, 15, '#c88aa0');
    l.set(10, 15, k);
  };
});

export const paintPumpkin = sprite((L) => {
  const body = ellipse(12, 15.5, 10, 7.5);
  L.fillTone(body, ORANGE, ellipseTone(12, 15.5, 10, 7.5));
  shade(L, rectTest(11, 4, 3, 5), WOOD);
  const lf = ellipse(17, 7, 3.5, 1.8, -0.4);
  L.fillTone(lf, LEAF, ellipseTone(17, 7, 3.5, 1.8, -0.4));
  return (l) => {
    for (const x of [7, 12, 17]) for (let y = 10; y < 22; y++) if (body(x, y) && (y + x) % 5 !== 0) l.set(x, y, ORANGE[2]);
  };
});

// ---------------------------------------------------------------------------
// Foods (16x16)
// ---------------------------------------------------------------------------

export const paintItem = {
  seedmix: sprite((L) => {
    const bowl = and(ellipse(8, 10, 7, 4.5), (x, y) => y >= 10);
    bowl.box = [0, 9, 16, 15];
    shade(L, bowl, WOOD, ellipseTone(8, 9, 7, 5));
    L.fillTone(ellipse(8, 9.5, 6.5, 2.6), STRAW, ellipseTone(8, 9, 6.5, 2.6));
    return (l) => l.plot([[5, 9, '#3a302c'], [9, 8, WOOD[2]], [11, 10, '#3a302c'], [7, 10, WOOD[1]], [10, 9, '#f4ecd8'], [6, 8, '#f4ecd8']]);
  }),
  apple: sprite((L) => {
    const apple = ellipse(7.5, 9.5, 5.6, 5.2);
    const cut = (x, y) => x >= 8 && y <= 9;
    L.fill(and(apple, (x, y) => !cut(x, y)), (x, y) => RED[ellipseTone(7.5, 9.5, 5.6, 5.2)(x, y)], apple.box);
    L.fill(and(apple, cut), (x, y) => (!apple(x + 1, y) || !apple(x, y - 1) ? RED[1] : x === 8 || y === 9 ? '#f4e0b0' : '#fff4d8'), apple.box);
    L.plot([[7, 3], [7, 4]], BROWN[2]);
    const leaf = ellipse(10, 3.5, 2.4, 1.2, -0.4);
    L.fillTone(leaf, LEAF, ellipseTone(10, 3.5, 2.4, 1.2, -0.4));
    return (l) => l.plot([[10, 7, BROWN[2]], [11, 8, BROWN[2]], [4, 7, '#ffffff']]);
  }),
  sunflower: sprite((L) => {
    L.fill(star(8, 8, 7.4, 4.6, 10), (x, y) => (x + y < 14 ? '#fff09a' : '#f2cf3c'));
    L.fillTone(ellipse(8, 8, 3.8, 3.8), [BROWN[1], BROWN[2], '#4a2e1a'], ellipseTone(8, 8, 3.8, 3.8));
    return (l) => l.plot([[7, 7, STRAW[0]], [9, 8, STRAW[1]], [7, 9, STRAW[1]]]);
  }),
  raspberry: sprite((L) => {
    const b = ellipse(8, 9.5, 5, 5.5);
    L.fillTone(b, ['#ff8a9a', '#e0405a', '#a02a40'], ellipseTone(8, 9.5, 5, 5.5));
    L.fill(and(b, (x, y) => (x + y * 2) % 4 === 0), '#ffb0bc', b.box);
    L.fill(star(8, 4, 3.4, 1.4, 5), LEAF[1]);
    return (l) => l.plot([[8, 1, LEAF[2]], [8, 2, LEAF[2]]]);
  }),
  suet: sprite((L) => {
    const b = ball(L, 8, 9.5, 5.5, 5.5, ['#fff6dc', '#ecdcb0', '#c0aa78']);
    L.fill(and(b, (x, y) => (x * 3 + y * 5) % 7 === 0), BROWN[1], b.box);
    L.fill(and(b, (x, y) => (x * 5 + y * 3) % 11 === 0), '#3a302c', b.box);
    L.fill(and(b, (x, y) => (x + y) % 4 === 0 || (x - y + 16) % 4 === 0), LEAF[1], b.box);
    return (l) => l.vline(8, 0, 3, k);
  }),
  cookie: sprite((L) => {
    const s = star(8, 8.5, 7.2, 3.6, 5);
    L.fillTone(s, ['#e8a868', '#c07a3a', '#8a4e22'], bevelTone(s));
    const icing = star(8, 8.5, 4.4, 2.2, 5);
    L.fill(icing, (x, y) => (y < 8 ? '#ffffff' : W));
    return (l) => l.plot([[8, 8, '#c07a3a'], [6, 10, '#e8a868']]);
  }),
  cake: sprite((L) => {
    const body = rectTest(3, 7, 10, 7);
    L.fill(body, (x, y) => {
      const side = x >= 11;
      if (y <= 8) return side ? PINK[1] : PINK[0];
      if (y === 11) return side ? RED[2] : RED[1];
      return side ? STRAW[2] : STRAW[1];
    });
    L.vline(8, 2, 6, '#a184d8');
    return (l) => {
      l.plot([[8, 0, '#ffd84f'], [8, 1, '#f29e3b'], [5, 6, RED[1]], [11, 6, RED[1]]]);
      l.hline(3, 12, 9, PINK[1]);
    };
  }),
};

// ---------------------------------------------------------------------------
// Accessories (16x16) — bottom-centre (8,15) on the anchor
// ---------------------------------------------------------------------------

export const paintAccessory = {
  // head
  fluff: sprite((L) => {
    L.plot([[8, 15], [8, 14], [7, 13], [7, 12], [8, 11], [9, 12], [10, 14], [11, 13], [11, 12], [6, 14], [5, 13], [5, 12]], '#fff0a0');
    L.plot([[8, 10], [12, 11], [4, 11]], '#fffbe0');
    return (l) => l.plot([[8, 14, '#d8c060'], [7, 13, '#d8c060'], [11, 13, '#d8c060']]);
  }),
  acorn: sprite((L) => {
    const cap = and(ellipse(8, 14, 6, 5), (x, y) => y <= 14);
    cap.box = [1, 8, 15, 15];
    L.fill(cap, (x, y) => ((x + y) % 3 === 0 ? WOOD[2] : (x - y + 30) % 3 === 0 ? WOOD[0] : WOOD[1]));
    shade(L, rectTest(10, 14, 5, 1), WOOD);
    shade(L, rectTest(8, 7, 2, 2), WOOD);
    return null;
  }),
  straw: sprite((L) => {
    const brim = ellipse(8, 14, 7.6, 1.6);
    L.fill(brim, (x, y) => (y >= 14 ? STRAW[2] : STRAW[0]));
    const crown = and(ellipse(8, 12, 4.2, 4), (x, y) => y <= 13);
    crown.box = [3, 7, 13, 14];
    L.fillTone(crown, STRAW, ellipseTone(8, 12, 4.2, 4));
    return (l) => l.hline(4, 12, 12, '#e0503c');
  }),
  wool: sprite((L) => {
    const dome = and(ellipse(8, 14, 5.6, 6), (x, y) => y <= 14);
    dome.box = [2, 7, 14, 15];
    L.fill(dome, (x, y) => (y >= 13 ? (x % 2 ? '#a83a3a' : '#c84a4a') : Math.floor(y / 2) % 2 ? '#fff6e6' : '#e05a5a'));
    ball(L, 8, 6.5, 2.4, 2.2, WHITE);
    return null;
  }),
  beret: sprite((L) => {
    const disk = ellipse(8, 13, 6.8, 2.6, -0.15);
    L.fillTone(disk, ['#9a8ae0', '#5a4aa0', '#3a2e70'], ellipseTone(8, 13, 6.8, 2.6, -0.15));
    L.plot([[7, 10], [7, 9]], '#5a4aa0');
    return null;
  }),
  bow: sprite((L) => {
    const l1 = polygon([[2, 9], [8, 12], [2, 15]]);
    const l2 = polygon([[14, 9], [8, 12], [14, 15]]);
    L.fillTone(l1, PINK, bevelTone(l1));
    L.fillTone(l2, PINK, bevelTone(l2));
    L.rect(7, 11, 2, 3, PINK[2]);
    return (l) => l.plot([[7, 11, PINK[1]]]);
  }),
  daisies: sprite((L) => {
    for (const x of [2, 6, 10, 14]) {
      const y = 13 - (x === 6 || x === 10 ? 1 : 0);
      L.plot([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], '#ffffff');
      L.set(x, y, '#ffd84f');
    }
    L.plot([[4, 14], [8, 14], [12, 14]], LEAF[1]);
    return (l) => l.plot([[2, 13, '#ffd84f'], [6, 12, '#ffd84f'], [10, 12, '#ffd84f'], [14, 13, '#ffd84f']]);
  }),
  holly: sprite((L) => {
    for (const [x, a] of [[4, 0.4], [12, -0.4]]) {
      const lf = ellipse(x, 13, 4, 1.8, a);
      L.fillTone(lf, ['#6cb04a', '#2f7a3c', '#1e4e2c'], ellipseTone(x, 13, 4, 1.8, a));
    }
    return (l) => l.plot([[7, 11, '#e03a3a'], [9, 11, '#e03a3a'], [8, 12, '#a02a2a'], [7, 10, '#ff8a8a']]);
  }),
  pumpkin: sprite((L) => {
    const b = ellipse(8, 11.5, 6.2, 4.5);
    L.fillTone(b, ORANGE, ellipseTone(8, 11.5, 6.2, 4.5));
    shade(L, rectTest(7, 5, 2, 3), WOOD);
    return (l) => { l.vline(5, 9, 14, ORANGE[2]); l.vline(10, 9, 14, ORANGE[2]); };
  }),
  party: sprite((L) => {
    const cone = polygon([[8, 3], [2.5, 15.5], [13.5, 15.5]]);
    L.fill(cone, (x, y) => (Math.floor((y + x * 0.5) / 3) % 3 === 0 ? '#ffd84f' : Math.floor((y + x * 0.5) / 3) % 3 === 1 ? '#f7a1bf' : '#a184d8'));
    ball(L, 8, 2.5, 1.8, 1.8, WHITE);
    return null;
  }),
  // neck
  berries: sprite((L) => {
    for (let x = 2; x <= 14; x++) {
      const y = Math.round(10 + 3 * (1 - ((x - 8) / 6) ** 2));
      L.set(x, y, k);
      if (x % 2 === 0) {
        L.set(x, y + 1, '#e04848');
        L.set(x, y, '#ff8a8a');
      }
    }
    return null;
  }, { outline: false }),
  bowtie: sprite((L) => {
    const a = polygon([[2, 9.5], [8, 12], [2, 15.5]]);
    const b = polygon([[14, 9.5], [8, 12], [14, 15.5]]);
    L.fillTone(a, RED, bevelTone(a));
    L.fillTone(b, RED, bevelTone(b));
    L.rect(7, 11, 2, 3, RED[2]);
    return null;
  }),
  polka: sprite((L) => {
    const band = rectTest(1, 9, 14, 3);
    const tri = polygon([[4, 11], [12, 11], [8, 16]]);
    L.fill(or(band, tri), (x, y) => ((x + y * 3) % 4 === 0 ? '#ffffff' : y === 9 ? BLUE[0] : BLUE[1]), [0, 8, 16, 16]);
    return null;
  }),
  scarf: sprite((L) => {
    const band = rectTest(1, 9, 14, 4);
    const tail = rectTest(3, 12, 3, 4);
    L.fill(or(band, tail), (x, y) => (y === 9 ? '#ff8a8a' : (x + (y > 12 ? 0 : 1)) % 4 === 0 ? '#fff6e6' : y === 12 && x > 5 ? '#a83a3a' : '#e05a5a'), [0, 8, 16, 16]);
    return (l) => l.plot([[3, 15, '#fff6e6'], [5, 15, '#fff6e6']]);
  }),
  bell: sprite((L) => {
    L.hline(2, 14, 10, '#e04848');
    L.hline(2, 14, 11, '#a02a32');
    const b = ellipse(8, 13.5, 2.8, 2.6);
    L.fillTone(b, GOLD, ellipseTone(8, 13.5, 2.8, 2.6));
    return (l) => l.set(8, 15, k);
  }),
  heart: sprite((L) => {
    L.hline(2, 14, 10, '#e04848');
    L.fillTone(heartTest(8, 12.6, 2.3), RED, bevelTone(heartTest(8, 12.6, 2.3)));
    return (l) => l.set(7, 12, '#ffd0d0');
  }),
  binoculars: sprite((L) => {
    shade(L, rectTest(3, 10, 4, 6), ['#6a6470', '#3a3440', '#221e28']);
    shade(L, rectTest(9, 10, 4, 6), ['#6a6470', '#3a3440', '#221e28']);
    L.rect(7, 11, 2, 2, '#3a3440');
    return (l) => {
      l.plot([[4, 15, BLUE[0]], [10, 15, BLUE[0]]]);
      l.line(3, 9, 1, 5, '#a0663d');
      l.line(12, 9, 14, 5, '#a0663d');
    };
  }),
  medal: sprite((L) => {
    L.fill(polygon([[5, 6], [8, 11], [11, 6], [9.5, 6], [8, 9], [6.5, 6]]), (x) => (x < 8 ? '#5f86e8' : '#e04848'));
    const d = ellipse(8, 13, 2.8, 2.8);
    L.fillTone(d, GOLD, ellipseTone(8, 13, 2.8, 2.8));
    return (l) => l.plot([[8, 12, '#fff2a8'], [7, 13, '#fff2a8'], [9, 13, '#fff2a8'], [8, 14, '#a8801c']]);
  }),
};

// ---------------------------------------------------------------------------
// Treasures (16x16)
// ---------------------------------------------------------------------------

export const TREASURE_IDS = ['pebble', 'acorn', 'shell', 'twig', 'button', 'marble', 'ribbon', 'jayfeather', 'thimble', 'seaglass', 'clover', 'key'];

export const paintTreasure = {
  pebble: sprite((L) => {
    ball(L, 8, 10, 5.5, 4, STONE);
    return (l) => l.plot([[6, 8, '#ffffff'], [7, 8, STONE[0]]]);
  }),
  acorn: sprite((L) => {
    ball(L, 8, 10.5, 3.6, 4.2, BROWN);
    const cap = and(ellipse(8, 7.5, 4.5, 3), (x, y) => y <= 7);
    cap.box = [2, 3, 14, 9];
    L.fill(cap, (x, y) => ((x + y) % 2 ? WOOD[1] : WOOD[2]));
    L.plot([[8, 3], [8, 4]], WOOD[2]);
    return (l) => l.plot([[6, 9, '#ffffff'], [6, 10, BROWN[0]]]);
  }),
  shell: sprite((L) => {
    const s = ball(L, 8, 9, 5.5, 5, ['#f4d8a8', '#d8a868', '#9a6a3a']);
    L.fill(ellipse(12, 12.5, 2, 1.6), '#7a4a22');
    return (l) => {
      const pts = [[8, 9], [9, 9], [9, 10], [8, 11], [7, 11], [6, 10], [6, 8], [7, 6], [9, 6], [11, 7], [12, 9]];
      for (let i = 0; i < pts.length - 1; i++) l.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#9a6a3a');
      if (s(5, 6)) l.set(5, 6, '#fff4d8');
    };
  }),
  twig: sprite((L) => {
    L.line(4, 14, 8, 8, WOOD[1]);
    L.line(5, 14, 9, 8, WOOD[1]);
    L.line(8, 8, 6, 2, WOOD[1]);
    L.line(9, 8, 13, 3, WOOD[1]);
    L.line(9, 7, 7, 2, WOOD[0]);
    return (l) => l.plot([[13, 2, LEAF[1]], [14, 2, LEAF[0]], [6, 1, LEAF[1]]]);
  }),
  button: sprite((L) => {
    ball(L, 8, 8.5, 5.2, 5.2, ['#ffffff', '#f0dce8', '#c0a8c0']);
    return (l) => l.plot([[7, 7, '#a088a0'], [9, 7, '#a088a0'], [7, 9, '#a088a0'], [9, 9, '#a088a0'], [5, 6, '#ffffff']]);
  }),
  marble: sprite((L) => {
    const m = ball(L, 8, 8.5, 4.6, 4.6, ['#c8f0ff', '#5ab4e8', '#2a6aa8']);
    L.fill(and(m, (x, y) => Math.abs(y - 8 - (x - 8) * 0.6) < 0.8), '#ffcc3a', m.box);
    return (l) => l.plot([[6, 6, '#ffffff'], [7, 6, '#ffffff']]);
  }),
  ribbon: sprite((L) => {
    const a = polygon([[2, 4], [8, 7], [2, 10]]);
    const b = polygon([[14, 4], [8, 7], [14, 10]]);
    L.fillTone(a, RED, bevelTone(a));
    L.fillTone(b, RED, bevelTone(b));
    L.line(7, 8, 4, 14, RED[1]);
    L.line(9, 8, 12, 14, RED[1]);
    L.rect(7, 6, 2, 2, RED[2]);
    return null;
  }),
  jayfeather: sprite((L) => {
    const f = ellipse(8, 8, 2.6, 6.5, 0.6);
    L.fill(f, (x, y) => {
      const t = Math.floor((x * 0.55 + y * 0.85) / 1.6) % 3;
      return t === 0 ? '#5a96f0' : t === 1 ? '#1e2a5a' : '#ffffff';
    });
    return (l) => l.line(4, 14, 12, 2, '#3a3440');
  }),
  thimble: sprite((L) => {
    const t = polygon([[5, 5], [11, 5], [12.5, 14], [3.5, 14]]);
    L.fillTone(t, SILVER, (x, y) => (x < 6 ? 0 : x > 10 ? 2 : 1));
    L.fill(ellipse(8, 5, 3, 1.4), SILVER[0]);
    return (l) => {
      for (let y = 7; y < 13; y += 2) for (let x = 5 + (y % 4 ? 1 : 0); x < 12; x += 2) if (t(x, y)) l.set(x, y, SILVER[2]);
      l.hline(4, 12, 13, SILVER[2]);
    };
  }),
  seaglass: sprite((L) => {
    const g = polygon([[4, 7], [9, 3], [13, 6], [12, 12], [6, 13], [3, 11]]);
    L.fillTone(g, ['#e0fbf4', '#9ce0d0', '#5aa898'], bevelTone(g));
    return (l) => l.plot([[6, 7, '#ffffff'], [7, 6, '#e0fbf4'], [9, 9, '#e0fbf4']]);
  }),
  clover: sprite((L) => {
    for (const [x, y] of [[5.5, 5.5], [10.5, 5.5], [5.5, 10], [10.5, 10]]) {
      const lf = ellipse(x, y, 2.8, 2.6);
      L.fillTone(lf, LEAF, ellipseTone(x, y, 2.8, 2.6));
    }
    return (l) => {
      l.line(8, 8, 12, 15, LEAF[2]);
      l.plot([[8, 7, LEAF[2]], [7, 8, LEAF[2]], [9, 8, LEAF[2]]]);
    };
  }),
  key: sprite((L) => {
    const ring = and(ellipse(5, 5.5, 3.4, 3.4), (x, y) => !ellipse(5, 5.5, 1.5, 1.5)(x, y));
    ring.box = [0, 0, 10, 10];
    L.fillTone(ring, GOLD, bevelTone(ring));
    L.line(7, 8, 13, 14, GOLD[1]);
    L.line(8, 8, 14, 14, GOLD[1]);
    L.plot([[11, 13], [12, 12], [13, 11], [10, 14]], GOLD[2]);
    return (l) => l.set(3, 3, GOLD[0]);
  }),
};

// ---------------------------------------------------------------------------
// Mini-game objects
// ---------------------------------------------------------------------------

export const paintMg = {
  raspberry: sprite((L) => {
    const b = ellipse(6, 7, 4, 4.3);
    L.fillTone(b, ['#ff8a9a', '#e0405a', '#a02a40'], ellipseTone(6, 7, 4, 4.3));
    L.fill(and(b, (x, y) => (x + y * 2) % 4 === 0), '#ffb0bc', b.box);
    return (l) => l.plot([[5, 2, LEAF[1]], [6, 2, LEAF[1]], [7, 2, LEAF[1]], [6, 1, LEAF[2]]]);
  }),
  blueberry: sprite((L) => {
    ball(L, 6, 6.5, 4.4, 4.2, ['#9ab4f0', '#4a64c0', '#2a3a80']);
    return (l) => l.plot([[5, 3, '#1e2a5a'], [7, 3, '#1e2a5a'], [6, 4, '#1e2a5a'], [4, 5, '#d0dcff']]);
  }),
  goldseed: sprite((L) => {
    ball(L, 6, 6.5, 2.8, 4, GOLD, 0.35);
    return (l) => l.plot([[1, 2, '#ffffff'], [10, 3, '#fff2a8'], [9, 10, '#ffffff'], [5, 4, '#ffffff']]);
  }),
  leaf: sprite((L) => {
    const lf = ellipse(6, 6, 2.8, 5, 0.7);
    L.fillTone(lf, ['#c8e870', '#8cc040', '#5a8a2a'], ellipseTone(6, 6, 2.8, 5, 0.7));
    return (l) => l.line(3, 9, 9, 3, '#5a8a2a');
  }),
  pinecone: sprite((L) => {
    const c = ellipse(6, 6.5, 3.6, 5);
    L.fill(c, (x, y) => ((x + y) % 2 === 0 ? (x < 6 ? '#d09060' : '#9a6038') : '#6a3e22'));
    return null;
  }),
};

const KA = KEY_RAMPS.accent;

/** mg.flower (32x32): petals in accent key colours (recoloured x4), off/on. */
export const paintFlower = sprite((L, { tag }) => {
  const on = tag === 'on';
  L.vline(16, 16, 31, LEAF[2]);
  L.vline(15, 18, 31, LEAF[1]);
  for (const [x, y, a] of [[11, 24, 0.5], [21, 27, -0.5]]) {
    const lf = ellipse(x, y, 4.5, 2, a);
    L.fillTone(lf, LEAF, ellipseTone(x, y, 4.5, 2, a));
  }
  const pr = on ? 6 : 5.2;
  const ramp = on ? [KA[0], KA[0], KA[1]] : [KA[1], KA[1], KA[2]];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const px = 16 + Math.cos(a) * pr;
    const py = 12 + Math.sin(a) * pr;
    const pet = ellipse(px, py, on ? 4.6 : 4, on ? 3.4 : 3, a);
    L.fillTone(pet, ramp, ellipseTone(px, py, on ? 4.6 : 4, on ? 3.4 : 3, a));
  }
  L.fillTone(ellipse(16, 12, 3, 3), ['#fff09a', '#f2cf3c', '#b8901c'], ellipseTone(16, 12, 3, 3));
  return (l) => {
    if (on) l.plot([[4, 4, '#ffffff'], [27, 6, '#ffffff'], [26, 20, '#ffffff'], [5, 19, '#fff2a8'], [16, 0, '#fff2a8'], [15, 11, '#ffffff']]);
  };
});

/** mg.pot (32x32): upside-down terracotta pot, closed / lifted. */
export const paintPot = sprite((L, { tag }) => {
  const lift = tag === 'lifted' ? 7 : 0;
  const TERRA = ['#f0a070', '#c86a3c', '#8a4424'];
  const body = polygon([[9, 6 - lift], [23, 6 - lift], [26, 24 - lift], [6, 24 - lift]]);
  L.fillTone(body, TERRA, (x, y) => (x < 10 ? 0 : x > 22 ? 2 : 1));
  const rim = rectTest(4, 23 - lift, 24, 6);
  L.fillTone(rim, TERRA, (x, y) => (y === 23 - lift ? 0 : x > 25 || y === 28 - lift ? 2 : 1));
  return (l) => {
    l.hline(10, 22, 7 - lift, TERRA[0]);
    l.set(16, 9 - lift, TERRA[2]);
    if (lift) for (let x = 6; x < 27; x++) { l.set(x, 30, G); if (x > 8 && x < 24) l.set(x, 31, G); }
  };
});
