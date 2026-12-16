/**
 * Placeholder painters of particles (fx.*) and canvas UI sprites (ui.*).
 * Tiny sprites are hand-placed character grids for crisp, readable shapes.
 */
import { Raster, ellipse, polygon, rectTest, and, or, ellipseTone, bevelTone } from '../raster.js';

const K = '#2e1d26';
const E = '#1e1422';

function sprite(fn, { outline = true } = {}) {
  return (r, info) => {
    const L = new Raster(r.width, r.height);
    const post = fn(L, info);
    if (outline) L.outline(K);
    if (typeof post === 'function') post(L);
    r.blit(L);
  };
}

const gridSprite = (rows, pal) => (r) => r.grid(rows, pal);

// ---------------------------------------------------------------------------
// fx (8x8, 6x6, 4x4, 16x8, 180x24)
// ---------------------------------------------------------------------------

export const paintFx = {
  heart: gridSprite([
    '.KK.KK..',
    'KhaKaaK.',
    'KaaaaaK.',
    'KaaaabK.',
    '.KaabK..',
    '..KbK...',
    '...K....',
    '........',
  ], { K, h: '#ffd0dc', a: '#f0506e', b: '#b8304e' }),
  note: gridSprite([
    '...KK...',
    '...KLK..',
    '...K.LK.',
    '...K..K.',
    '...K....',
    '.KKK....',
    'KLLK....',
    '.KK.....',
  ], { K, L: '#a184d8' }),
  zzz: gridSprite([
    '....bbb.',
    '.....b..',
    '....bbb.',
    'aaaaa...',
    '...a....',
    '..a.....',
    '.a......',
    'aaaaa...',
  ], { a: '#6f9be8', b: '#b8d4ff' }),
  // v1.2: 2 frames, `golden` (leaf stage before russet) and `russet` (GDD §4.9, Particles)
  leaf: (r, { tag } = {}) => r.grid([
    '......K.',
    '...KKK..',
    '..KoOK..',
    '.KoOOK..',
    '.KOOUK..',
    '.KOUK...',
    'K.KK....',
    '........',
  ], tag === 'russet' ? { K, o: '#f2a452', O: '#d06a30', U: '#96402a' } : { K, o: '#f6d66a', O: '#dca83e', U: '#a6772a' }),
  petal: gridSprite([
    '........',
    '...pp...',
    '..pPPp..',
    '..PPPd..',
    '...Pd...',
    '........',
    '........',
    '........',
  ], { p: '#ffe0ea', P: '#f7a1bf', d: '#d8708e' }),
  sparkle: (r, { i }) => {
    const rows = [
      ['........', '........', '...y....', '..yWy...', '...y....', '........', '........', '........'],
      ['...y....', '...y....', '..yWy...', 'yyWWWyy.', '..yWy...', '...y....', '...y....', '........'],
      ['........', '.y...y..', '...W....', '..W.W...', '...W....', '.y...y..', '........', '........'],
    ][i] || [];
    r.grid(rows, { y: '#ffd84f', W: '#ffffff' });
  },
  drop: gridSprite(['.a..', 'aAa.', 'AAN.', '.N..'], { a: '#a6e0f0', A: '#4a95d1', N: '#2c5f99' }),
  snow: gridSprite(['.W..', 'WwW.', '.W..', '....'], { W: '#ffffff', w: '#c8d2ea' }),
  firefly: gridSprite(['.y..', 'yYy.', '.y..', '....'], { y: '#fff8b0', Y: '#ffd84f' }),
  // v1.1: soap bubble of the bubble bath (6x6, hollow, iridescent rim)
  bubble: gridSprite([
    '.bbbb.',
    'bW..lb',
    'b....l',
    'b....l',
    'bl..ll',
    '.llll.',
  ], { b: '#9ad6f0', l: '#b49ce0', W: '#ffffff' }),
  star: gridSprite([
    '............W...',
    '...........WYW..',
    '.......ooyyYWYW.',
    '..ccooyyy..WYW..',
    'cc..........W...',
    '................',
    '................',
    '................',
  ], { W: '#ffffff', Y: '#ffd84f', y: '#fff2a8', o: '#ffe0b0', c: '#c8d2ea' }),
  garland: (r, { i }) => {
    const bulbs = [['#ff7a7a', '#a02a32'], ['#ffe066', '#a8801c'], ['#8ab4ff', '#2a4a9a'], ['#9ae07a', '#2a7a3c']];
    let n = 0;
    for (let seg = 0; seg < 5; seg++) {
      const x0 = seg * 36;
      for (let x = 0; x < 36; x++) {
        const t = x / 35;
        const y = Math.round(3 + 10 * 4 * t * (1 - t));
        r.set(x0 + x, y, '#24513f');
        if (x % 9 === 4) {
          const [lit, dim] = bulbs[n % 4];
          const on = (n + i) % 2 === 0;
          r.set(x0 + x, y + 1, '#3a3440');
          r.set(x0 + x, y + 2, on ? lit : dim);
          r.set(x0 + x - 1, y + 3, on ? lit : dim);
          r.set(x0 + x, y + 3, on ? '#ffffff' : dim);
          r.set(x0 + x + 1, y + 3, on ? lit : dim);
          r.set(x0 + x, y + 4, on ? lit : dim);
          if (on) { r.set(x0 + x - 1, y + 5, lit); r.set(x0 + x + 1, y + 5, lit); }
          n++;
        }
      }
      r.plot([[x0, 2, '#3a7d44'], [x0 + 1, 1, '#6cb04a'], [x0 - 1, 1, '#6cb04a'], [x0, 3, '#e04848']]);
    }
  },
};

// ---------------------------------------------------------------------------
// ui (12x12, 16x16)
// ---------------------------------------------------------------------------

export const paintUiSeed = sprite((L) => {
  const s = ellipse(6, 6.5, 2.8, 5, 0.4);
  L.fill(s, (x, y) => (Math.abs(x - 6 - (y - 6.5) * -0.42) < 0.7 ? '#f4ecd8' : x + y < 11 ? '#7a6a60' : '#4a3e38'));
  return (l) => l.set(5, 3, '#ffffff');
});

export const paintUiHeart = gridSprite([
  '............',
  '..KKK..KKK..',
  '.KhhaKKaaaK.',
  'KhhaaaaaaabK',
  'KhaaaaaaaabK',
  'KaaaaaaaabbK',
  '.KaaaaaaabK.',
  '..KaaaaabK..',
  '...KaaabK...',
  '....KabK....',
  '.....KK.....',
  '............',
], { K, h: '#ffd0dc', a: '#f0506e', b: '#b8304e' });

const MOODS = { radiant: '#ffd84f', content: '#b5dc63', grumpy: '#f2b06a', sulky: '#9cb4d8' };
export const UI_MOOD_TAGS = ['radiant', 'content', 'grumpy', 'sulky'];

export const paintUiMood = sprite((L, { tag }) => {
  const c = MOODS[tag] || MOODS.content;
  const face = ellipse(6, 6, 5.2, 5.2);
  L.fillTone(face, ['#ffffff', c, c], ellipseTone(6, 6, 5.2, 5.2, 0, { light: 0.25, shadow: 0.0001 }));
  return (l) => {
    if (tag === 'radiant') {
      l.plot([[3, 4], [4, 3], [5, 4], [7, 4], [8, 3], [9, 4], [3, 7], [4, 8], [5, 9], [6, 9], [7, 9], [8, 8], [9, 7]], E);
      l.plot([[5, 8, '#c8505e'], [6, 8, '#c8505e'], [7, 8, '#c8505e'], [2, 6, '#f7a1bf'], [10, 6, '#f7a1bf']]);
    } else if (tag === 'content') {
      l.plot([[4, 4], [8, 4], [4, 5], [8, 5], [4, 8], [5, 9], [6, 9], [7, 9], [8, 8]], E);
    } else if (tag === 'grumpy') {
      l.plot([[3, 3], [4, 4], [9, 3], [8, 4], [4, 5], [8, 5], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8]], E);
    } else {
      l.plot([[4, 4], [8, 4], [4, 5], [8, 5], [4, 9], [5, 8], [6, 8], [7, 8], [8, 9]], E);
      l.plot([[3, 6, '#6f9be8'], [3, 7, '#6f9be8']]);
    }
  };
});

export const paintUiBubble = sprite((L) => {
  const cloud = or(ellipse(9, 7, 6.6, 5.6), ellipse(5.5, 8, 3.5, 3.2), ellipse(12.5, 8, 3.2, 3));
  L.fill(cloud, (x, y) => (!cloud(x, y + 2) ? '#c8d2ea' : '#ffffff'));
  L.fill(ellipse(3, 13.5, 1.5, 1.3), '#ffffff');
  L.set(1, 15, '#ffffff');
  return null;
});

export const UI_ICON_TAGS = ['care', 'play', 'walk', 'style', 'shop', 'book'];

export const paintUiIcons = sprite((L, { tag }) => {
  switch (tag) {
    case 'care': {
      const bowl = and(ellipse(8, 10, 6.5, 4.5), (x, y) => y >= 10);
      bowl.box = [0, 9, 16, 15];
      L.fillTone(bowl, ['#d9a066', '#a0663d', '#66402c'], ellipseTone(8, 9, 6.5, 5));
      L.fill(ellipse(8, 9.6, 6, 2.3), (x, y) => ((x + y) % 3 ? '#ecd29b' : '#a0663d'));
      const h = or(ellipse(6.5, 3.5, 1.6, 1.6), ellipse(9.5, 3.5, 1.6, 1.6), polygon([[4.5, 4], [11.5, 4], [8, 7.5]]));
      L.fill(h, (x, y) => (y < 4 && x < 8 ? '#ffd0dc' : '#f0506e'));
      return null;
    }
    case 'play': {
      L.line(3, 14, 8, 9, '#a0663d');
      const f = ellipse(10.5, 5.5, 2.6, 5, 0.75);
      L.fillTone(f, ['#ffffff', '#f6c4d4', '#c88aa0'], ellipseTone(10.5, 5.5, 2.6, 5, 0.75));
      return (l) => l.line(8, 9, 13, 2, '#c88aa0');
    }
    case 'walk': {
      L.fill(rectTest(7, 6, 2, 9), (x) => (x === 7 ? '#d9a066' : '#66402c'));
      const board = polygon([[2, 3], [11, 3], [14, 5.5], [11, 8], [2, 8]]);
      L.fillTone(board, ['#f0c088', '#d9a066', '#a0663d'], bevelTone(board));
      return (l) => {
        l.hline(4, 10, 5, '#a0663d');
        l.plot([[3, 15, '#6cb04a'], [4, 14, '#b5dc63'], [11, 15, '#6cb04a'], [12, 14, '#b5dc63'], [13, 15, '#6cb04a']]);
      };
    }
    case 'style': {
      const pal = and(ellipse(8, 8.5, 6.8, 5.6, -0.2), (x, y) => !ellipse(10.5, 11, 1.6, 1.4)(x, y));
      pal.box = [0, 1, 16, 16];
      L.fillTone(pal, ['#f0c088', '#d9a066', '#a0663d'], ellipseTone(8, 8.5, 6.8, 5.6, -0.2));
      return (l) => l.plot([
        [4, 7, '#e04848'], [5, 7, '#e04848'], [6, 5, '#ffd84f'], [7, 5, '#ffd84f'],
        [9, 5, '#5f86e8'], [10, 5, '#5f86e8'], [11, 7, '#6cb04a'], [12, 7, '#6cb04a'], [5, 10, '#f7a1bf'], [6, 10, '#f7a1bf'],
      ]);
    }
    case 'shop': {
      const awning = rectTest(1, 2, 14, 4);
      L.fill(awning, (x) => (Math.floor((x - 1) / 2) % 2 ? '#fff6e6' : '#e05a5a'));
      for (let x = 1; x < 15; x += 2) L.set(x, 6, Math.floor((x - 1) / 2) % 2 ? '#fff6e6' : '#e05a5a');
      L.fill(rectTest(2, 7, 12, 7), (x, y) => (y === 9 ? '#a0663d' : x === 2 ? '#f0c088' : x === 13 ? '#a0663d' : '#d9a066'));
      return (l) => l.plot([[6, 8, '#4a3e38'], [7, 8, '#f4ecd8'], [9, 8, '#e04848'], [10, 8, '#e04848']]);
    }
    case 'book':
    default: {
      L.fill(rectTest(3, 2, 10, 12), (x, y) => (x === 3 ? '#2f7a3c' : x >= 12 ? '#fff6e6' : y === 2 ? '#8cc86a' : '#5fa24c'));
      return (l) => {
        l.vline(12, 3, 13, '#c8d2ea');
        l.plot([[7, 6, '#fff6e6'], [8, 6, '#fff6e6'], [6, 7, '#fff6e6'], [7, 7, '#fff6e6'], [8, 7, '#fff6e6'], [9, 7, '#ffd84f'], [7, 8, '#fff6e6'], [8, 8, '#fff6e6'], [6, 9, '#fff6e6']]);
      };
    }
  }
});
