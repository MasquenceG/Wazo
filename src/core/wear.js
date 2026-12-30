/**
 * Worn accessories. art/acc/wear.lua draws each accessory for EVERY frame of the
 * bird (profile, front, back, asleep, open wing in front…) into one atlas:
 *   assets/wear/wear.png + wear.json
 *   { frames: 72, rects: [[x, y, w, h]…], items: { "acc.head.wool": { front, back } } }
 *   front / back = one entry per bird frame: [rect index, x, y] (frame coordinates, may be
 *   negative) or 0 (nothing), or null (the accessory has no such layer).
 * `back` goes behind the bird (far ear, cape seen from the front), `front` over it.
 *
 * Without the atlas (or with the placeholder bird, whose poses differ), the 16x16
 * icon is pasted on the anchor of the frame, as before v1.4.
 */
import { drawSprite, drawAnchored } from './renderer.js';
import { getSprite, getAnchor } from './assets.js';

const SLOTS = ['neck', 'head']; // the hat over the collar

let atlas = null; // { image, frames, rects, items }

/** Checks the JSON of the atlas. Pure. @returns {string|null} what is wrong, or null */
export function checkWear(json) {
  if (!json || !(json.frames > 0) || !Array.isArray(json.rects) || !json.items) return 'format invalide';
  for (const [id, it] of Object.entries(json.items)) {
    for (const layer of ['front', 'back']) {
      const list = it[layer];
      if (list === null) continue;
      if (!Array.isArray(list) || list.length !== json.frames) return `${id} : calque ${layer} incomplet`;
      if (list.some((c) => c && !json.rects[c[0]])) return `${id} : image inconnue dans ${layer}`;
    }
  }
  return null;
}

/** Sets (or clears) the atlas in use. */
export function setWear(json, image) {
  atlas = json && image ? { ...json, image } : null;
}

/** Loads the atlas. Never throws: false = fallback to the icons. */
export async function loadWear(base = './assets/') {
  setWear(null);
  try {
    const url = `${base.endsWith('/') ? base : `${base}/`}wear/wear`;
    const image = new Image();
    const [json] = await Promise.all([
      fetch(`${url}.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))),
      new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('image introuvable'));
        image.src = `${url}.png`;
      }),
    ]);
    const bad = checkWear(json);
    if (bad) throw new Error(bad);
    setWear(json, image);
    return true;
  } catch (err) {
    console.warn(`[wear] ${err && err.message} → icônes`);
    return false;
  }
}

/**
 * Where a layer of an accessory goes. Pure.
 * @returns {{sx,sy,w,h,x,y}|null} source rectangle, position in the bird's box (flip included)
 */
export function wornCell(data, id, layer, frame, { flip = false, birdW = 48 } = {}) {
  const list = data && data.items[id] && data.items[id][layer];
  const c = list && list[frame];
  if (!c) return null;
  const [sx, sy, w, h] = data.rects[c[0]];
  return { sx, sy, w, h, x: flip ? birdW - c[1] - w : c[1], y: c[2] };
}

function drawLayer(ctx, id, layer, frame, x, y, { flip, alpha, birdW }) {
  const c = wornCell(atlas, id, layer, frame, { flip, birdW });
  if (!c) return;
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  if (flip) {
    ctx.save();
    ctx.translate(x + c.x + c.w, y + c.y);
    ctx.scale(-1, 1);
    ctx.drawImage(atlas.image, c.sx, c.sy, c.w, c.h, 0, 0, c.w, c.h);
    ctx.restore();
  } else {
    ctx.drawImage(atlas.image, c.sx, c.sy, c.w, c.h, x + c.x, y + c.y, c.w, c.h);
  }
  ctx.globalAlpha = prev;
}

/** The bird (top-left corner at x, y) with what it wears: back layers, bird, front layers. */
export function drawDressed(ctx, sprite, frame, x, y, equip, { flip = false, alpha = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const birdW = sprite.frameW;
  const ids = equip ? SLOTS.map((slot) => equip[slot]) : [];
  const worn = (id) => !!(id && atlas && atlas.items[id] && sprite.source === 'real' && atlas.frames === sprite.frames.length);
  const opts = { flip, alpha, birdW };
  for (const id of ids) if (worn(id)) drawLayer(ctx, id, 'back', frame, x, y, opts);
  drawSprite(ctx, sprite, frame, x, y, { flip, alpha });
  ids.forEach((id, i) => {
    if (!id) return;
    if (worn(id)) drawLayer(ctx, id, 'front', frame, x, y, opts);
    else drawAnchored(ctx, getSprite(id), getAnchor(sprite, frame, SLOTS[i]), x, y, flip, { birdW, alpha });
  });
}
