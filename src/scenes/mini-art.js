// Wazo — small procedural pixel art for the scenes (ghost hand, need icons, the
// warming heart of the egg, the observation ring). Pixel exact, no smoothing.

import { PIXEL_ICONS, PIXEL_COLORS, HAND_HOTSPOT, mapRuns } from '../ui/pixel-icons.js';

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Offscreen canvas of a pixel map of src/ui/pixel-icons.js. */
export function mapCanvas(name) {
  if (cache.has(name)) return cache.get(name);
  const rows = PIXEL_ICONS[name];
  const w = Math.max(...rows.map((r) => r.length));
  const c = canvas(w, rows.length);
  const g = c.getContext('2d');
  for (const r of mapRuns(rows, PIXEL_COLORS)) {
    g.fillStyle = r.color;
    g.fillRect(r.x, r.y, r.w, 1);
  }
  cache.set(name, c);
  return c;
}

/** Draw the ghost hand with its fingertip on (x, y). */
export function drawHand(ctx, x, y, alpha = 0.9) {
  const c = mapCanvas('hand');
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(c, Math.round(x) - HAND_HOTSPOT.x, Math.round(y) - HAND_HOTSPOT.y);
  ctx.globalAlpha = prev;
}

/** 8x8 need icon ('satiety' | 'clean' | 'fun'). */
export function needIcon(need) {
  return mapCanvas(need === 'clean' ? 'needClean' : need === 'fun' ? 'needFun' : 'needSatiety');
}

// ---------------------------------------------------------------------------
// Warming heart: a big pixel heart around the egg that fills from the bottom.

const HEART_W = 45;
const HEART_H = 41;

function heartMask() {
  const mask = new Uint8Array(HEART_W * HEART_H);
  for (let j = 0; j < HEART_H; j++) {
    for (let i = 0; i < HEART_W; i++) {
      const x = ((i + 0.5) / HEART_W) * 2.6 - 1.3;
      const y = 1.25 - ((j + 0.5) / HEART_H) * 2.55;
      const a = x * x + y * y - 1;
      mask[j * HEART_W + i] = a * a * a - x * x * y * y * y <= 0 ? 1 : 0;
    }
  }
  return mask;
}

let heartArt = null;

/** { outline, fill, w, h } canvases of the warming heart. */
export function getHeartArt() {
  if (heartArt) return heartArt;
  const mask = heartMask();
  const inside = (i, j) => i >= 0 && j >= 0 && i < HEART_W && j < HEART_H && mask[j * HEART_W + i] === 1;
  const outline = canvas(HEART_W, HEART_H);
  const fill = canvas(HEART_W, HEART_H);
  const go = outline.getContext('2d');
  const gf = fill.getContext('2d');
  for (let j = 0; j < HEART_H; j++) {
    for (let i = 0; i < HEART_W; i++) {
      if (!inside(i, j)) continue;
      const edge = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1);
      const inner = !edge && (!inside(i - 2, j) || !inside(i + 2, j) || !inside(i, j - 2) || !inside(i, j + 2));
      if (edge) {
        go.fillStyle = PIXEL_COLORS.K;
        go.fillRect(i, j, 1, 1);
      } else if (inner) {
        go.fillStyle = PIXEL_COLORS.W;
        go.fillRect(i, j, 1, 1);
      }
      if (!edge) {
        const light = i + j < HEART_W * 0.55 && (i * 7 + j * 3) % 11 === 0;
        gf.fillStyle = light ? PIXEL_COLORS.p : j < HEART_H * 0.45 ? '#f28aa8' : PIXEL_COLORS.P;
        gf.fillRect(i, j, 1, 1);
      }
    }
  }
  heartArt = { outline, fill, w: HEART_W, h: HEART_H };
  return heartArt;
}

/** Heart centred on (cx, cy), filled from the bottom up to `progress` (0..1). */
export function drawWarmHeart(ctx, cx, cy, progress, alpha = 1) {
  const art = getHeartArt();
  const x = Math.round(cx - art.w / 2);
  const y = Math.round(cy - art.h / 2);
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha * 0.55;
  ctx.drawImage(art.outline, x, y);
  ctx.globalAlpha = prev * alpha;
  const rows = Math.round(art.h * Math.max(0, Math.min(1, progress)));
  if (rows > 0) ctx.drawImage(art.fill, 0, art.h - rows, art.w, rows, x, y + art.h - rows, art.w, rows);
  if (progress > 0) ctx.drawImage(art.outline, x, y);
  ctx.globalAlpha = prev;
}

// ---------------------------------------------------------------------------
// Observation ring: pixel circle filled clockwise from the top.

const ringCache = new Map();

function ringPoints(r) {
  if (ringCache.has(r)) return ringCache.get(r);
  const seen = new Set();
  const pts = [];
  const steps = Math.ceil(2 * Math.PI * r * 3);
  for (let s = 0; s < steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    const x = Math.round(Math.sin(a) * r);
    const y = Math.round(-Math.cos(a) * r);
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pts.push({ x, y });
  }
  ringCache.set(r, pts);
  return pts;
}

/** Ring of radius r around (cx, cy), `progress` (0..1) of it lit. */
export function drawRing(ctx, cx, cy, r, progress) {
  const pts = ringPoints(r);
  const lit = Math.floor(pts.length * Math.max(0, Math.min(1, progress)));
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  ctx.fillStyle = 'rgba(46, 29, 38, 0.45)';
  for (const p of pts) ctx.fillRect(x0 + p.x, y0 + p.y, 1, 1);
  for (let i = 0; i < lit; i++) {
    const p = pts[i];
    ctx.fillStyle = PIXEL_COLORS.o;
    ctx.fillRect(x0 + p.x, y0 + p.y, 1, 1);
    ctx.fillStyle = PIXEL_COLORS.W;
    ctx.fillRect(x0 + Math.round(p.x * (r - 1) / r), y0 + Math.round(p.y * (r - 1) / r), 1, 1);
  }
}
