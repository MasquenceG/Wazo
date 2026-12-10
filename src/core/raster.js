/**
 * Pure pixel-art drawing into RGBA buffers (no DOM, no anti-aliasing).
 * Used by the placeholder painters: every pixel is written with an exact
 * colour, so key colours stay exact for recolouring.
 *
 * Shapes are "tests" (x, y) => boolean evaluated at pixel centres.
 */
import { parseColor } from './pixels.js';

// ---------------------------------------------------------------------------
// Shape tests
// ---------------------------------------------------------------------------

export function inEllipse(x, y, cx, cy, rx, ry, angle = 0) {
  let px = x + 0.5 - cx;
  let py = y + 0.5 - cy;
  if (angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const u = px * c + py * s;
    py = -px * s + py * c;
    px = u;
  }
  return (px * px) / (rx * rx) + (py * py) / (ry * ry) <= 1;
}

/** Ellipse test; cx/cy are continuous coordinates (pixel centre = x + 0.5). */
export function ellipse(cx, cy, rx, ry, angle = 0) {
  const t = (x, y) => inEllipse(x, y, cx, cy, rx, ry, angle);
  const m = Math.max(rx, ry) + 1;
  t.box = [Math.floor(cx - m), Math.floor(cy - m), Math.ceil(cx + m), Math.ceil(cy + m)];
  return t;
}

export function rectTest(x, y, w, h) {
  const t = (px, py) => px >= x && py >= y && px < x + w && py < y + h;
  t.box = [x, y, x + w, y + h];
  return t;
}

/** Polygon test (even-odd rule, pixel centres). points = [[x,y], ...]. */
export function polygon(points) {
  const t = (x, y) => {
    const px = x + 0.5;
    const py = y + 0.5;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  t.box = [Math.floor(Math.min(...xs)) - 1, Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.ceil(Math.max(...ys)) + 1];
  return t;
}

function unionBox(tests) {
  const boxes = tests.map((t) => t.box).filter(Boolean);
  if (boxes.length !== tests.length) return undefined;
  return [
    Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])),
    Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3])),
  ];
}

export function or(...tests) {
  const t = (x, y) => tests.some((f) => f(x, y));
  t.box = unionBox(tests);
  return t;
}

export function and(first, ...rest) {
  const t = (x, y) => first(x, y) && rest.every((f) => f(x, y));
  t.box = first.box;
  return t;
}

export function not(test) {
  return (x, y) => !test(x, y);
}

// ---------------------------------------------------------------------------
// Tone functions: (x, y) => 0 (light) | 1 (mid) | 2 (dark)
// ---------------------------------------------------------------------------

/**
 * 3-tone shading of an ellipse lit from the top-left: a highlight blob
 * top-left and a dark crescent bottom-right (offset-ellipse technique).
 */
export function ellipseTone(cx, cy, rx, ry, angle = 0, { light = 0.42, shadow = 0.22 } = {}) {
  const hl = ellipse(cx - rx * 0.32, cy - ry * 0.38, rx * light + 0.5, ry * light * 0.9 + 0.5, angle);
  const lit = ellipse(cx - rx * shadow - 0.3, cy - ry * shadow * 1.2 - 0.3, rx, ry, angle);
  return (x, y) => (!lit(x, y) ? 2 : hl(x, y) ? 0 : 1);
}

/** 1-px bevel for any shape: light on the top-left rim, dark on the bottom-right rim. */
export function bevelTone(test, { lightRim = true } = {}) {
  return (x, y) => {
    if (!test(x + 1, y) || !test(x, y + 1) || !test(x + 1, y + 1)) return 2;
    if (lightRim && (!test(x - 1, y) || !test(x, y - 1))) return 0;
    return 1;
  };
}

// ---------------------------------------------------------------------------
// Ordered dithering
// ---------------------------------------------------------------------------

const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

/** Bayer 4x4 threshold in ]0, 1[ for pixel (x, y). */
export function bayer(x, y) {
  return (BAYER4[y & 3][x & 3] + 0.5) / 16;
}

/** Linear mix of two hex colours, returns '#rrggbb'. */
export function mixHex(a, b, t) {
  const ca = parseColor(a);
  const cb = parseColor(b);
  const m = (i) => Math.round(ca[i] + (cb[i] - ca[i]) * t).toString(16).padStart(2, '0');
  return `#${m(0)}${m(1)}${m(2)}`;
}

// ---------------------------------------------------------------------------
// Raster
// ---------------------------------------------------------------------------

export class Raster {
  constructor(width, height, data) {
    this.fullW = width;
    this.fullH = height;
    this.data = data || new Uint8ClampedArray(width * height * 4);
    this.ox = 0;
    this.oy = 0;
    this.width = width;
    this.height = height;
  }

  /** Sub-view sharing the same buffer, with its own origin and clipping. */
  view(x, y, w, h) {
    const v = Object.create(Raster.prototype);
    v.fullW = this.fullW;
    v.fullH = this.fullH;
    v.data = this.data;
    v.ox = this.ox + x;
    v.oy = this.oy + y;
    v.width = w;
    v.height = h;
    return v;
  }

  index(x, y) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return -1;
    const gx = this.ox + x;
    const gy = this.oy + y;
    if (gx < 0 || gy < 0 || gx >= this.fullW || gy >= this.fullH) return -1;
    return (gy * this.fullW + gx) * 4;
  }

  set(x, y, c) {
    const i = this.index(x, y);
    if (i < 0) return;
    const v = parseColor(c);
    const d = this.data;
    if (!v) {
      d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0;
      return;
    }
    d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = v[3];
  }

  /** [r,g,b,a] (transparent = [0,0,0,0]) or null outside the view. */
  get(x, y) {
    const i = this.index(x, y);
    if (i < 0) return null;
    const d = this.data;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  }

  /** True if the pixel is inside the view and not fully transparent. */
  has(x, y) {
    const i = this.index(x, y);
    return i >= 0 && this.data[i + 3] > 0;
  }

  is(x, y, c) {
    const p = this.get(x, y);
    const v = parseColor(c);
    if (!p) return false;
    if (!v) return p[3] === 0;
    return p[0] === v[0] && p[1] === v[1] && p[2] === v[2] && p[3] === v[3];
  }

  clear() {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) this.set(x, y, null);
    return this;
  }

  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  hline(x0, x1, y, c) {
    const a = Math.min(x0, x1);
    const b = Math.max(x0, x1);
    for (let x = a; x <= b; x++) this.set(x, y, c);
    return this;
  }

  vline(x, y0, y1, c) {
    const a = Math.min(y0, y1);
    const b = Math.max(y0, y1);
    for (let y = a; y <= b; y++) this.set(x, y, c);
    return this;
  }

  /** Bresenham line (integer end points). */
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }

  /** Plots a list of [x, y] points, or [x, y, colour] triples. */
  plot(points, c) {
    for (const p of points) this.set(p[0], p[1], p.length > 2 ? p[2] : c);
    return this;
  }

  /**
   * Fills the pixels of `test` with `color` (a colour, or (x,y)=>colour|undefined).
   * `box` = [x0, y0, x1, y1) limits the scan (defaults to test.box or the view).
   */
  fill(test, color, box = test.box) {
    const x0 = Math.max(0, box ? box[0] : 0);
    const y0 = Math.max(0, box ? box[1] : 0);
    const x1 = Math.min(this.width, box ? box[2] : this.width);
    const y1 = Math.min(this.height, box ? box[3] : this.height);
    const fn = typeof color === 'function';
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (!test(x, y)) continue;
        const c = fn ? color(x, y) : color;
        if (c !== undefined) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Fills `test` with ramp[tone(x, y)]. */
  fillTone(test, ramp, tone, box) {
    return this.fill(test, (x, y) => ramp[tone(x, y)], box);
  }

  /** Plain filled ellipse. */
  ell(cx, cy, rx, ry, c, angle = 0) {
    return this.fill(ellipse(cx, cy, rx, ry, angle), c);
  }

  /** Shaded ellipse (ramp = [light, mid, dark]), optionally clipped by `clip`. */
  shadedEll(cx, cy, rx, ry, ramp, { angle = 0, clip = null, light, shadow } = {}) {
    const shape = ellipse(cx, cy, rx, ry, angle);
    const test = clip ? and(shape, clip) : shape;
    test.box = shape.box;
    return this.fillTone(test, ramp, ellipseTone(cx, cy, rx, ry, angle, { light, shadow }));
  }

  /** Snapshot of the current opaque pixels, as a test function. */
  mask() {
    const w = this.width;
    const h = this.height;
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = this.has(x, y) ? 1 : 0;
    const t = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
    t.box = [0, 0, w, h];
    return t;
  }

  /**
   * 1-px outline: every transparent pixel touching an opaque one
   * (4-neighbourhood, or 8 with diag) gets `c`. `only` restricts which
   * opaque pixels count as the shape.
   */
  outline(c, { diag = false, only = null } = {}) {
    const solid = only || ((x, y) => this.has(x, y));
    const pts = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.has(x, y)) continue;
        let hit = solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
        if (!hit && diag) hit = solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1);
        if (hit) pts.push(x, y);
      }
    }
    for (let i = 0; i < pts.length; i += 2) this.set(pts[i], pts[i + 1], c);
    return this;
  }

  /** Copies the opaque pixels of `src` (a Raster) at (dx, dy). */
  blit(src, dx = 0, dy = 0, { flipX = false } = {}) {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const p = src.get(x, y);
        if (!p || p[3] === 0) continue;
        const tx = flipX ? dx + src.width - 1 - x : dx + x;
        this.set(tx, dy + y, p);
      }
    }
    return this;
  }

  /** Mirrors the view horizontally, in place. */
  flipX() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < Math.floor(this.width / 2); x++) {
        const a = this.get(x, y);
        const b = this.get(this.width - 1 - x, y);
        this.set(x, y, b);
        this.set(this.width - 1 - x, y, a);
      }
    }
    return this;
  }

  /** Replaces every pixel of exact colour `from` by `to`. */
  replace(from, to) {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) if (this.is(x, y, from)) this.set(x, y, to);
    return this;
  }

  /**
   * Paints a character grid: rows = ['..ab', ...], pal = { a: '#hex', ... }.
   * '.' and ' ' (and characters missing from pal) are skipped.
   */
  grid(rows, pal, x0 = 0, y0 = 0, { flipX = false } = {}) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '.' || ch === ' ' || !(ch in pal)) continue;
        const x = flipX ? x0 + row.length - 1 - i : x0 + i;
        this.set(x, y0 + j, pal[ch]);
      }
    });
    return this;
  }
}
