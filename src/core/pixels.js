/**
 * Pure pixel utilities (no DOM): colour parsing, key-colour recolouring and
 * anchor markers. Shared by assets.js (browser) and the unit tests (node).
 * Buffers are RGBA Uint8ClampedArray in ImageData layout.
 *
 * Contract: docs/TECH.md, "Recoloration de l'oiseau" and "Pixels marqueurs".
 */

/** Exact key colours (light, mid, dark) per recolourable zone. */
export const KEY_RAMPS = Object.freeze({
  body: Object.freeze(['#ff8080', '#e04040', '#a02020']),
  wing: Object.freeze(['#80a0ff', '#4060e0', '#2030a0']),
  belly: Object.freeze(['#ffff90', '#e0e040', '#a0a020']),
  accent: Object.freeze(['#ff90ff', '#e040e0', '#a020a0']),
});

export const ZONES = Object.freeze(['body', 'wing', 'belly', 'accent']);

/** Reserved marker colours: never used anywhere else. */
export const MARKERS = Object.freeze({ head: '#00ff00', neck: '#00ffff' });
export const ANCHOR_SLOTS = Object.freeze(['head', 'neck']);

const colorCache = new Map();

/**
 * Parses '#rgb', '#rgba', '#rrggbb', '#rrggbbaa' (or an [r,g,b,a] array).
 * Returns a frozen [r, g, b, a] array, or null for null/'transparent'.
 */
export function parseColor(c) {
  if (c == null || c === 'transparent') return null;
  if (typeof c !== 'string') return c;
  let v = colorCache.get(c);
  if (v) return v;
  let h = c.trim().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(h)) throw new Error(`Invalid colour: ${c}`);
  v = Object.freeze([
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255,
  ]);
  colorCache.set(c, v);
  return v;
}

export function toHex(r, g, b) {
  return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
}

/** 24-bit integer key of an RGB triple. */
export function rgbKey(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

/**
 * Normalises a ramps object { body:[l,m,d], wing, belly, accent } to
 * lowercase '#rrggbb' strings. Missing or malformed zones are dropped
 * (they keep their key colours).
 */
export function normalizeRamps(ramps) {
  const out = {};
  if (!ramps) return out;
  for (const zone of ZONES) {
    const ramp = ramps[zone];
    if (!Array.isArray(ramp) || ramp.length < 3) continue;
    out[zone] = ramp.slice(0, 3).map((c) => {
      const v = parseColor(c);
      if (!v) throw new Error(`Invalid ramp colour for ${zone}: ${c}`);
      return toHex(v[0], v[1], v[2]);
    });
  }
  return out;
}

/** Stable cache key for a ramps combination ('' when nothing is recoloured). */
export function rampsKey(ramps) {
  const n = normalizeRamps(ramps);
  return ZONES.filter((z) => n[z]).map((z) => `${z}:${n[z].join(',')}`).join('|');
}

/** Map<rgbKey(key colour), [r,g,b] target>. */
export function buildRecolorMap(ramps) {
  const n = normalizeRamps(ramps);
  const map = new Map();
  for (const zone of ZONES) {
    if (!n[zone]) continue;
    KEY_RAMPS[zone].forEach((key, i) => {
      const k = parseColor(key);
      const t = parseColor(n[zone][i]);
      map.set(rgbKey(k[0], k[1], k[2]), [t[0], t[1], t[2]]);
    });
  }
  return map;
}

/**
 * Replaces, in place, every non-transparent pixel whose RGB is exactly a key
 * colour. Alpha is preserved; every other colour is untouched.
 * @returns {number} number of pixels replaced
 */
export function recolorPixels(data, rampsOrMap) {
  const map = rampsOrMap instanceof Map ? rampsOrMap : buildRecolorMap(rampsOrMap);
  if (map.size === 0) return 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const t = map.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    if (t) {
      data[i] = t[0];
      data[i + 1] = t[1];
      data[i + 2] = t[2];
      n++;
    }
  }
  return n;
}

/** Converts tags given as an array [{name,from,to,dir}] or a map {name:{from,to,dir}} to an array. */
export function tagList(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => ({ name: t.name, from: t.from, to: t.to, dir: t.dir || 'forward' }));
  return Object.keys(tags).map((name) => ({ name, from: tags[name].from, to: tags[name].to, dir: tags[name].dir || 'forward' }));
}

/** Converts tags (array or map) to a map {name:{from,to,dir}} (first occurrence wins). */
export function tagMap(tags) {
  const out = {};
  for (const t of tagList(tags)) if (!(t.name in out)) out[t.name] = { from: t.from, to: t.to, dir: t.dir };
  return out;
}

function markerSlot(data, i, head, neck) {
  if (data[i + 3] !== 255) return null;
  if (data[i] === head[0] && data[i + 1] === head[1] && data[i + 2] === head[2]) return 'head';
  if (data[i] === neck[0] && data[i + 1] === neck[1] && data[i + 2] === neck[2]) return 'neck';
  return null;
}

/**
 * Finds the marker pixels of a horizontal strip.
 * @returns {Array<{head:{x,y}|null, neck:{x,y}|null, extras:Array<{x,y}>}>}
 *   per frame, frame-local coordinates. The first marker (top-left order) of
 *   each colour wins; duplicates are listed in `extras` (they get erased too).
 */
export function findMarkers(data, width, height, frameW, frameH, frameCount = Math.floor(width / frameW)) {
  const head = parseColor(MARKERS.head);
  const neck = parseColor(MARKERS.neck);
  const frames = [];
  for (let f = 0; f < frameCount; f++) frames.push({ head: null, neck: null, extras: [] });
  const maxX = Math.min(width, frameW * frameCount);
  const maxY = Math.min(height, frameH);
  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < maxX; x++) {
      const slot = markerSlot(data, (y * width + x) * 4, head, neck);
      if (!slot) continue;
      const f = Math.floor(x / frameW);
      const pos = { x: x - f * frameW, y };
      if (frames[f][slot]) frames[f].extras.push(pos);
      else frames[f][slot] = pos;
    }
  }
  return frames;
}

const NEIGHBORS = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];

/**
 * Replaces the pixel (x, y) (absolute strip coordinates) by its most frequent
 * opaque neighbour (8-neighbourhood, restricted to `bounds` = the frame),
 * ignoring transparent and marker pixels; transparent if there is none.
 * Ties are broken by neighbour order (up, down, left, right, diagonals).
 */
export function eraseMarkerAt(data, width, height, x, y, bounds = { x0: 0, y0: 0, x1: width, y1: height }) {
  const head = parseColor(MARKERS.head);
  const neck = parseColor(MARKERS.neck);
  const counts = new Map();
  let best = null;
  let bestCount = 0;
  for (const [dx, dy] of NEIGHBORS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < bounds.x0 || ny < bounds.y0 || nx >= bounds.x1 || ny >= bounds.y1) continue;
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    const i = (ny * width + nx) * 4;
    if (data[i + 3] === 0 || markerSlot(data, i, head, neck)) continue;
    const key = ((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | data[i + 3]) >>> 0;
    const c = (counts.get(key) || 0) + 1;
    counts.set(key, c);
    if (c > bestCount) {
      bestCount = c;
      best = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    }
  }
  const o = (y * width + x) * 4;
  if (best) {
    data[o] = best[0]; data[o + 1] = best[1]; data[o + 2] = best[2]; data[o + 3] = best[3];
  } else {
    data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0;
  }
}

/** Erases every marker returned by findMarkers (head, neck and extras). */
export function eraseMarkers(data, width, height, frameW, frameH, markers) {
  markers.forEach((rec, f) => {
    const bounds = { x0: f * frameW, y0: 0, x1: (f + 1) * frameW, y1: frameH };
    for (const p of [rec.head, rec.neck, ...rec.extras]) {
      if (p) eraseMarkerAt(data, width, height, f * frameW + p.x, p.y, bounds);
    }
  });
}

/**
 * Applies the fallback rule: a frame without a marker takes the anchor of the
 * closest previous frame of the same tag that has one; otherwise null
 * (accessory hidden, e.g. `sleep`).
 * @returns {Array<{head:{x,y}|null, neck:{x,y}|null}>}
 */
export function resolveAnchors(markers, tags) {
  const list = tagList(tags);
  return markers.map((rec, f) => {
    const out = {};
    for (const slot of ANCHOR_SLOTS) {
      if (rec[slot]) {
        out[slot] = { x: rec[slot].x, y: rec[slot].y };
        continue;
      }
      out[slot] = null;
      const tag = list.find((t) => f >= t.from && f <= t.to);
      if (!tag) continue;
      for (let g = f - 1; g >= tag.from; g--) {
        if (markers[g] && markers[g][slot]) {
          out[slot] = { x: markers[g][slot].x, y: markers[g][slot].y };
          break;
        }
      }
    }
    return out;
  });
}

/**
 * Full TECH.md pipeline on a strip: find markers, erase them (in place), then
 * resolve anchors. Must run BEFORE any recolouring so that the replacement
 * pixels get recoloured too.
 * @returns {{anchors: Array, markers: Array, found: boolean}}
 */
export function extractAnchors(data, width, height, frameW, frameH, tags, frameCount = Math.floor(width / frameW)) {
  const markers = findMarkers(data, width, height, frameW, frameH, frameCount);
  eraseMarkers(data, width, height, frameW, frameH, markers);
  const anchors = resolveAnchors(markers, tags);
  return { anchors, markers, found: markers.some((m) => m.head || m.neck) };
}
