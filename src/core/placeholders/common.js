/**
 * Shared helpers and ramps of the small-object placeholder painters
 * (objects.js, accessories.js, garden.js, trinkets.js).
 * Recipe: filled shapes with 3-tone shading (light top-left), then a 1-px warm
 * outline, then details painted over the outline.
 */
import { Raster, ellipse, polygon, or, ellipseTone, bevelTone } from '../raster.js';

export const K = '#2e1d26'; // outline (warm plum-brown)
export const k = '#6b4344'; // soft inner line
export const W = '#fff6e6';
export const WHITE = ['#ffffff', '#fff6e6', '#c8d2ea'];
export const WOOD = ['#d9a066', '#a0663d', '#66402c'];
export const STRAW = ['#f6e2b0', '#ecd29b', '#c4a060'];
export const STONE = ['#e2dad6', '#c3b8b5', '#8c8088'];
export const WATER = ['#a6e0f0', '#4a95d1', '#2c5f99'];
export const LEAF = ['#b5dc63', '#6cb04a', '#3a7d44'];
export const DARK_LEAF = ['#6cb04a', '#2f7a3c', '#1e4e2c'];
export const GOLD = ['#fff2a8', '#e8c040', '#a8801c'];
export const RED = ['#ff8a8a', '#e04848', '#a02a32'];
export const PINK = ['#ffd0dc', '#f29ab2', '#c0607e'];
export const BLUE = ['#b8d4ff', '#6f9be8', '#3f62ad'];
export const ORANGE = ['#ffb060', '#f08a2c', '#b85a1a'];
export const BROWN = ['#e0a060', '#b8743a', '#7a4a22'];
export const SILVER = ['#f4f6fa', '#b8bcc8', '#7a7e8a'];
export const SOIL = ['#8a5a3a', '#5e3a24', '#3a2418'];
export const SHADOW = '#00000040'; // the only partial alpha allowed in placeholders

/** Wraps a drawing function into a frame painter: fill → outline → details. */
export function sprite(fn, { outline = true } = {}) {
  return (r, info) => {
    const L = new Raster(r.width, r.height);
    const post = fn(L, info);
    if (outline) L.outline(K);
    if (typeof post === 'function') post(L);
    r.blit(L);
  };
}

/** Fills `test` with a ramp and a bevel (or the given tone function). */
export function shade(L, test, ramp, tone) {
  L.fillTone(test, ramp, tone || bevelTone(test));
}

/** Shaded ellipse; returns its test. */
export function ball(L, cx, cy, rx, ry, ramp, angle = 0) {
  const e = ellipse(cx, cy, rx, ry, angle);
  L.fillTone(e, ramp, ellipseTone(cx, cy, rx, ry, angle));
  return e;
}

export function heartTest(cx, cy, s) {
  return or(
    ellipse(cx - s * 0.5, cy - s * 0.25, s * 0.55, s * 0.55),
    ellipse(cx + s * 0.5, cy - s * 0.25, s * 0.55, s * 0.55),
    polygon([[cx - s * 1.05, cy - s * 0.1], [cx + s * 1.05, cy - s * 0.1], [cx, cy + s * 1.05]]),
  );
}

/** n-pointed star polygon test (outer radius ro, inner ri). */
export function star(cx, cy, ro, ri, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 ? ri : ro;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return polygon(pts);
}

/** Five-petal blossom centred on (cx, cy): petals in `ramp`, heart in `heart`. */
export function blossom(L, cx, cy, r, ramp, heart = '#ffd84f', rot = -Math.PI / 2) {
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * 2 * Math.PI) / 5;
    const px = cx + Math.cos(a) * r * 0.62;
    const py = cy + Math.sin(a) * r * 0.62;
    L.fillTone(ellipse(px, py, r * 0.5, r * 0.42, a), ramp, ellipseTone(px, py, r * 0.5, r * 0.42, a));
  }
  L.set(Math.floor(cx), Math.floor(cy), heart);
}
