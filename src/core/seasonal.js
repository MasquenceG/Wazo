/**
 * Seasonal versions of the sprites (v1.2, ARCHITECTURE.md § Saisons, TECH.md « Variantes
 * saisonnières des décors »). Generic engine: knows neither decors nor named parameters
 * beyond what configureSeasonal() gives it; imports neither src/data nor src/game.
 *
 *   configureSeasonal({ keyColors, layers, layerOrder, regions })   once at boot
 *   getSeasonalSprite(id, season)   version of the day (LRU 18 by id@key); non seasonal / null → getSprite(id)
 *   prepareSeasonal(ids, season)    paints the missing versions in background tasks → Promise
 *   isSeasonalReady(id, season)     already in the cache?
 *   snowCapped(id, level)           props / perches / pots with a generated snow cap (cache id@level)
 *   composeSeasonal(...)            pure composition of a real base + layers (+ fallbacks), tested
 */
import { getSprite, getSpriteDef, isRealSprite, buildSprite, paintPlaceholder, setSeasonalResolver } from './assets.js';
import { tagList } from './pixels.js';
import { Raster, bayer, ellipse } from './raster.js';
import {
  FROST, skyColors, tone, hash2, seedOf, snowGround, snowCap, iceSheet, windowFrost, snowCapPixels,
} from './placeholders/season-kit.js';

const MAX_SEASONAL = 18; // the 7 decors and their foregrounds of the day (14) + 2 of another day
const config = { keyColors: {}, layers: {}, layerOrder: [], regions: {} };
const lru = new Map(); // `${id}@${key}` -> sprite
const capped = new Map(); // `${id}@${level}` -> sprite
const groupsCache = new Map(); // `${layerId}#${frame}` -> groups of the layer frame

/** Cache key of a SeasonState: 'MM-DD' (+ '!' when forced). */
export function seasonKey(season) {
  return season ? `${season.key}${season.forced ? '!' : ''}` : 'ref';
}

/**
 * @param {{ keyColors?: object, layers?: object, layerOrder?: string[], regions?: object }} cfg
 *   keyColors: { material: [hex…] } ; layers: { name: { kind, tags: { tag: { param, times?, invert?, from, full } } } } ;
 *   layerOrder: ['snow.light', …] ; regions: { 'bg.window': { glass: [[x0, y0, x1, y1]…] }, 'bg.pond': { openWater } }
 */
export function configureSeasonal({ keyColors = {}, layers = {}, layerOrder = [], regions = {} } = {}) {
  config.keyColors = keyColors;
  config.layers = layers;
  config.layerOrder = layerOrder;
  config.regions = regions;
  lru.clear();
  groupsCache.clear();
  setSeasonalResolver(getSeasonalSprite);
}

/**
 * Regions of the decors for the fallbacks (generic: reads `id`, `regions`, `points` of the
 * decor definitions it is given); the frosted panes keep clear of the feeder and visitors.
 */
export function seasonRegions(decors = []) {
  const out = {};
  for (const d of decors) {
    if (!d.regions) continue;
    const r = { ...d.regions };
    if (r.glass && d.points) r.frostAvoid = [d.points.feeder, ...(d.points.visitors || [])].filter(Boolean);
    out[d.id] = r;
  }
  return out;
}

/** Coverage of a layer tag: clamp((v − from) / (full − from)) with v = p[param] (× p[times], 1 − v if invert). */
export function layerCoverage(rule, p) {
  if (!rule || !p) return 0;
  let v = p[rule.param] ?? 0;
  if (rule.times) v *= p[rule.times] ?? 0;
  if (rule.invert) v = 1 - v;
  const c = (v - rule.from) / (rule.full - rule.from);
  return Math.max(0, Math.min(1, c));
}

/** 8-connected groups of opaque pixels of a frame: [{ first: [x, y], pts: Int32Array of indices }]. */
export function pixelGroups(data, width, height, x0 = 0, w = width) {
  const seen = new Uint8Array(w * height);
  const groups = [];
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < height && data[(y * width + x0 + x) * 4 + 3] >= 128;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < w; x++) {
      if (seen[y * w + x] || !op(x, y)) continue;
      const pts = [];
      const stack = [y * w + x];
      seen[y * w + x] = 1;
      while (stack.length) {
        const k = stack.pop();
        pts.push(k);
        const px = k % w;
        const py = (k - px) / w;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = px + dx;
            const ny = py + dy;
            if ((dx || dy) && op(nx, ny) && !seen[ny * w + nx]) {
              seen[ny * w + nx] = 1;
              stack.push(ny * w + nx);
            }
          }
        }
      }
      groups.push({ first: [x, y], pts: Int32Array.from(pts) });
    }
  }
  return groups;
}

const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/**
 * Composition of a real seasonal sprite (pure, one frame): remapped base, present layers in
 * the configured order, fallbacks for the absent ones (TECH.md).
 * @param {{ data: Uint8ClampedArray, width: number, height: number }} base one frame, RGBA
 * @param {object} season SeasonState
 * @param {{ id?: string, keyColors?: object, layers?: object, layerOrder?: string[], regions?: object,
 *   present?: Record<string, Record<string, {data, width, height, groups?}>> }} opts
 *   present: layer name → tag → RGBA frame of the real layer (same size as the base)
 * @returns {Raster}
 */
export function composeSeasonal(base, season, { id = '', keyColors = {}, layers = {}, layerOrder = [], regions = {}, present = {} } = {}) {
  const { width: w, height: h } = base;
  const r = new Raster(w, h);
  r.data.set(base.data);
  // 1. classes of the key colours (on the base) and remapping to the ramps of the day
  const keyIndex = new Map();
  for (const [mat, list] of Object.entries(keyColors)) {
    list.forEach((hex, i) => {
      const [cr, cg, cb] = hexRgb(hex);
      const k = (cr << 16) | (cg << 8) | cb;
      if (!keyIndex.has(k)) keyIndex.set(k, { mat, i });
    });
  }
  const cls = new Array(w * h).fill(null);
  const sky = season.ramps.sky ? skyColors(season.ramps.sky) : null;
  const leafRamp = season.ramps.leaf;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (base.data[o + 3] < 128) continue;
      const k = (base.data[o] << 16) | (base.data[o + 1] << 8) | base.data[o + 2];
      const hit = keyIndex.get(k);
      if (!hit) continue;
      cls[y * w + x] = hit;
      const ramp = season.ramps[hit.mat];
      if (!ramp) continue;
      let c;
      if (hit.mat === 'sky') c = sky[Math.min(hit.i, sky.length - 1)];
      else if (hit.mat === 'leaf') {
        const turned = ramp.t >= 1 || (ramp.t > 0 && hash2(x >> 2, y >> 2, 4242) < ramp.t);
        c = (turned ? ramp.to : ramp.from)[Math.min(hit.i, ramp.to.length - 1)];
      } else c = tone(ramp, hit.i, x, y);
      r.set(x, y, c);
    }
  }
  const is = (x, y, mats) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const c = cls[y * w + x];
    return !!c && mats.includes(c.mat);
  };
  const opaque = (x, y) => x >= 0 && y >= 0 && x < w && y < h && r.data[(y * w + x) * 4 + 3] >= 128;
  const p = season.p;
  const reg = regions[id] || {};
  const done = new Set();
  const remapped = r.data.slice(); // the frost fallback only touches pixels no layer nor snow has covered
  const untouched = (o) => r.data[o] === remapped[o] && r.data[o + 1] === remapped[o + 1] && r.data[o + 2] === remapped[o + 2];
  // 2. layers in order (present → drawn by coverage; absent → fallback once per layer)
  for (const entry of layerOrder) {
    const [name, tag] = entry.split('.');
    const def = layers[name];
    if (!def) continue;
    const frame = present[name] && present[name][tag];
    if (frame) {
      const c = layerCoverage(def.tags[tag], p);
      if (c <= 0) continue;
      if (def.kind === 'surface') {
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const o = (y * w + x) * 4;
            if (frame.data[o + 3] < 128 || !(bayer(x >> 1, y >> 1) < c)) continue;
            r.data[o] = frame.data[o];
            r.data[o + 1] = frame.data[o + 1];
            r.data[o + 2] = frame.data[o + 2];
            r.data[o + 3] = 255;
          }
        }
      } else {
        const groups = frame.groups || pixelGroups(frame.data, w, h);
        for (const g of groups) {
          if (!(hash2(g.first[0], g.first[1], seedOf(`${id}:${name}.${tag}`)) < c)) continue;
          for (const k of g.pts) {
            const o = k * 4;
            r.data[o] = frame.data[o];
            r.data[o + 1] = frame.data[o + 1];
            r.data[o + 2] = frame.data[o + 2];
            r.data[o + 3] = 255;
          }
        }
      }
      continue;
    }
    if (present[name] || done.has(name)) continue; // a layer with only some tags: no fallback for the others
    done.add(name);
    if (name === 'snow' && p.snow > 0) {
      const ground = (x, y) => is(x, y, ['grass', 'meadow', 'far']);
      snowGround(r, { mask: ground, snow: p.snow, seed: id || 'seasonal' });
      // caps on every opaque pixel whose pixel above is sky (or transparent): top edges of the solid shapes
      const solid = (x, y) => opaque(x, y) && !is(x, y, ['sky']);
      snowCap(r, { shape: (x, y) => solid(x, y) && y > 0, snow: p.snow, seed: `${id}:caps` });
    } else if (name === 'ice' && p.ice > 0) {
      const water = (x, y) => is(x, y, ['water']);
      const ow = reg.openWater;
      const open = ow ? ellipse(ow.cx, ow.cy, ow.rx, ow.ry) : null;
      const dBank = (x, y) => {
        let up = 0;
        while (water(x, y - up - 1)) up++;
        let down = 0;
        while (water(x, y + down + 1)) down++;
        return Math.min(up, down);
      };
      iceSheet(r, { water, dBank, ice: p.ice, open, seed: id || 'seasonal', snow: p.snow });
    } else if (name === 'frost' && p.frost > 0) {
      const k = 0.1 * p.frost; // irregular rime, as frostSpeckle of the placeholders
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = cls[y * w + x];
          if (c && c.mat === 'grass' && c.i === 0 && hash2(x, y, 6151) < 2.5 * k && untouched((y * w + x) * 4)) r.set(x, y, FROST.light); // not on the snow
        }
      }
      for (const [x0, y0, x1, y1] of reg.glass || []) windowFrost(r, { x0, y0, x1, y1 }, p.frost, { avoid: reg.frostAvoid || [] });
    }
    // bare / flowers / fruit / autumn absent: no fallback (the foliage stays, remapped; no element)
  }
  return r;
}

/** Real layer frames of `id` by layer name and tag (only the loaded ones). */
function presentLayers(id) {
  const out = {};
  for (const name of Object.keys(config.layers)) {
    const lid = `${id}.${name}`;
    if (!isRealSprite(lid)) continue;
    const s = getSprite(lid);
    const tags = {};
    for (const t of tagList(s.tags)) {
      const key = `${lid}#${t.from}`;
      const data = new Uint8ClampedArray(s.frameW * s.frameH * 4);
      for (let y = 0; y < s.frameH; y++) {
        const src = (y * s.width + t.from * s.frameW) * 4;
        data.set(s.data.subarray(src, src + s.frameW * 4), y * s.frameW * 4);
      }
      let groups = groupsCache.get(key);
      if (!groups && config.layers[name].kind === 'elements') {
        groups = pixelGroups(data, s.frameW, s.frameH);
        groupsCache.set(key, groups);
      }
      tags[t.name] = { data, width: s.frameW, height: s.frameH, groups };
    }
    out[name] = tags;
  }
  return out;
}

function buildSeasonal(id, def, season) {
  if (isRealSprite(id)) {
    const s = getSprite(id);
    const data = new Uint8ClampedArray(s.frameW * s.frameH * 4);
    for (let y = 0; y < s.frameH; y++) data.set(s.data.subarray(y * s.width * 4, (y * s.width + s.frameW) * 4), y * s.frameW * 4);
    const r = composeSeasonal({ data, width: s.frameW, height: s.frameH }, season, {
      id, keyColors: config.keyColors, layers: config.layers, layerOrder: config.layerOrder, regions: config.regions, present: presentLayers(id),
    });
    return buildSprite(id, { frameW: s.frameW, frameH: s.frameH, frames: [s.frames[0]], tags: {} }, { data: r.data, width: r.width, height: r.height }, { source: 'real', def: { anchors: false } });
  }
  return buildSprite(id, def, paintPlaceholder(def, id, season), { source: 'placeholder', def });
}

/** Version of the day of a sprite (same shape as getSprite). */
export function getSeasonalSprite(id, season) {
  const def = getSpriteDef(id);
  if (!season || !def || !def.seasonal) return getSprite(id);
  const key = `${id}@${seasonKey(season)}`;
  let s = lru.get(key);
  if (s) {
    lru.delete(key);
    lru.set(key, s);
    return s;
  }
  s = buildSeasonal(id, def, season);
  lru.set(key, s);
  if (lru.size > MAX_SEASONAL) lru.delete(lru.keys().next().value);
  return s;
}

/** Is the version of the day already prepared? (non seasonal ids: always) */
export function isSeasonalReady(id, season) {
  const def = getSpriteDef(id);
  if (!season || !def || !def.seasonal) return true;
  return lru.has(`${id}@${seasonKey(season)}`);
}

const idle = (fn) => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => fn(), { timeout: 200 });
  else setTimeout(fn, 50);
};

/** Prepares the missing versions one per background task; resolves when all are ready. */
export function prepareSeasonal(ids, season) {
  const todo = [...new Set(ids.filter(Boolean))].filter((id) => !isSeasonalReady(id, season));
  if (!todo.length) return Promise.resolve();
  return new Promise((resolve) => {
    const step = () => {
      const id = todo.shift();
      try {
        getSeasonalSprite(id, season);
      } catch (err) {
        console.warn(`[seasonal] ${id} : ${err && err.message}`);
      }
      if (todo.length) idle(step);
      else resolve();
    };
    idle(step);
  });
}

/** Sprite with a generated snow cap (level 0-3), every frame, anchors and origin kept. */
export function snowCapped(id, level) {
  const base = getSprite(id);
  if (!(level > 0) || !base.data) return base;
  const key = `${id}@${level}`;
  let s = capped.get(key);
  if (s && s.baseRef === base) return s;
  const data = snowCapPixels(base.data, base.width, base.height, base.frameW, level);
  const image = buildSprite(id, { frameW: base.frameW, frameH: base.frameH, frames: base.frames, tags: {} }, { data, width: base.width, height: base.height }, { source: base.source, def: { anchors: false } }).image;
  s = { ...base, image, data, recolored: new Map(), baseRef: base };
  capped.set(key, s);
  return s;
}

/** Debug (gallery): clears the caches. */
export function clearSeasonalCaches() {
  lru.clear();
  capped.clear();
}
