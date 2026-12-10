// Wazo — shape of the saved state (GDD §4.11) and its defaults. Pure.

import { TUNING } from '../data/tuning.js';
import { ROBE_BY_ID, START_COLORS } from './catalog.js';
import { hashString } from './rng.js';
import { dayKey } from './time.js';

export const SAVE_VERSION = 1;

/**
 * Daily block, reset at each new game day.
 * caps: counters of the day (friendship sources, visitorSeeds, wishes).
 * questBonus: 'pending' (not all wishes done) | 'ready' (claimable) | 'claimed'.
 */
export function newDaily(key) {
  return { dayKey: key, quests: [], questBonus: 'pending', caps: {}, fullGames: 0, nestClaimed: false };
}

/**
 * Fresh state, before onboarding (phase 'egg').
 * @param {{ now: number, seed: number }} opts
 */
export function createState({ now, seed }) {
  const s = Number(seed) >>> 0;
  const robe = ROBE_BY_ID.get(TUNING.start.robe);
  return {
    game: 'wazo',
    version: SAVE_VERSION,
    seed: s,
    rngState: hashString(`${s}:rng`),
    createdAt: now,
    hatchedAt: null, // hatch time: birthday / monthly reference
    // 'egg' -> 'robe' -> 'name' -> 'nest' -> 'tutorial' -> 'play'
    phase: 'egg',
    bird: {
      name: '',
      pronoun: 'il',
      robe: robe.id,
      palette: { ...robe.palette },
      equip: { ...TUNING.start.equip },
      favoriteFood: null,
      favoriteKnown: false,
      molted: false,
    },
    needs: { ...TUNING.needs.start },
    lastTick: now,
    friendship: 0,
    lettersSent: 0, // friendship letters (after level 10)
    seeds: 0,
    foods: {},
    owned: {
      colors: START_COLORS.slice(),
      acc: TUNING.start.accessories.slice(),
      decors: [TUNING.start.decor],
      perches: [TUNING.start.perch],
      feeder: false,
    },
    decor: TUNING.start.decor,
    perch: TUNING.start.perch,
    carnet: {}, // visitor id -> { count, firstSeen, lastSeen }
    treasures: [],
    days: { count: 0, lastDayKey: null, played: [] },
    daily: newDaily(dayKey(now)),
    records: { berries: 0, echo: 0, hide: 0 },
    feederUntil: 0,
    events: {}, // event key -> occurrence claimed
    eventsSeen: {}, // event key -> occurrence whose popup was shown
    milestones: [], // carnet milestone ids reached
    letters: [], // { kind: 'friendship'|'days365'|'secret', index?, key?, at }
    titles: [],
    certificateAt: null,
    feather: { catches: 0 },
    flags: { notFavoriteHint: false, reconciled: false, swallowGuarantee: null },
    settings: { ...TUNING.settings },
  };
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** Recursively fill missing keys of `target` with `defaults` (arrays are not merged). */
export function fillDefaults(target, defaults) {
  for (const [key, def] of Object.entries(defaults)) {
    if (target[key] === undefined) target[key] = clone(def);
    else if (isPlainObject(target[key]) && isPlainObject(def) && Object.keys(def).length) fillDefaults(target[key], def);
  }
  return target;
}

/** Fill any field missing from a (migrated) save. */
export function normalizeState(raw) {
  const defaults = createState({ now: Number(raw.lastTick) || 0, seed: raw.seed });
  // A loaded game keeps its own daily block: don't merge a default day key into it.
  if (isPlainObject(raw.daily)) defaults.daily = { ...defaults.daily, dayKey: raw.daily.dayKey ?? defaults.daily.dayKey };
  return fillDefaults(raw, defaults);
}
