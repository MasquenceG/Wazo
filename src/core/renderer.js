/**
 * Pixel-perfect screen: a 180x320 logical canvas scaled by the largest integer
 * factor in PHYSICAL pixels, centred, with an HTML #ui layer laid exactly on
 * top. Plus sprite drawing helpers (integer positions, no smoothing), and the
 * photo mode helpers of v1.1 (capturePNG, shareOrDownload, photoFilename):
 * everything stays on the device, nothing is sent over the network.
 */

export const WIDTH = 180;
export const HEIGHT = 320;

/**
 * @param {HTMLCanvasElement} canvasEl
 * @param {{ui?: HTMLElement, width?: number, height?: number}} [opts]
 * @returns {{canvas, ctx, ui, width, height, scale, dpr, cssScale, rect:{left,top,width,height},
 *           toLogical(clientX, clientY):{x,y}, onResize(cb):Function, resize():void, destroy():void}}
 *   scale = physical pixels per logical pixel (integer); cssScale = scale / dpr (CSS px per logical px).
 *   The CSS variable --px (= cssScale px) is set on <html> and on the ui layer.
 */
export function createScreen(canvasEl, { ui = null, width = WIDTH, height = HEIGHT } = {}) {
  canvasEl.width = width;
  canvasEl.height = height;
  const ctx = canvasEl.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const listeners = new Set();
  let mq = null;

  const screen = {
    canvas: canvasEl,
    ctx,
    ui,
    width,
    height,
    scale: 1,
    dpr: 1,
    cssScale: 1,
    rect: { left: 0, top: 0, width, height },
    toLogical(clientX, clientY) {
      const r = canvasEl.getBoundingClientRect();
      return {
        x: ((clientX - r.left) * width) / (r.width || 1),
        y: ((clientY - r.top) * height) / (r.height || 1),
      };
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
      listeners.clear();
    },
  };

  function place(el, left, top, w, h) {
    el.style.position = 'fixed';
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // +1e-6: fractional dpr (e.g. 2.0000000298) must not lose a whole step.
    const scale = Math.max(1, Math.floor(Math.min((vw * dpr) / width, (vh * dpr) / height) + 1e-6));
    const physW = width * scale;
    const physH = height * scale;
    // Offsets rounded to whole physical pixels so every logical pixel stays crisp.
    const left = Math.max(0, Math.floor((vw * dpr - physW) / 2)) / dpr;
    const top = Math.max(0, Math.floor((vh * dpr - physH) / 2)) / dpr;
    const cssW = physW / dpr;
    const cssH = physH / dpr;
    place(canvasEl, left, top, cssW, cssH);
    if (ui) {
      place(ui, left, top, cssW, cssH);
      ui.style.setProperty('--px', `${scale / dpr}px`);
    }
    document.documentElement.style.setProperty('--px', `${scale / dpr}px`);
    ctx.imageSmoothingEnabled = false;
    const changed = scale !== screen.scale || dpr !== screen.dpr || left !== screen.rect.left || top !== screen.rect.top;
    Object.assign(screen, { scale, dpr, cssScale: scale / dpr, rect: { left, top, width: cssW, height: cssH } });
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

/** Fills the whole canvas. */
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
 * Copies `canvas` (the 180x320 scene) into an off-screen canvas `scale` times
 * larger, nearest neighbour (no smoothing, exact pixels), and encodes it as PNG.
 * Draw the scene without the HUD into `canvas` before calling.
 * @returns {Promise<Blob>} image/png (720x1280 for the scene at x4)
 */
export function capturePNG(canvas, scale = 4) {
  try {
    const s = Math.max(1, Math.floor(scale) || 1);
    const { width: w, height: h } = canvas;
    const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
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
