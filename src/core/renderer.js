/**
 * Full-screen pixel screen. The game world is 180x320 logical pixels; it fills
 * the width of a phone (or the height of a wider screen) and the canvas covers
 * the whole viewport: the rows above / below the world (and narrow columns on
 * its sides) continue its edge pixels, so no black bars on tall phones. The
 * HTML #ui layer spans the world's width and the full viewport height (HUD at
 * the top of the screen, bottom bar at the bottom, safe areas included).
 * Plus sprite drawing helpers (integer positions, no smoothing), and the
 * photo mode helpers of v1.1 (capturePNG, shareOrDownload, photoFilename):
 * everything stays on the device, nothing is sent over the network.
 */

export const WIDTH = 180;
export const HEIGHT = 320;

/** From this many physical pixels per logical pixel, the scale may be fractional (phones). */
const FRACTIONAL_MIN = 4;
/** Side bands wider than this (logical px) stay dark instead of repeating the edge (tablets, desktop). */
const SIDE_STRETCH_MAX = 24;

/**
 * Layout of the screen for a viewport. Pure.
 * @param {{vw:number, vh:number, dpr:number, insets?:{top:number,bottom:number}, width?:number, height?:number}} p
 * @returns {{s:number, view:{width,height,x0,y0}, canvas:{left,top,width,height}, ui:{left,top,width,height},
 *           world:{left,top,width,height}}}  s = CSS px per logical px; boxes in CSS px, view in logical px.
 */
export function computeLayout({ vw, vh, dpr = 1, insets = { top: 0, bottom: 0 }, width = WIDTH, height = HEIGHT }) {
  const fit = Math.max(1e-6, Math.min(vw / width, vh / height));
  const s = fit * dpr >= FRACTIONAL_MIN ? fit : Math.max(1, Math.floor(fit * dpr + 1e-6)) / dpr;
  // Vertical: the canvas covers the full height; the world is centred in the safe area.
  const viewH = Math.max(height, Math.ceil(vh / s - 1e-6));
  const safeTop = Math.max(0, insets.top || 0);
  const safeH = Math.max(0, vh - safeTop - Math.max(0, insets.bottom || 0));
  const wantTop = (safeTop + (safeH - height * s) / 2) / s;
  const y0 = Math.min(Math.max(0, Math.round(wantTop)), viewH - height);
  // Horizontal: narrow side bands repeat the edge columns, wide ones stay dark.
  const side = (vw / s - width) / 2;
  let viewW = width;
  let x0 = 0;
  let canvasLeft;
  if (side > 0.25 && side <= SIDE_STRETCH_MAX) {
    // x0 rounded up and one spare column: the canvas overflows both edges (no sliver of body showing).
    x0 = Math.ceil(side - 1e-6);
    viewW = Math.ceil(vw / s - 1e-6) + 1;
    canvasLeft = side * s - x0 * s;
  } else {
    canvasLeft = Math.max(0, Math.floor(((vw - width * s) / 2) * dpr)) / dpr;
  }
  const worldLeft = canvasLeft + x0 * s;
  return {
    s,
    view: { width: viewW, height: viewH, x0, y0 },
    canvas: { left: canvasLeft, top: 0, width: viewW * s, height: viewH * s },
    ui: { left: worldLeft, top: 0, width: width * s, height: Math.max(vh, height * s) },
    world: { left: worldLeft, top: y0 * s, width: width * s, height: height * s },
  };
}

/**
 * @param {HTMLCanvasElement} canvasEl
 * @param {{ui?: HTMLElement, width?: number, height?: number}} [opts]
 * @returns {{canvas, ctx, ui, width, height, scale, dpr, cssScale, view:{width,height,x0,y0},
 *           rect:{left,top,width,height}, world:{left,top,width,height},
 *           toLogical(clientX, clientY):{x,y}, drawFrame(draw):void, worldBox():{x,y,w,h},
 *           onResize(cb):Function, resize():void, destroy():void}}
 *   width/height = the world (180x320); view = the whole canvas in logical px, the world at (x0, y0).
 *   scale = physical px per logical px; cssScale = CSS px per logical px; rect = the #ui box, world = the world box (CSS px).
 *   Draw every frame through drawFrame(ctx => ...): world coordinates, then the bands are filled.
 *   CSS variables set on <html> and the ui layer: --px (CSS px per logical px), --wy (world top inside #ui).
 */
export function createScreen(canvasEl, { ui = null, width = WIDTH, height = HEIGHT } = {}) {
  canvasEl.width = width;
  canvasEl.height = height;
  const ctx = canvasEl.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const listeners = new Set();
  let mq = null;
  let probe = null;

  const screen = {
    canvas: canvasEl,
    ctx,
    ui,
    width,
    height,
    scale: 1,
    dpr: 1,
    cssScale: 1,
    view: { width, height, x0: 0, y0: 0 },
    rect: { left: 0, top: 0, width, height },
    world: { left: 0, top: 0, width, height },
    toLogical(clientX, clientY) {
      const r = canvasEl.getBoundingClientRect();
      const v = screen.view;
      const k = (r.width || 1) / v.width; // CSS px per logical px
      return { x: (clientX - r.left) / k - v.x0, y: (clientY - r.top) / k - v.y0 };
    },
    /** Draws one frame: `draw(ctx)` in world coordinates, then the bands around the world. */
    drawFrame(draw) {
      const v = screen.view;
      ctx.setTransform(1, 0, 0, 1, v.x0, v.y0);
      try {
        draw(ctx);
      } finally {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        fillBands();
      }
    },
    /** The world inside the canvas, in canvas pixels (for the photo mode). */
    worldBox() {
      return { x: screen.view.x0, y: screen.view.y0, w: width, h: height };
    },
    onResize(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    resize,
    destroy() {
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', resize);
      if (mq) mq.removeEventListener('change', onDpr);
      if (probe) probe.remove();
      listeners.clear();
    },
  };

  /** Repeats the world's edge rows / columns into the bands around it (canvas to itself, no readback). */
  function fillBands() {
    const { width: W, height: H, x0, y0 } = screen.view;
    if (y0 > 0) ctx.drawImage(canvasEl, x0, y0, width, 1, x0, 0, width, y0);
    const below = H - y0 - height;
    if (below > 0) ctx.drawImage(canvasEl, x0, y0 + height - 1, width, 1, x0, y0 + height, width, below);
    if (x0 > 0) ctx.drawImage(canvasEl, x0, 0, 1, H, 0, 0, x0, H);
    const right = W - x0 - width;
    if (right > 0) ctx.drawImage(canvasEl, x0 + width - 1, 0, 1, H, x0 + width, 0, right, H);
  }

  /** Safe-area insets (notch, home indicator) in CSS px, read from env() through a hidden probe. */
  function readInsets() {
    if (typeof document === 'undefined' || !document.body) return { top: 0, bottom: 0 };
    if (!probe) {
      probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
        + 'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);';
      document.body.append(probe);
    }
    const cs = getComputedStyle(probe);
    return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  }

  function place(el, box) {
    el.style.position = 'fixed';
    el.style.left = `${box.left}px`;
    el.style.top = `${box.top}px`;
    el.style.width = `${box.width}px`;
    el.style.height = `${box.height}px`;
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const L = computeLayout({ vw: window.innerWidth, vh: window.innerHeight, dpr, insets: readInsets(), width, height });
    const v = L.view;
    const old = screen.view;
    const changed = L.s !== screen.cssScale || dpr !== screen.dpr || v.width !== old.width || v.height !== old.height
      || v.x0 !== old.x0 || v.y0 !== old.y0 || L.ui.left !== screen.rect.left || L.ui.height !== screen.rect.height;
    if (canvasEl.width !== v.width) canvasEl.width = v.width;
    if (canvasEl.height !== v.height) canvasEl.height = v.height;
    place(canvasEl, L.canvas);
    const px = `${L.s}px`;
    const wy = `${L.world.top - L.ui.top}px`;
    for (const el of ui ? [ui, document.documentElement] : [document.documentElement]) {
      el.style.setProperty('--px', px);
      el.style.setProperty('--wy', wy);
    }
    if (ui) place(ui, L.ui);
    ctx.imageSmoothingEnabled = false;
    Object.assign(screen, { scale: L.s * dpr, dpr, cssScale: L.s, view: v, rect: L.ui, world: L.world });
    if (changed) for (const cb of [...listeners]) cb(screen);
    watchDpr(dpr);
  }

  function onDpr() {
    resize();
  }

  function watchDpr(dpr) {
    if (!window.matchMedia) return;
    if (mq) mq.removeEventListener('change', onDpr);
    mq = window.matchMedia(`(resolution: ${dpr}dppx)`);
    mq.addEventListener('change', onDpr);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();
  return screen;
}

/** Fills the whole canvas (world coordinates: from (0, 0) to the canvas size, enough to cover the world). */
export function clear(ctx, color = '#000') {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/**
 * Draws one frame. (x, y) = top-left corner, rounded to integers.
 * flip mirrors the frame horizontally inside its own box.
 */
export function drawSprite(ctx, sprite, frame, x, y, { flip = false, alpha = 1 } = {}) {
  if (!sprite || !sprite.image) return;
  const n = sprite.frames.length;
  const f = (((frame | 0) % n) + n) % n;
  const w = sprite.frameW;
  const h = sprite.frameH;
  const sx = f * w;
  x = Math.round(x);
  y = Math.round(y);
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  if (flip) {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite.image, sx, 0, w, h, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(sprite.image, sx, 0, w, h, x, y, w, h);
  }
  ctx.globalAlpha = prev;
}

/**
 * Draws an accessory with the middle of its bottom edge on `anchorPoint`
 * (frame coordinates of the bird drawn at birdX, birdY), mirror included
 * (docs/TECH.md). anchorPoint null → nothing drawn (e.g. `sleep`).
 * @returns {boolean} drawn
 */
export function drawAnchored(ctx, accSprite, anchorPoint, birdX, birdY, flip = false, { birdW = 48, frame = 0, alpha = 1 } = {}) {
  if (!accSprite || !anchorPoint) return false;
  const w = accSprite.frameW;
  const h = accSprite.frameH;
  const half = Math.floor(w / 2);
  const x = flip
    ? Math.round(birdX) + (birdW - 1 - anchorPoint.x) - (w - 1 - half)
    : Math.round(birdX) + anchorPoint.x - half;
  const y = Math.round(birdY) + anchorPoint.y - (h - 1);
  drawSprite(ctx, accSprite, frame, x, y, { flip, alpha });
  return true;
}

/**
 * Soft ground shadow (pixel ellipse, no anti-aliasing) centred on (x, y),
 * `w` pixels wide. Draw it before the sprite standing on it.
 */
export function drawShadow(ctx, x, y, w = 16, { alpha = 0.28, color = '46, 29, 38' } = {}) {
  const h = Math.max(2, Math.round(w / 5));
  const cx = Math.round(x);
  const top = Math.round(y) - Math.floor(h / 2);
  ctx.fillStyle = `rgba(${color}, ${alpha})`;
  for (let j = 0; j < h; j++) {
    const dy = (j + 0.5 - h / 2) / (h / 2);
    const half = Math.round((w / 2) * Math.sqrt(Math.max(0, 1 - dy * dy)));
    if (half > 0) ctx.fillRect(cx - half, top + j, half * 2, 1);
  }
}

// ---------------------------------------------------------------------------
// Photo mode (v1.1, GDD §4.13)
// ---------------------------------------------------------------------------

/**
 * Nearest-neighbour upscale of RGBA pixels: each source pixel becomes a
 * scale x scale block (integer scale >= 1). Pure.
 * @returns {Uint8ClampedArray} (w * scale) x (h * scale) RGBA
 */
export function upscaleNearest(src, w, h, scale) {
  const s = Math.max(1, Math.floor(scale) || 1);
  const W = w * s;
  const out = new Uint8ClampedArray(W * h * s * 4);
  const row = new Uint8ClampedArray(W * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      for (let k = 0; k < s; k++) {
        const o = (x * s + k) * 4;
        row[o] = src[i];
        row[o + 1] = src[i + 1];
        row[o + 2] = src[i + 2];
        row[o + 3] = src[i + 3];
      }
    }
    for (let k = 0; k < s; k++) out.set(row, (y * s + k) * W * 4);
  }
  return out;
}

/**
 * File name of a photo: `wazo-{name}-{AAAA-MM-JJ}.png` (local date; the name
 * lowercased, accents removed, other characters → '-'). Pure.
 */
export function photoFilename(name, date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const slug = String(name || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'oiseau';
  const pad = (n) => String(n).padStart(2, '0');
  return `wazo-${slug}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.png`;
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  throw new Error('capturePNG: no canvas available');
}

function canvasToBlob(c) {
  if (typeof c.convertToBlob === 'function') return c.convertToBlob({ type: 'image/png' });
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('capturePNG: toBlob failed'))), 'image/png');
  });
}

/**
 * Copies `canvas` (or the `box` of it holding the 180x320 world, see
 * screen.worldBox()) into an off-screen canvas `scale` times larger, nearest
 * neighbour (no smoothing, exact pixels), and encodes it as PNG.
 * Draw the scene without the HUD into `canvas` before calling.
 * @returns {Promise<Blob>} image/png (720x1280 for the world at x4)
 */
export function capturePNG(canvas, scale = 4, box = null) {
  try {
    const s = Math.max(1, Math.floor(scale) || 1);
    const { x = 0, y = 0, w = canvas.width, h = canvas.height } = box || {};
    const src = canvas.getContext('2d').getImageData(x, y, w, h).data;
    const out = makeCanvas(w * s, h * s);
    const c = out.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.putImageData(new ImageData(upscaleNearest(src, w, h, s), w * s, h * s), 0, 0);
    return canvasToBlob(out);
  } catch (err) {
    return Promise.reject(err);
  }
}

/**
 * Offers the image to the system share sheet (Web Share API level 2, with the
 * file) when the browser can share files, else downloads it. Share needs a
 * recent user gesture: if it is refused (NotAllowedError...), falls back to
 * the download. `nav` / `doc` can be injected (tests).
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>}
 */
export async function shareOrDownload(blob, filename = 'wazo.png', { title = '', nav = globalThis.navigator, doc = globalThis.document } = {}) {
  try {
    if (nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && typeof File === 'function') {
      const file = new File([blob], filename, { type: blob.type || 'image/png' });
      if (nav.canShare({ files: [file] })) {
        await nav.share(title ? { files: [file], title } : { files: [file] });
        return 'shared';
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return 'cancelled'; // the player closed the share sheet
  }
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  doc.body.appendChild(a);
  a.click();
  a.remove();
  const t = setTimeout(() => URL.revokeObjectURL(url), 10000);
  if (t && typeof t.unref === 'function') t.unref(); // Node (tests): do not hold the process
  return 'downloaded';
}
