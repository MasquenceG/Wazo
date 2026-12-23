// Shared helpers of the minigames-*.test.js files (not a test file itself):
// a headless fake host following Contract 3 (docs/ARCHITECTURE.md).
import { SPRITES } from '../src/data/sprites.js';
import { TUNING } from '../src/data/tuning.js';
import { mulberry32 } from '../src/game/rng.js';

/** Deterministic rand() returning the given values in a loop. */
export function sequence(...values) {
  let i = 0;
  return () => values[i++ % values.length];
}

/** 2D context stub: every method is a no-op, properties are writable. */
export function stubCtx() {
  const target = { canvas: { width: 180, height: 320 }, globalAlpha: 1, fillStyle: '#000', imageSmoothingEnabled: false };
  return new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      return () => {};
    },
    set(t, k, v) {
      t[k] = v;
      return true;
    },
  });
}

/** Sprite with the registry's meta and no image (drawSprite then draws nothing). */
export function fakeSprite(id) {
  const def = SPRITES[id];
  if (!def) throw new Error(`unknown sprite ${id}`);
  return { id, frameW: def.frameW, frameH: def.frameH, frames: def.frames, tags: def.tags, origin: def.origin || null, anchors: null, image: null };
}

/** A small collection (v1.1 host.collection): 5 species, 3 treasures, 4 foods. */
export const COLLECTION = Object.freeze({
  species: ['visitor.robin', 'visitor.bluetit', 'visitor.blackbird', 'visitor.goldfinch', 'visitor.kingfisher'],
  treasures: ['treasure.pebble', 'treasure.marble', 'treasure.key'],
  foods: ['item.apple', 'item.raspberry', 'item.sunflower', 'item.cookie'],
});

/** Fake host.signature(speciesId): a recognisable object per species, null for anything else. */
export const fakeSignature = (id) => (String(id).startsWith('visitor.') ? { wave: 'sine', notes: [[4000, 3800, 100, 0]], id } : null);

/**
 * @returns {{host, log:{hud:object[], ends:object[], audio:Array, birdDraws:number, bg:number, sprites:Set<string>}}}
 */
export function fakeHost({ seed = 1, rand = null, mode = 'normal', collection = COLLECTION, signature = fakeSignature, decor = undefined } = {}) {
  const log = { panels: [], hud: [], ends: [], audio: [], birdDraws: 0, bg: 0, sprites: new Set() };
  const cache = new Map();
  const get = (id) => {
    log.sprites.add(id);
    if (!cache.has(id)) cache.set(id, fakeSprite(id));
    return cache.get(id);
  };
  const audio = new Proxy({}, {
    get: (t, k) => (...args) => {
      log.audio.push([k, ...args]);
      return 100;
    },
  });
  const host = {
    width: 180,
    height: 320,
    drawBackground() {
      log.bg += 1;
    },
    bird: { sprite: get('bird'), equip: { head: null, neck: null }, voiceF0: 2500, name: 'Pépin' },
    drawBird() {
      log.birdDraws += 1;
    },
    sprites: { getSprite: get, getRecolored: (id) => get(id) },
    audio,
    tuning: TUNING,
    rand: rand || mulberry32(seed),
    mode,
    collection,
    signature,
    decor,
    setHud(h) {
      log.hud.push({ ...h });
    },
    setPanel(spec) {
      log.panels.push(spec);
    },
    vibrate(ms) {
      log.audio.push(['vibrate', ms]);
    },
    end(r) {
      log.ends.push(r);
    },
  };
  return { host, log };
}

/** Last value of a HUD field. */
export function lastHud(log, field) {
  for (let i = log.hud.length - 1; i >= 0; i--) if (log.hud[i][field] !== undefined) return log.hud[i][field];
  return undefined;
}

/** Runs update(dt) until pred() or maxMs of game time. @returns {number} ms elapsed */
export function runUntil(game, pred, { maxMs = 600000, dt = 16, each = null } = {}) {
  let t = 0;
  while (t < maxMs && !pred()) {
    game.update(dt);
    if (each) each(t);
    t += dt;
  }
  return t;
}
