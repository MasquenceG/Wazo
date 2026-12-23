// Wazo — shared drawing of the world: decor, perch, props, the bird with its
// accessories, tint. Every position is in logical pixels (180x320), integers.

import { getSprite, getAnchor } from '../core/assets.js';
import { getSeasonalSprite, snowCapped } from '../core/seasonal.js';
import { drawSprite, drawAnchored, drawShadow } from '../core/renderer.js';
import { TUNING } from '../data/tuning.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { localSnow } from '../game/climate.js';
import { snowCapLevel } from '../game/ambience.js';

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

/**
 * Decor of the day (v1.2: `nature` = SeasonState shown, null = summer of reference).
 * `warm` (Rebord, GDD §4.9): alpha of the warm #ffd8a0 veil over the inside, never the glass.
 */
export function drawDecor(ctx, decorId, nature = null, warm = 0) {
  shownNature = nature;
  drawSprite(ctx, getSeasonalSprite(decorId, nature), 0, 0, 0);
  if (warm > 0) drawWarmVeil(ctx, decorId, warm);
}

export function drawForeground(ctx, decorId, nature = null, warm = 0) {
  const fg = getSeasonalSprite(decorDef(decorId).fg, nature);
  if (!(warm > 0)) {
    drawSprite(ctx, fg, 0, 0, H - fg.frameH);
    return;
  }
  drawSprite(ctx, warmedSprite(fg, warm), 0, 0, H - fg.frameH);
}

/** Season of the decor drawn last: the props of a decor with its own climate follow it (v1.3). */
let shownNature = null;

/**
 * Snow cap level of the props of a decor (Rebord: inside, nothing but the feeder ; Bord de mer
 * and Montagne: their own snow cover, src/game/climate.js, whatever the lowland `level`).
 */
export function propCap(decorId, level, id) {
  const { climate } = decorDef(decorId);
  if (climate && shownNature) return snowCapLevel(localSnow(shownNature.p, climate));
  if (!(level > 0)) return 0;
  return decorDef(decorId).indoor && id !== 'prop.feeder' ? 0 : level;
}

/** Sprite of a prop / perch with the snow cap of the day (level 0-3). */
export function propSprite(id, level = 0) {
  return level > 0 ? snowCapped(id, level) : getSprite(id);
}

function drawWarmVeil(ctx, decorId, alpha) {
  const glass = (decorDef(decorId).regions || {}).glass || [];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  for (const [x0, y0, x1, y1] of glass) ctx.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  ctx.clip('evenodd');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = WARM;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

const WARM = '#ffd8a0';
const warmCache = new Map();

/** Copy of a sprite with the warm veil on its opaque pixels only (foreground of the Rebord). */
function warmedSprite(s, alpha) {
  const key = `${s.id}@${alpha}`;
  let w = warmCache.get(key);
  if (w && w.base === s) return w;
  if (typeof document === 'undefined' || !s.image) return s;
  const c = document.createElement('canvas');
  c.width = s.width;
  c.height = s.height;
  const g = c.getContext('2d');
  g.drawImage(s.image, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = alpha;
  g.fillStyle = WARM;
  g.fillRect(0, 0, c.width, c.height);
  w = { ...s, image: c, base: s };
  warmCache.set(key, w);
  if (warmCache.size > 4) warmCache.delete(warmCache.keys().next().value);
  return w;
}

export function drawPerch(ctx, decorId, perchId, t, cap = 0) {
  const p = decorDef(decorId).points.perch;
  drawAt(ctx, propSprite(perchId, propCap(decorId, cap, perchId)), 0, p.x, p.y + perchSway(perchId, t));
}

/** Nest at the decor's nest point; full = glowing (today's find). */
export function drawNest(ctx, decorId, full, t, at = null, cap = 0) {
  const s = propSprite('prop.nest', propCap(decorId, cap, 'prop.nest'));
  const p = at || decorDef(decorId).points.nest;
  let frame = tagFrame(s, 'empty');
  if (full && s.tags.full) {
    const tg = s.tags.full;
    frame = tg.from + (Math.floor(t / (s.frames[tg.from].ms || 300)) % (tg.to - tg.from + 1));
  }
  drawAt(ctx, s, frame, p.x, p.y);
}

export function drawFeeder(ctx, decorId, full, cap = 0) {
  const s = propSprite('prop.feeder', propCap(decorId, cap, 'prop.feeder'));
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
