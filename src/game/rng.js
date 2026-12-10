// Wazo — seeded randomness (pure, shared with src/core and src/minigames).
// No Math.random() here: every random value comes from a seed.

const TWO_32 = 4294967296;

function mix(a) {
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / TWO_32;
}

/**
 * Mulberry32 PRNG.
 * @param {number} seed 32-bit integer
 * @returns {() => number} rand() in [0, 1)
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    return mix(a);
  };
}

/**
 * 32-bit string hash (FNV-1a + murmur3 finalizer). Stable across platforms.
 * @param {string} str
 * @returns {number} unsigned 32-bit integer
 */
export function hashString(str) {
  const s = String(str);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** rand() seeded by hash(parts joined by ':'), ex. seededRandom(seed, dayKey). */
export function seededRandom(...parts) {
  return mulberry32(hashString(parts.join(':')));
}

/**
 * rand() that advances `holder[key]` (a uint32 stored in the save): the state's own RNG.
 * @param {object} holder
 * @param {string} [key='rngState']
 */
export function stateRandom(holder, key = 'rngState') {
  return function rand() {
    const a = ((holder[key] >>> 0) + 0x6d2b79f5) >>> 0;
    holder[key] = a;
    return mix(a);
  };
}

/** Integer in [min, max] (inclusive). */
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Random element of a non-empty array (undefined if empty). */
export function pick(arr, rand) {
  if (!arr.length) return undefined;
  return arr[Math.floor(rand() * arr.length)];
}

/** New shuffled copy (Fisher-Yates). */
export function shuffle(arr, rand) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Weighted pick.
 * @template T
 * @param {T[]} items
 * @param {() => number} rand
 * @param {(item: T) => number} [weightOf] default: item.weight
 * @returns {T | null} null if the total weight is 0
 */
export function pickWeighted(items, rand, weightOf = (it) => it.weight) {
  let total = 0;
  for (const it of items) total += Math.max(0, weightOf(it) || 0);
  if (total <= 0) return null;
  let r = rand() * total;
  for (const it of items) {
    const w = Math.max(0, weightOf(it) || 0);
    if (r < w) return it;
    r -= w;
  }
  // Floating point safety: last item with a positive weight.
  for (let i = items.length - 1; i >= 0; i--) if ((weightOf(items[i]) || 0) > 0) return items[i];
  return null;
}

/** Weighted pick of a key of a { key: weight } table. */
export function pickWeightedKey(table, rand) {
  const entry = pickWeighted(Object.entries(table), rand, ([, w]) => w);
  return entry ? entry[0] : null;
}
