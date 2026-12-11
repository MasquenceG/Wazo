/**
 * Placeholder painters of the 14 v1.1 accessories (16x16, GDD §4.6). The
 * middle of the bottom edge (8,15) sits on the bird's anchor (head = top of
 * the skull, neck = on the chest), mirror included. Real colours, never key
 * colours; 3 tones lit from the top-left, warm 1-px outline.
 * The two secret-date gifts (`xmasstar`, `catears`) are the most polished.
 */
import { ellipse, polygon, rectTest, and, or, not, ellipseTone, bevelTone } from '../raster.js';
import { K, LEAF, GOLD, RED, PINK, SILVER, sprite, ball, star } from './common.js';

const BLACK = ['#5a5462', '#3a3440', '#221e28'];
const RASPBERRY = ['#f27a92', '#c8445e', '#842a42'];
const FLUFF = ['#fff4f6', '#f6cad6', '#d08ca2'];
const POPPY = ['#ff8a6a', '#e0503c', '#a02e26'];
const CAP = ['#ff8270', '#e0403a', '#a0282a'];
const FUR = ['#fffaf4', '#f0ddd2', '#c4a49c'];
const EAR_PINK = ['#ffd0dc', '#f7a1bf'];
const VELVET = ['#ff7e86', '#d83a4a', '#8e1c34'];
const PEARL = ['#ffffff', '#f2e6ee', '#c8b4c8'];

/** Gold star with faceted 3-tone shading (each half-arm lit or not from the top-left). */
function facetStar(L, cx, cy, ro, ri, ramp) {
  const test = star(cx, cy, ro, ri, 5);
  const lx = -Math.SQRT1_2;
  const ly = -Math.SQRT1_2;
  L.fill(test, (x, y) => {
    const px = x + 0.5 - cx;
    const py = y + 0.5 - cy;
    if (px * px + py * py < 1.2) return ramp[0];
    // nearest arm direction
    const a = Math.atan2(py, px);
    const step = (2 * Math.PI) / 5;
    const k = Math.round((a + Math.PI / 2) / step);
    const arm = -Math.PI / 2 + k * step;
    const ux = Math.cos(arm);
    const uy = Math.sin(arm);
    const side = ux * py - uy * px > 0 ? 1 : -1;
    const nx = ux * 0.6 - uy * side;
    const ny = uy * 0.6 + ux * side;
    const d = (nx * lx + ny * ly) / Math.hypot(nx, ny);
    return d > 0.25 ? ramp[0] : d > -0.45 ? ramp[1] : ramp[2];
  });
  return test;
}

export const paintAccessoryV11 = {
  // ---- head ---------------------------------------------------------------
  earmuffs: sprite((L) => {
    // thin raspberry band over the head, two big fluffy muffs on the sides
    const band = and(ellipse(8, 12, 6, 7), not(ellipse(8, 12, 4.6, 5.6)), (x, y) => y < 10);
    band.box = [0, 4, 16, 11];
    L.fill(band, (x, y) => (y < 7 || x < 6 ? RASPBERRY[0] : RASPBERRY[1]));
    for (const cx of [2.9, 13.1]) {
      const m = ball(L, cx, 11.9, 2.6, 3.3, FLUFF);
      L.fill(and(m, (x, y) => (x * 3 + y * 5) % 7 === 0), '#ffffff', m.box);
    }
    return (l) => l.plot([[2, 10, '#ffffff'], [12, 10, '#ffffff'], [3, 15, FLUFF[2]], [13, 15, FLUFF[2]]]);
  }),
  tophat: sprite((L) => {
    const crown = rectTest(4, 2, 8, 11);
    L.fill(crown, (x, y) => (x === 4 ? BLACK[0] : x === 11 ? BLACK[2] : y === 2 ? BLACK[0] : BLACK[1]));
    L.fill(ellipse(8, 2.6, 4, 1.2), BLACK[0]);
    const brim = ellipse(8, 13.6, 7.4, 1.8);
    L.fill(brim, (x, y) => (y < 13.5 ? BLACK[0] : BLACK[2]));
    return (l) => {
      l.hline(5, 10, 10, '#d8504a');
      l.hline(5, 10, 11, '#9c3030');
      l.set(5, 10, '#f28a7a');
      l.vline(5, 3, 8, '#8a8494');
      l.plot([[10, 9, '#ffd84f'], [11, 10, '#ffd84f'], [10, 10, '#fff2a8']]);
    };
  }),
  tiara: sprite((L) => {
    const body = or(
      polygon([[1.5, 15.5], [3, 11.5], [5.5, 12.5], [8, 7.5], [10.5, 12.5], [13, 11.5], [14.5, 15.5]]),
      rectTest(2, 13, 12, 3),
    );
    L.fillTone(body, SILVER, bevelTone(body));
    L.fill(and(body, not(polygon([[4, 15.5], [5.5, 13.5], [8, 10.5], [10.5, 13.5], [12, 15.5]]))), SILVER[1], [0, 7, 16, 16]);
    return (l) => {
      l.plot([[8, 11, '#ff6aa0'], [8, 12, '#c83a6a'], [7, 12, '#ff9ac0'], [9, 12, '#c83a6a'], [8, 13, '#a02a50'], [7, 11, '#ffffff']]);
      l.plot([[3, 12, '#ffffff'], [13, 12, PEARL[1]], [8, 7, '#ffffff']]);
      l.plot([[5, 14, '#8ad0ff'], [11, 14, '#8ad0ff']]);
    };
  }),
  note: sprite((L) => {
    // golden eighth note on a lilac hair clip
    L.fill(rectTest(3, 13, 10, 2), (x) => (x === 3 ? '#e0d0f6' : x === 12 ? '#6e56a0' : '#ac90dc'));
    const head = ellipse(6, 10.5, 2.6, 1.9, -0.45);
    L.fillTone(head, GOLD, ellipseTone(6, 10.5, 2.6, 1.9, -0.45));
    L.fill(rectTest(8, 2, 1, 9), GOLD[1]);
    const flag = polygon([[8.5, 1.5], [12.5, 5], [12, 7.5], [9, 4.5]]);
    L.fillTone(flag, GOLD, bevelTone(flag));
    return (l) => l.plot([[5, 10, '#ffffff'], [8, 3, GOLD[0]]]);
  }),
  lilypad: sprite((L) => {
    const pad = and(ellipse(8, 13, 7.4, 2.6), not(polygon([[8, 13], [15.5, 11.5], [15.5, 14.5]])));
    pad.box = [0, 9, 16, 16];
    L.fill(pad, (x, y) => (y < 12.5 ? LEAF[0] : y > 14 ? LEAF[2] : LEAF[1]));
    const petals = or(
      ellipse(5.5, 9.5, 1.4, 2.6, -0.6), ellipse(10.5, 9.5, 1.4, 2.6, 0.6),
      ellipse(8, 8.5, 1.5, 3), ellipse(4.6, 11.2, 2.4, 1.2), ellipse(11.4, 11.2, 2.4, 1.2),
    );
    L.fill(petals, (x, y) => (y < 9 ? '#ffffff' : x > 9 ? '#e890aa' : '#ffd0dc'));
    return (l) => {
      l.plot([[8, 10, '#ffd84f'], [7, 10, '#f2b81c'], [9, 10, '#f2b81c']]);
      l.line(3, 13, 7, 13, LEAF[2]);
      l.line(9, 14, 12, 14, LEAF[2]);
    };
  }),
  mushroom: sprite((L) => {
    const cap = and(ellipse(8, 12.5, 7.2, 7.4), (x, y) => y <= 12);
    cap.box = [0, 4, 16, 13];
    L.fillTone(cap, CAP, ellipseTone(8, 12, 7.2, 7.4));
    L.fill(rectTest(2, 13, 12, 2), (x, y) => (y === 13 ? '#fff0dc' : x % 2 ? '#e4cca8' : '#f4e2c4'));
    return (l) => {
      l.plot([[5, 7], [6, 7], [5, 8], [10, 6], [11, 6], [10, 7], [12, 10], [3, 11], [8, 10], [9, 10]], '#fff6ee');
      l.plot([[6, 8, '#e8d8d0'], [11, 7, '#e8d8d0']]);
    };
  }),
  poppy: sprite((L) => {
    L.line(7, 15, 8, 10, LEAF[2]);
    const lf = ellipse(4.5, 13, 2.6, 1.2, 0.5);
    L.fillTone(lf, LEAF, ellipseTone(4.5, 13, 2.6, 1.2, 0.5));
    for (const [px, py] of [[6.2, 6.4], [10.6, 6.4], [6.2, 10], [10.6, 10]]) {
      const pe = ellipse(px, py, 2.9, 2.6);
      L.fillTone(pe, POPPY, ellipseTone(px, py, 2.9, 2.6));
    }
    return (l) => {
      l.plot([[8, 8, K], [9, 8, K], [8, 9, K], [9, 9, '#3a2a4a']]);
      l.plot([[7, 7, '#5a3a5a'], [10, 7, '#5a3a5a'], [7, 10, '#5a3a5a'], [10, 10, '#5a3a5a']]);
      l.plot([[5, 5, '#ffb8a0'], [4, 6, '#ffb8a0']]);
    };
  }),
  catears: sprite((L) => {
    // headband with two well-apart cat ears (pink inside) and a tiny bow
    const band = and(ellipse(8, 17, 6.6, 4.4), not(ellipse(8, 17, 5.4, 3.3)), (x, y) => y <= 15);
    band.box = [0, 11, 16, 16];
    L.fill(band, (x, y) => (y < 14 ? PINK[1] : PINK[2]));
    const earL = polygon([[0.4, 15.6], [2, 4.6], [7.2, 13.4]]);
    const earR = polygon([[8.8, 13.4], [14, 4.6], [15.6, 15.6]]);
    L.fillTone(earL, FUR, bevelTone(earL));
    L.fillTone(earR, FUR, bevelTone(earR));
    L.fill(polygon([[2, 13.4], [2.6, 8.4], [5.2, 12.6]]), (x, y) => (y < 11 ? EAR_PINK[0] : EAR_PINK[1]));
    L.fill(polygon([[10.8, 12.6], [13.4, 8.4], [14, 13.4]]), (x, y) => (y < 11 ? EAR_PINK[0] : EAR_PINK[1]));
    return (l) => {
      // fur tufts at the tips, and the bow at the foot of the right ear
      l.plot([[2, 4, FUR[0]], [13, 4, FUR[0]], [1, 10, FUR[0]]]);
      l.plot([[9, 14, '#e83c74'], [11, 14, '#e83c74'], [10, 14, '#a01e4a'], [9, 13, '#ff8ab0'], [11, 15, '#a01e4a']]);
    };
  }),
  xmasstar: sprite((L) => {
    // golden Christmas-tree star on a little red bow
    const loopL = ellipse(5.2, 13.6, 2.4, 1.6, 0.35);
    const loopR = ellipse(10.8, 13.6, 2.4, 1.6, -0.35);
    L.fillTone(loopL, RED, bevelTone(loopL));
    L.fillTone(loopR, RED, bevelTone(loopR));
    facetStar(L, 8, 7.2, 6.9, 2.9, ['#fff6b8', '#f6c83c', '#b8841c']);
    L.fill(rectTest(7, 12, 2, 3), (x) => (x === 7 ? RED[1] : RED[2]));
    return (l) => {
      l.plot([[6, 5, '#ffffff'], [7, 4, '#ffffff'], [7, 6, '#fffbe0']]);
      // sparkles around (no outline)
      l.plot([[14, 1, '#ffffff'], [13, 2, '#fff2a8'], [14, 2, '#ffffff'], [15, 2, '#fff2a8'], [14, 3, '#fff2a8']]);
      l.plot([[1, 4, '#fff2a8'], [2, 6, '#ffffff']]);
      l.plot([[7, 15, RED[2]], [8, 15, RED[2]]]);
    };
  }),
  crown: sprite((L) => {
    const body = or(
      polygon([[1.5, 15.5], [1.5, 6.5], [5, 11], [8, 4.5], [11, 11], [14.5, 6.5], [14.5, 15.5]]),
    );
    L.fillTone(body, GOLD, bevelTone(body));
    L.fill(rectTest(2, 12, 12, 3), (x, y) => (y === 12 ? GOLD[0] : y === 14 ? GOLD[2] : GOLD[1]));
    return (l) => {
      for (const [x, y] of [[1, 5], [8, 3], [14, 5]]) l.plot([[x, y, '#ffffff'], [x, y + 1, GOLD[0]]]);
      l.plot([[8, 13, '#e03a4a'], [7, 13, '#ff8a9a'], [4, 13, '#3f62ad'], [12, 13, '#3f62ad'], [8, 14, '#a02a32']]);
      l.plot([[8, 8, '#e03a4a'], [8, 9, '#a02a32']]);
    };
  }),
  // ---- neck ---------------------------------------------------------------
  pearls: sprite((L) => {
    for (let x = 2; x <= 14; x += 2) {
      const y = Math.round(9.5 + 2.6 * (1 - ((x - 8) / 6.5) ** 2));
      L.set(x, y, PEARL[0]);
      L.set(x + 1, y, PEARL[1]);
      L.set(x, y + 1, PEARL[1]);
      L.set(x + 1, y + 1, PEARL[2]);
    }
    ball(L, 8, 14.2, 1.4, 1.4, PEARL);
    return (l) => l.set(7, 13, '#ffffff');
  }),
  cape: sprite((L) => {
    // little royal capelet: velvet over the shoulder (left), ermine collar, gold clasp at the throat
    const cloak = polygon([[2, 10], [11, 10], [10, 13], [8.5, 15.6], [0.4, 15.6], [0.4, 12]]);
    L.fill(cloak, (x, y) => {
      if (!cloak(x, y + 1)) return VELVET[2];
      if (!cloak(x - 1, y)) return VELVET[0];
      if (!cloak(x + 1, y)) return VELVET[2];
      return x === 3 || x === 6 ? VELVET[2] : x === 4 ? VELVET[0] : VELVET[1];
    });
    const collar = and(ellipse(7.5, 6, 7, 4.6), not(ellipse(7.5, 5.4, 6, 3.4)), (x, y) => y >= 7);
    collar.box = [0, 6, 16, 12];
    L.fill(collar, (x, y) => (y >= 10 ? '#e8dcd6' : '#ffffff'));
    return (l) => {
      for (const [x, y] of [[3, 9], [7, 10], [11, 9]]) l.set(x, y, '#2e1d26'); // ermine specks
      l.plot([[13, 8, GOLD[0]], [14, 8, GOLD[1]], [13, 9, GOLD[1]], [14, 9, GOLD[2]]]);
    };
  }),
  clover: sprite((L) => {
    for (let x = 2; x <= 14; x++) {
      const y = Math.round(8.5 + 2.2 * (1 - ((x - 8) / 6) ** 2));
      L.set(x, y, x % 2 ? GOLD[1] : GOLD[2]);
    }
    for (const [x, y] of [[6.6, 12], [9.4, 12], [6.6, 14.4], [9.4, 14.4]]) ball(L, x, y, 1.6, 1.5, LEAF);
    return (l) => l.plot([[8, 13, LEAF[2]], [8, 11, GOLD[1]], [6, 11, LEAF[0]]]);
  }, { outline: true }),
  locket: sprite((L) => {
    for (let x = 1; x <= 15; x++) {
      if (x >= 6 && x <= 10) continue;
      const y = Math.round(7.5 + 2.4 * (1 - ((x - 8) / 7) ** 2));
      L.set(x, y, x % 2 ? GOLD[1] : GOLD[2]);
    }
    const o = ellipse(8, 12.2, 3.4, 3.5);
    L.fillTone(o, GOLD, ellipseTone(8, 12.2, 3.4, 3.5));
    L.plot([[7, 8, GOLD[1]], [8, 8, GOLD[0]], [9, 8, GOLD[2]]]);
    return (l) => {
      l.plot([[7, 11, '#f06a8a'], [9, 11, '#f06a8a'], [7, 12, '#f06a8a'], [8, 12, '#f06a8a'], [9, 12, '#c8405e'], [8, 13, '#c8405e'], [8, 11, '#f06a8a']]);
      l.set(7, 11, '#ffb0c4');
      l.plot([[6, 10, '#ffffff'], [10, 14, GOLD[2]]]);
    };
  }),
};
