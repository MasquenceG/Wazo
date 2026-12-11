/**
 * Placeholder painters of the v1.1 small objects: the 10 treasures of the
 * 2nd shelf, the 3 supplies (feast, bubbles, crepe), the cherry of the
 * "Averse" mode and the cards of the pairs game.
 */
import { Raster, ellipse, polygon, rectTest, and, or, ellipseTone, bevelTone } from '../raster.js';
import { K, WOOD, STRAW, STONE, LEAF, GOLD, RED, PINK, BLUE, SILVER, sprite, shade, ball } from './common.js';

const HAZEL = ['#d8a070', '#a86a3c', '#6a4024'];
const AUTUMN = ['#fff09a', '#f2b83c', '#b87420'];
const AMBER = ['#ffe08a', '#f0a030', '#a8601c'];
const EGG = ['#d8f4f8', '#9ad4e4', '#5a9ab0'];
const OWL = ['#f0dcc0', '#c8a070', '#8a6040'];
const CHERRY = ['#ff8a8a', '#d02838', '#8a1424'];
const CREPE = ['#fff0b8', '#f0c870', '#c08a40'];
const GLASS = ['#f4fcff', '#d0eef8', '#9ccce0'];

// ---------------------------------------------------------------------------
// Treasures (16x16)
// ---------------------------------------------------------------------------

export const TREASURE_IDS_V11 = ['hazelnut', 'leaf', 'bead', 'bottlecap', 'eggshell', 'ammonite', 'amber', 'compass', 'owlfeather', 'snowglobe'];

export const paintTreasureV11 = {
  hazelnut: sprite((L) => {
    const nut = ball(L, 8, 9.5, 4.8, 4.6, HAZEL);
    L.fill(and(nut, (x, y) => y >= 12), (x) => (x < 7 ? '#e8c8a0' : '#c8a070'), nut.box);
    return (l) => {
      // the squirrel's hole, and the pale base
      l.plot([[9, 7, K], [10, 7, K], [9, 8, K], [10, 8, '#3a2418'], [11, 7, HAZEL[2]]]);
      l.plot([[6, 6, '#ffffff'], [6, 7, HAZEL[0]], [8, 4, WOOD[2]], [8, 3, WOOD[2]]]);
    };
  }),
  leaf: sprite((L) => {
    const lf = or(ellipse(8, 8, 4.6, 5.8, 0.6), ellipse(5, 7, 2.6, 2.4), ellipse(11, 9.5, 2.6, 2.4));
    L.fillTone(lf, AUTUMN, bevelTone(lf));
    return (l) => {
      l.line(4, 13, 11, 4, AUTUMN[2]);
      l.plot([[3, 14, WOOD[1]], [7, 8, AUTUMN[2]], [6, 7, AUTUMN[2]], [9, 7, AUTUMN[2]], [10, 8, AUTUMN[2]]]);
      l.plot([[6, 4, '#ffffff'], [12, 2, '#fff2a8']]);
    };
  }),
  bead: sprite((L) => {
    const b = ball(L, 8, 8, 4.4, 4, WOOD);
    return (l) => {
      l.plot([[7, 8, K], [8, 8, K]]);
      l.plot([[6, 5, '#ffffff'], [5, 6, WOOD[0]]]);
      // red thread going through
      l.line(1, 12, 6, 9, RED[1]);
      l.line(10, 8, 14, 3, RED[1]);
      l.plot([[14, 2, RED[2]], [1, 13, RED[2]]]);
      if (b(11, 10)) l.set(11, 10, WOOD[2]);
    };
  }),
  bottlecap: sprite((L) => {
    const cap = ellipse(8, 8.5, 5.6, 5.4);
    L.fill(cap, (x, y) => {
      const a = Math.atan2(y + 0.5 - 8.5, x + 0.5 - 8);
      const r = Math.hypot(x + 0.5 - 8, y + 0.5 - 8.5);
      const tooth = Math.abs(Math.round((a * 7) / Math.PI)) % 2;
      if (r > 4.9 && tooth) return undefined; // notches of the crimped edge
      if (r > 3.9) return tooth ? SILVER[2] : SILVER[1];
      return x + y < 15 ? SILVER[0] : SILVER[1];
    });
    return (l) => {
      l.plot([[6, 6, '#ffffff'], [7, 6, '#ffffff'], [6, 7, '#ffffff']]);
      l.plot([[9, 9, '#e04848'], [10, 9, '#e04848'], [9, 10, '#a02a32']]);
    };
  }),
  eggshell: sprite((L) => {
    const shell = and(ellipse(8, 9, 5.4, 6.2), (x, y) => y >= 7 + ((x * 5) % 3) - (x > 10 ? 1 : 0));
    shell.box = [1, 2, 15, 16];
    L.fillTone(shell, EGG, ellipseTone(8, 9, 5.4, 6.2));
    L.fill(and(ellipse(8, 8.5, 4.2, 2), (x, y) => y >= 8), '#f4fcff', [3, 6, 13, 11]);
    return (l) => l.plot([[5, 11, '#3a5a6a'], [9, 12, '#3a5a6a'], [11, 10, '#3a5a6a'], [7, 13, '#3a5a6a'], [4, 9, '#ffffff']]);
  }),
  ammonite: sprite((L) => {
    const body = ellipse(8, 8.5, 5.8, 5.6);
    L.fillTone(body, STONE, ellipseTone(8, 8.5, 5.8, 5.6));
    return (l) => {
      // the spiral, from the centre outwards
      let px = 8;
      let py = 8;
      for (let t = 0; t < 4.2 * Math.PI; t += 0.25) {
        const r = 0.35 * t;
        const x = Math.round(8 + Math.cos(t) * r);
        const y = Math.round(8.5 + Math.sin(t) * r * 0.95);
        if ((x !== px || y !== py) && body(x, y)) l.set(x, y, STONE[2]);
        px = x;
        py = y;
      }
      l.plot([[5, 5, '#ffffff'], [8, 8, '#a89c98']]);
    };
  }),
  amber: sprite((L) => {
    const drop = or(ellipse(8, 10, 4.6, 4.4), polygon([[4.5, 8.5], [8, 2.5], [11.5, 8.5]]));
    L.fillTone(drop, AMBER, (x, y) => (ellipseTone(8, 10, 4.6, 4.4)(x, y) === 2 ? 2 : y < 7 || x < 7 ? 0 : 1));
    return (l) => {
      // a tiny insect trapped inside
      l.plot([[8, 10, '#6a3a1c'], [9, 10, '#6a3a1c'], [7, 9, '#c88a3c'], [10, 9, '#c88a3c']]);
      l.plot([[6, 6, '#ffffff'], [6, 7, '#fff6d0'], [7, 4, '#fff6d0']]);
    };
  }),
  compass: sprite((L) => {
    shade(L, rectTest(7, 1, 2, 2), GOLD);
    const cs = ellipse(8, 9, 5.8, 5.8);
    L.fillTone(cs, GOLD, ellipseTone(8, 9, 5.8, 5.8));
    L.fill(ellipse(8, 9, 4.2, 4.2), (x, y) => (x + y < 16 ? '#fffdf6' : '#ecdcc0'));
    return (l) => {
      l.plot([[8, 6, RED[1]], [8, 7, RED[1]], [7, 7, RED[2]], [8, 8, '#3a3440']]);
      l.plot([[8, 10, BLUE[1]], [8, 11, BLUE[2]], [9, 10, BLUE[2]]]);
      l.plot([[5, 9, '#c8b090'], [11, 9, '#c8b090']]);
      l.plot([[5, 5, '#ffffff'], [8, 1, GOLD[0]]]);
    };
  }),
  owlfeather: sprite((L) => {
    const f = ellipse(8.5, 7.5, 3, 6.5, 0.45);
    L.fill(f, (x, y) => {
      const band = Math.floor((x * 0.45 + y * 0.9) / 1.7) % 3;
      if (x - 8.5 > (y - 7.5) * 0.48 + 0.6) return band === 1 ? OWL[2] : OWL[1];
      return band === 1 ? OWL[2] : band === 2 ? OWL[1] : OWL[0];
    });
    return (l) => {
      l.line(4, 15, 12, 1, '#6a4a34');
      l.plot([[4, 15, K], [12, 1, OWL[0]]]);
      // soft downy base
      l.plot([[5, 12, '#fff6e6'], [6, 13, '#fff6e6'], [4, 13, OWL[0]]]);
    };
  }),
  snowglobe: sprite((L) => {
    const base = polygon([[3, 12], [13, 12], [14, 15.5], [2, 15.5]]);
    L.fillTone(base, WOOD, bevelTone(base));
    const g = ellipse(8, 7, 5.4, 5.4);
    L.fill(g, (x, y) => (y >= 10 ? '#ffffff' : x + y < 11 ? GLASS[0] : GLASS[1]));
    // the tiny apple tree inside
    L.fill(ellipse(8, 6, 2.4, 2), (x, y) => (y < 6 ? LEAF[0] : LEAF[1]));
    L.vline(8, 8, 9, WOOD[1]);
    return (l) => {
      l.plot([[7, 6, RED[1]], [9, 5, RED[1]]]);
      l.plot([[4, 5, '#ffffff'], [11, 4, '#ffffff'], [10, 8, '#ffffff'], [5, 8, '#ffffff'], [6, 3, '#ffffff'], [12, 7, GLASS[2]]]);
      l.plot([[4, 4, '#ffffff'], [4, 3, GLASS[0]]]);
      l.hline(4, 12, 13, WOOD[0]);
      l.plot([[7, 14, GOLD[1]], [8, 14, GOLD[1]], [9, 14, GOLD[2]]]);
    };
  }),
};

// ---------------------------------------------------------------------------
// Supplies (16x16)
// ---------------------------------------------------------------------------

export const paintItemV11 = {
  /** Bird feast: round seed cake on a string, berries, a red bow. */
  feast: sprite((L) => {
    const cake = ellipse(8, 9.5, 5.6, 5.2);
    L.fill(cake, (x, y) => {
      const v = (x * 7 + y * 5) % 6;
      if (v === 0) return '#3a302c';
      if (v === 3) return WOOD[0];
      return x + y < 15 ? STRAW[0] : y > 12 || x > 11 ? STRAW[2] : STRAW[1];
    });
    const lp = polygon([[3.5, 1.5], [8, 4], [3.5, 6.5]]);
    const rp = polygon([[12.5, 1.5], [8, 4], [12.5, 6.5]]);
    L.fillTone(lp, RED, bevelTone(lp));
    L.fillTone(rp, RED, bevelTone(rp));
    return (l) => {
      l.plot([[7, 3, RED[2]], [8, 3, RED[2]], [7, 4, RED[1]], [8, 4, RED[2]]]);
      for (const [x, y] of [[5, 9], [10, 11], [8, 13]]) l.plot([[x, y, '#e04060'], [x + 1, y, '#a02a40']]);
      l.plot([[11, 8, '#4a64c0'], [6, 12, '#4a64c0'], [5, 7, '#ffffff']]);
    };
  }),
  /** Bubble bath: pink bottle with a cork, bubbles escaping. */
  bubbles: sprite((L) => {
    const bottle = or(ellipse(7, 11, 4.4, 4.2), rectTest(5, 3, 4, 6));
    L.fill(bottle, (x, y) => {
      if (y >= 9 && y <= 10 && x >= 3 && x <= 11) return '#fffdf6'; // label
      if (y < 9 && y >= 5) return x < 7 ? '#fff0f8' : '#e8d0e4'; // glass neck
      return x < 6 && y < 12 ? PINK[0] : x > 8 || y > 13 ? PINK[2] : PINK[1];
    });
    shade(L, rectTest(5, 1, 4, 2), WOOD);
    return (l) => {
      l.plot([[6, 9, '#f06a8a'], [7, 9, '#f06a8a'], [8, 10, '#f06a8a']]);
      // bubbles (no outline)
      for (const [x, y] of [[12, 3], [14, 6], [11, 0]]) l.plot([[x, y, '#9ad6f0'], [x + 1, y, '#b49ce0'], [x, y + 1, '#ffffff']]);
      l.plot([[4, 11, '#ffffff'], [4, 12, PINK[0]]]);
    };
  }),
  /** Folded crêpe with a strawberry-jam heart and a sugar sprinkle. */
  crepe: sprite((L) => {
    const plate = ellipse(8, 13.5, 7.4, 2);
    L.fill(plate, (x, y) => (y < 13 ? '#ffffff' : '#c8d2ea'));
    const c = polygon([[1.5, 12.5], [14.5, 12.5], [12.5, 4], [6, 3]]);
    L.fill(c, (x, y) => {
      const spot = (x * 5 + y * 3) % 7 === 0;
      if (!c(x, y + 1)) return CREPE[2];
      if (!c(x, y - 1) || !c(x - 1, y)) return CREPE[0];
      return spot ? CREPE[2] : CREPE[1];
    });
    return (l) => {
      // the fold line and a heart of jam
      l.line(4, 12, 9, 4, CREPE[2]);
      l.plot([[9, 8, '#e04060'], [11, 8, '#e04060'], [9, 9, '#e04060'], [10, 9, '#e04060'], [11, 9, '#a02a40'], [10, 10, '#a02a40'], [10, 8, '#ff8aa0']]);
      l.plot([[6, 9, '#ffffff'], [12, 6, '#ffffff'], [8, 6, '#ffffff']]);
    };
  }),
};

// ---------------------------------------------------------------------------
// Mini-game objects
// ---------------------------------------------------------------------------

/** mg.cherry (12x12): two cherries on joined stems, a little leaf. */
export const paintMgCherry = sprite((L) => {
  for (const [cx, cy] of [[3.6, 8.4], [8.6, 7.6]]) L.fillTone(ellipse(cx, cy, 2.7, 2.7), CHERRY, ellipseTone(cx, cy, 2.7, 2.7));
  const lf = ellipse(9.4, 1.9, 2, 1.1, -0.4);
  L.fillTone(lf, LEAF, ellipseTone(9.4, 1.9, 2, 1.1, -0.4));
  return (l) => {
    l.line(4, 5, 7, 1, LEAF[2]);
    l.line(8, 4, 7, 1, LEAF[2]);
    l.plot([[2, 7, '#ffffff'], [7, 6, '#ffffff'], [3, 7, CHERRY[0]]]);
  };
});

const CARD_BACK = ['#8ccf9a', '#4f9a62', '#2f6a44'];
const CARD_PAPER = ['#fffdf6', '#fff6e6', '#ecd29b'];
const CARD_FRAME = '#d9b878';

/** One card face drawn at full width (36x44) into a fresh Raster. */
function cardFace(face) {
  const W = 36;
  const H = 44;
  const L = new Raster(W, H);
  const shape = or(rectTest(1, 0, W - 2, H), rectTest(0, 1, W, H - 2));
  L.fill(shape, K, [0, 0, W, H]);
  const inner = or(rectTest(2, 1, W - 4, H - 2), rectTest(1, 2, W - 2, H - 4));
  const ramp = face === 'front' ? CARD_PAPER : CARD_BACK;
  L.fill(inner, (x, y) => {
    if (y <= 2 || x <= 2) return ramp[0];
    if (y >= H - 3 || x >= W - 3) return ramp[2];
    return ramp[1];
  }, [0, 0, W, H]);
  if (face === 'front') {
    // thin inner frame + corner dots: the code draws the icon in the middle
    for (let x = 5; x <= W - 6; x++) { L.set(x, 4, CARD_FRAME); L.set(x, H - 5, CARD_FRAME); }
    for (let y = 5; y <= H - 6; y++) { L.set(4, y, CARD_FRAME); L.set(W - 5, y, CARD_FRAME); }
    for (const [x, y] of [[5, 5], [W - 6, 5], [5, H - 6], [W - 6, H - 6]]) L.set(x, y, '#e8a0b4');
    return L;
  }
  // back: cream border, diagonal lattice, feather medallion
  for (let x = 4; x <= W - 5; x++) { L.set(x, 4, '#fff6e6'); L.set(x, H - 5, '#fff6e6'); }
  for (let y = 4; y <= H - 5; y++) { L.set(4, y, '#fff6e6'); L.set(W - 5, y, '#fff6e6'); }
  for (let y = 6; y <= H - 7; y++) {
    for (let x = 6; x <= W - 7; x++) {
      if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) L.set(x, y, CARD_BACK[2]);
      else if ((x + y) % 6 === 3 && (x - y + 60) % 6 === 3) L.set(x, y, CARD_BACK[0]);
    }
  }
  const cx = 18;
  const cy = 22;
  const disk = ellipse(cx, cy, 8.2, 9.2);
  L.fill(disk, K);
  L.fillTone(ellipse(cx, cy, 7.2, 8.2), ['#fffdf6', '#fff2d8', '#e8cc98'], ellipseTone(cx, cy, 7.2, 8.2));
  // a little feather in the medallion
  const f = ellipse(cx + 0.5, cy - 0.5, 2.4, 5.4, 0.5);
  L.fillTone(f, ['#ffd0dc', '#f29ab2', '#c0607e'], ellipseTone(cx + 0.5, cy - 0.5, 2.4, 5.4, 0.5));
  L.line(cx - 3, cy + 5, cx + 3, cy - 5, '#c0607e');
  L.set(cx - 3, cy + 5, '#6b4344');
  return L;
}

/** Copy of `src` squeezed horizontally to width w, centred (nearest neighbour). */
function squeeze(src, w) {
  const out = new Raster(src.width, src.height);
  const x0 = Math.floor((src.width - w) / 2);
  for (let x = 0; x < w; x++) {
    const sx = Math.min(src.width - 1, Math.floor(((x + 0.5) * src.width) / w));
    for (let y = 0; y < src.height; y++) {
      const c = src.get(sx, y);
      if (c && c[3]) out.set(x0 + x, y, c);
    }
  }
  return out;
}

/** mg.card (36x44): back / flip (back then front, squeezed to 16 px) / front. */
export function paintMgCard(r, { tag, i }) {
  if (tag === 'flip') r.blit(squeeze(cardFace(i === 0 ? 'back' : 'front'), 16));
  else r.blit(cardFace(tag === 'front' ? 'front' : 'back'));
}
