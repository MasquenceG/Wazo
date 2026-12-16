/**
 * Sprite store. Reads assets/manifest.json; a listed id loads
 * assets/sprites/<id>.png (horizontal strip) + <id>.json, otherwise the
 * placeholder painter of the registry (src/data/sprites.js) is used.
 * Real sprites and placeholders go through the SAME path: RGBA buffer →
 * anchor markers read then erased → canvas; recolouring from that buffer,
 * cached per ramps combination.
 *
 *   await loadAssets(SPRITES, { base: './assets/' })
 *   getSprite(id)          → { id, frameW, frameH, frames:[{ms}], tags:{name:{from,to,dir}}, image, anchors, origin, source }
 *   getRecolored(id, ramps) (ramps = { body:[l,m,d], wing, belly, accent }, hex)
 *   spriteDataURL(id, frame = 0, ramps?, season?)   frame = index or tag name; season: version of the day
 * v1.2: seasonal layers (`layerOf` entries, no painter) absent from the manifest are empty
 * sprites (source 'absent'); seasonal versions of bg / fg: src/core/seasonal.js.
 */
import { extractAnchors, recolorPixels, rampsKey, tagMap, tagList } from './pixels.js';
import { Raster } from './raster.js';

const MAX_RECOLORED = 24;

const store = {
  registry: {},
  base: './assets/',
  entries: new Map(),
  info: new Map(), // id -> { source, warnings[] }
  dataUrls: new Map(),
  warned: new Set(),
};

function warnOnce(key, msg) {
  if (store.warned.has(key)) return;
  store.warned.add(key);
  console.warn(msg);
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null; // node (tests): pixels only
}

function toCanvas(data, w, h) {
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------------------
// Pure helpers (exported for tests)
// ---------------------------------------------------------------------------

/**
 * Paints every frame of a registry entry into a strip. → { data, width, height }
 * Seasonal entries (v1.2, `seasonal: true`) also get `season` (SeasonState or null) in the context.
 */
export function paintPlaceholder(def, id = '?', season = null) {
  const n = def.frames.length;
  const r = new Raster(def.frameW * n, def.frameH);
  if (typeof def.paint !== 'function') return { data: r.data, width: r.width, height: r.height }; // seasonal layer: no painter
  const tags = tagList(def.tags);
  for (let f = 0; f < n; f++) {
    const t = tags.find((tg) => f >= tg.from && f <= tg.to);
    try {
      const info = { frame: f, tag: t ? t.name : null, i: t ? f - t.from : f, n: t ? t.to - t.from + 1 : n };
      if (def.seasonal) info.season = season;
      def.paint(r.view(f * def.frameW, 0, def.frameW, def.frameH), info);
    } catch (err) {
      warnOnce(`paint:${id}:${f}`, `[assets] peintre de ${id} (frame ${f}) en erreur : ${err && err.message}`);
    }
  }
  return { data: r.data, width: r.width, height: r.height };
}

/**
 * Differences between a registry entry and a real JSON (only id, frameW/frameH
 * and tag names must match; frame count and durations come from the JSON).
 * @returns {string[]} messages (empty = consistent)
 */
export function compareMeta(def, meta) {
  if (!def) return ['absent du registre src/data/sprites.js'];
  const out = [];
  if (def.frameW !== meta.frameW || def.frameH !== meta.frameH) {
    out.push(`taille ${meta.frameW}x${meta.frameH} au lieu de ${def.frameW}x${def.frameH}`);
  }
  const want = Object.keys(def.tags || {});
  const got = tagList(meta.tags).map((t) => t.name);
  const missing = want.filter((t) => !got.includes(t));
  const extra = got.filter((t) => !want.includes(t));
  if (missing.length) out.push(`tags absents : ${missing.join(', ')}`);
  if (extra.length) out.push(`tags inconnus : ${extra.join(', ')}`);
  return out;
}

/**
 * Common path for placeholders and real sprites. `pixels.data` is modified in
 * place (markers erased BEFORE any recolouring).
 */
export function buildSprite(id, meta, pixels, { source = 'placeholder', def = null } = {}) {
  const { frameW, frameH } = meta;
  const frames = (meta.frames || []).map((f) => ({ ms: f && f.ms > 0 ? f.ms : 100, ...(f && f.name ? { name: f.name } : {}) }));
  if (!frames.length) frames.push({ ms: 1000 });
  const tags = tagMap(meta.tags);
  let anchors = null;
  if (!def || def.anchors) {
    const res = extractAnchors(pixels.data, pixels.width, pixels.height, frameW, frameH, tags, frames.length);
    if (res.found || (def && def.anchors)) anchors = res.anchors;
  }
  const image = toCanvas(pixels.data, pixels.width, pixels.height);
  return {
    id,
    frameW,
    frameH,
    frames,
    tags,
    anchors,
    origin: def && def.origin ? def.origin : null,
    recolor: !!(def && def.recolor),
    source,
    image,
    data: pixels.data,
    width: pixels.width,
    height: pixels.height,
    recolored: new Map(),
  };
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`image introuvable : ${url}`));
    img.src = url;
  });
}

async function loadReal(id) {
  const url = `${store.base}sprites/${id}`;
  const [meta, img] = await Promise.all([
    fetch(`${url}.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${url}.json : HTTP ${r.status}`);
      return r.json();
    }),
    loadImage(`${url}.png`),
  ]);
  if (!(meta.frameW > 0) || !(meta.frameH > 0) || !Array.isArray(meta.frames)) throw new Error(`${url}.json : format invalide`);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const warnings = [];
  if (w !== meta.frameW * meta.frames.length || h !== meta.frameH) {
    warnings.push(`planche ${w}x${h} pour ${meta.frames.length} frame(s) de ${meta.frameW}x${meta.frameH}`);
  }
  const def = store.registry[id] || null;
  warnings.push(...compareMeta(def, meta));
  for (const t of tagList(meta.tags)) {
    if (t.from < 0 || t.to >= meta.frames.length || t.from > t.to) warnings.push(`tag ${t.name} hors bornes (${t.from}-${t.to})`);
  }
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;
  const sprite = buildSprite(id, meta, { data, width: w, height: h }, { source: 'real', def });
  if (warnings.length) console.warn(`[assets] ${id} : ${warnings.join(' ; ')} (le sprite réel est utilisé)`);
  return { sprite, warnings };
}

/**
 * Loads the manifest and the real sprites it lists. Never throws: a missing or
 * empty manifest (or a failing sprite) falls back to placeholders.
 * @returns {Promise<{real:string[], failed:string[]}>}
 */
export async function loadAssets(registry, { base = './assets/' } = {}) {
  store.registry = registry || {};
  store.base = base.endsWith('/') ? base : `${base}/`;
  store.entries.clear();
  store.info.clear();
  store.dataUrls.clear();
  let ids = [];
  try {
    const res = await fetch(`${store.base}manifest.json`, { cache: 'no-cache' });
    if (res.ok) {
      const text = await res.text();
      const json = text.trim() ? JSON.parse(text) : {};
      ids = Array.isArray(json.sprites) ? json.sprites.filter((s) => typeof s === 'string') : [];
    }
  } catch {
    ids = [];
  }
  const real = [];
  const failed = [];
  await Promise.all(ids.map(async (id) => {
    try {
      const { sprite, warnings } = await loadReal(id);
      store.entries.set(id, sprite);
      store.info.set(id, { source: 'real', warnings });
      real.push(id);
    } catch (err) {
      failed.push(id);
      console.warn(`[assets] ${id} : ${err && err.message} → placeholder`);
    }
  }));
  return { real, failed };
}

// ---------------------------------------------------------------------------
// Access
// ---------------------------------------------------------------------------

function missingSprite(id) {
  warnOnce(`missing:${id}`, `[assets] sprite inconnu : ${id}`);
  const r = new Raster(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) r.set(x, y, ((x >> 2) + (y >> 2)) % 2 ? '#ff00ff' : '#2e1d26');
  return buildSprite(id, { frameW: 16, frameH: 16, frames: [{ ms: 1000 }], tags: {} }, { data: r.data, width: 16, height: 16 }, { source: 'missing', def: { anchors: false } });
}

/** Sprite by id (real if loaded, otherwise placeholder painted on first use). */
export function getSprite(id) {
  let s = store.entries.get(id);
  if (s) return s;
  const def = store.registry[id];
  if (def && def.layerOf) {
    // v1.2 seasonal layer absent from the manifest: empty (transparent), no warning (fallbacks: src/core/seasonal.js)
    s = buildSprite(id, def, paintPlaceholder(def, id), { source: 'absent', def: { anchors: false } });
    store.info.set(id, { source: 'absent', warnings: [] });
  } else if (def) {
    s = buildSprite(id, def, paintPlaceholder(def, id), { source: 'placeholder', def });
    store.info.set(id, { source: 'placeholder', warnings: [] });
  } else {
    s = missingSprite(id);
  }
  store.entries.set(id, s);
  return s;
}

/** Recoloured copy (same meta and anchors), cached per ramps combination. */
export function getRecolored(id, ramps) {
  const base = getSprite(id);
  const key = rampsKey(ramps);
  if (!key) return base;
  const cache = base.recolored;
  let s = cache.get(key);
  if (s) {
    cache.delete(key);
    cache.set(key, s); // LRU touch
    return s;
  }
  const data = new Uint8ClampedArray(base.data);
  recolorPixels(data, ramps);
  const image = toCanvas(data, base.width, base.height);
  s = { ...base, image, data: image ? null : data, recolored: null, ramps: key };
  cache.set(key, s);
  if (cache.size > MAX_RECOLORED) cache.delete(cache.keys().next().value);
  return s;
}

/** Anchor point of a frame ({x,y} in frame coordinates) or null (hidden). */
export function getAnchor(sprite, frame, slot) {
  const a = sprite && sprite.anchors && sprite.anchors[frame];
  return (a && a[slot]) || null;
}

/** Registry entry of an id (or null). */
export function getSpriteDef(id) {
  return store.registry[id] || null;
}

/** True if the id was loaded from a real PNG (manifest). */
export function isRealSprite(id) {
  return (store.info.get(id) || {}).source === 'real' && store.entries.has(id);
}

// v1.2: seasonal versions (src/core/seasonal.js registers itself here: no import cycle).
let seasonalResolver = null;
export function setSeasonalResolver(fn) {
  seasonalResolver = typeof fn === 'function' ? fn : null;
  for (const k of [...store.dataUrls.keys()]) if (k.includes('|@')) store.dataUrls.delete(k);
}

/**
 * PNG data URL of one frame (index or tag name), for HTML icons. Cached.
 * season (v1.2): SeasonState → the version of the day of a seasonal sprite (Walk / Shop thumbnails).
 */
export function spriteDataURL(id, frame = 0, ramps = null, season = null) {
  const def = store.registry[id];
  const seasonal = !!(season && seasonalResolver && def && def.seasonal);
  const key = `${id}|${frame}|${rampsKey(ramps)}${seasonal ? `|@${season.key}${season.forced ? '!' : ''}` : ''}`;
  const cached = store.dataUrls.get(key);
  if (cached) return cached;
  const s = seasonal ? seasonalResolver(id, season) : ramps ? getRecolored(id, ramps) : getSprite(id);
  let f = typeof frame === 'string' ? (s.tags[frame] ? s.tags[frame].from : 0) : frame | 0;
  f = Math.max(0, Math.min(s.frames.length - 1, f));
  const c = makeCanvas(s.frameW, s.frameH);
  if (!c || !s.image || !c.toDataURL) return '';
  c.getContext('2d').drawImage(s.image, f * s.frameW, 0, s.frameW, s.frameH, 0, 0, s.frameW, s.frameH);
  const url = c.toDataURL('image/png');
  store.dataUrls.set(key, url);
  return url;
}

/** Every known id (registry + real sprites). */
export function listSprites() {
  return [...new Set([...Object.keys(store.registry), ...store.entries.keys()])].filter((id) => store.registry[id] || (store.info.get(id) || {}).source === 'real');
}

/** Debug info: { source: 'real'|'placeholder'|'missing', warnings: [] }. */
export function getSpriteInfo(id) {
  if (!store.info.has(id)) getSprite(id);
  return store.info.get(id) || { source: 'missing', warnings: [] };
}
