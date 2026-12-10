/**
 * Pixel-perfect screen: a 180x320 logical canvas scaled by the largest integer
 * factor in PHYSICAL pixels, centred, with an HTML #ui layer laid exactly on
 * top. Plus sprite drawing helpers (integer positions, no smoothing).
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
