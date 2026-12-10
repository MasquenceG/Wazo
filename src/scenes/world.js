// Wazo — shared drawing of the world: decor, perch, props, the bird with its
// accessories, tint. Every position is in logical pixels (180x320), integers.

import { getSprite, getAnchor } from '../core/assets.js';
import { drawSprite, drawAnchored, drawShadow } from '../core/renderer.js';
import { TUNING } from '../data/tuning.js';
import { DECORS, PERCHES } from '../data/decors.js';

export const W = 180;
export const H = 320;
export const FEET = TUNING.bird.feet; // feet point inside the 48x48 bird frame

const DECOR_BY_ID = new Map(DECORS.map((d) => [d.id, d]));
const PERCH_BY_ID = new Map(PERCHES.map((p) => [p.id, p]));

export function decorDef(id) {
  return DECOR_BY_ID.get(id) || DECORS[0];
}

export function perchDef(id) {
  return PERCH_BY_ID.get(id) || PERCHES[0];
}

/** Frame index of a tag (first frame), or 0. */
export function tagFrame(sprite, tag) {
  return sprite.tags[tag] ? sprite.tags[tag].from : 0;
}

/** Draw a sprite with its `origin` (feet / base) on (x, y). */
export function drawAt(ctx, sprite, frame, x, y, opts = {}) {
  const o = sprite.origin || { x: Math.floor(sprite.frameW / 2), y: sprite.frameH - 1 };
  drawSprite(ctx, sprite, frame, Math.round(x) - o.x, Math.round(y) - o.y, opts);
}

/** Vertical sway (0 or 1 px, pingpong) of swinging perches at time t (ms). */
export function perchSway(perchId, t) {
  if (!perchDef(perchId).sway) return 0;
  return Math.floor(t / 700) % 2;
}

export function drawDecor(ctx, decorId) {
  drawSprite(ctx, getSprite(decorId), 0, 0, 0);
}

export function drawForeground(ctx, decorId) {
  const fg = getSprite(decorDef(decorId).fg);
  drawSprite(ctx, fg, 0, 0, H - fg.frameH);
}

export function drawPerch(ctx, decorId, perchId, t) {
  const p = decorDef(decorId).points.perch;
  drawAt(ctx, getSprite(perchId), 0, p.x, p.y + perchSway(perchId, t));
}

/** Nest at the decor's nest point; full = glowing (today's find). */
export function drawNest(ctx, decorId, full, t, at = null) {
  const s = getSprite('prop.nest');
  const p = at || decorDef(decorId).points.nest;
  let frame = tagFrame(s, 'empty');
  if (full && s.tags.full) {
    const tg = s.tags.full;
    frame = tg.from + (Math.floor(t / (s.frames[tg.from].ms || 300)) % (tg.to - tg.from + 1));
  }
  drawAt(ctx, s, frame, p.x, p.y);
}

export function drawFeeder(ctx, decorId, full) {
  const s = getSprite('prop.feeder');
  const p = decorDef(decorId).points.feeder;
  drawAt(ctx, s, tagFrame(s, full ? 'full' : 'empty'), p.x, p.y);
}

/**
 * The bird recolored, feet on (footX, footY), with its accessories.
 * @param {object} sprite recolored bird sprite
 * @param {{ flip?: boolean, equip?: {head?: string, neck?: string}, shadow?: boolean, shadowY?: number, alpha?: number }} [opts]
 */
export function drawBird(ctx, sprite, frame, footX, footY, { flip = false, equip = null, shadow = true, shadowY = null, alpha = 1 } = {}) {
  const x = Math.round(footX) - FEET.x;
  const y = Math.round(footY) - FEET.y;
  if (shadow) drawShadow(ctx, footX, shadowY ?? footY, 18);
  drawSprite(ctx, sprite, frame, x, y, { flip, alpha });
  if (!equip) return;
  for (const slot of ['neck', 'head']) {
    const id = equip[slot];
    if (!id) continue;
    drawAnchored(ctx, getSprite(id), getAnchor(sprite, frame, slot), x, y, flip, { birdW: sprite.frameW, alpha });
  }
}

/** Colored veil over the whole scene ({ color, alpha } or null). */
export function drawTint(ctx, tint) {
  if (!tint || !(tint.alpha > 0)) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = tint.alpha;
  ctx.fillStyle = tint.color;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = prev;
}

/** Black veil (mini-game background: 25 %; fades). */
export function darken(ctx, alpha) {
  if (!(alpha > 0)) return;
  ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, alpha)})`;
  ctx.fillRect(0, 0, W, H);
}
