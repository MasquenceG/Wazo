// Wazo — shape of the saved state (GDD §4.11) and its defaults. Pure.

import { TUNING } from '../data/tuning.js';
import { ROBE_BY_ID, START_COLORS, VISITOR_BY_ID } from './catalog.js';
import { hashString } from './rng.js';
import { dayKey } from './time.js';

export const SAVE_VERSION = 3;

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
    lettersSent: 0, // friendship letters (after the last level, 20)
    lettersBase: 0, // friendship letters received before v1.1 (they do not delay the next ones)
    seeds: 0,
    foods: {},
    supplies: {}, // id -> qty (item.bubbles, item.feast, seed.*)
    owned: {
      colors: START_COLORS.slice(),
      acc: TUNING.start.accessories.slice(),
      decors: [TUNING.start.decor],
      perches: [TUNING.start.perch],
      feeder: false,
      specials: [], // special.musicbox, special.birdhouse1..3
    },
    decor: TUNING.start.decor,
    perch: TUNING.start.perch,
    carnet: {}, // visitor id -> { count, firstSeen, lastSeen, decors: [decor ids where it was observed] }
    treasures: [],
    display: [null, null], // treasures shown by the nest (slot 2 from level 17)
    days: { count: 0, lastDayKey: null, played: [] },
    daily: newDaily(dayKey(now)),
    // pairs: fewest moves (0 = no record yet) ; the others: highest value
    records: { berries: 0, echo: 0, hide: 0, berriesHard: 0, echoHard: 0, hideHard: 0, pairs: 0, pairsHard: 0, quiz: 0, cozy: 0, voyage: 0 },
    medals: {}, // game -> 'bronze' | 'silver' | 'gold' (the best)
    feederUntil: 0,
    feederKind: 'seed', // 'seed' | 'feast' (for the current feederUntil)
    planter: { plant: null, stage: 0, wateredOn: null }, // stage 0 seeded .. 3 in bloom ; wateredOn = dayKey
    herbier: [], // plant ids that already bloomed once
    // start = dayKey of level 6 ; period = current period number ; wins: theme -> successes ;
    // history: themes of the past periods
    weekly: { start: null, period: -1, theme: null, progress: 0, done: false, wins: {}, history: [] },
    events: {}, // event key -> occurrence claimed
    eventsSeen: {}, // event key -> occurrence whose popup was shown
    milestones: [], // carnet milestone ids reached
    letters: [], // { kind: 'friendship'|'level'|'days90'|'days365'|'secret', index?, level?, key?, at }
    titles: [],
    certificateAt: null,
    feather: { catches: 0 },
    // v11Intro: true = nothing to show (new game) ; false = popup "Du nouveau !" pending (migrated save)
    // secretHello: game day key whose welcome already used the secret date greeting
    // v13Intro: same as v11Intro, for the v1.3 update
    flags: { notFavoriteHint: false, reconciled: false, swallowGuarantee: null, concertSeen: false, v11Intro: true, v13Intro: true, secretHello: null },
    // v1.3: the partner of the endgame (src/game/partner.js)
    partner: { stage: 0, lastDay: null, name: '', since: null },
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

/**
 * Decors where a species of the bird book counts as seen, for an entry saved before
 * `carnet[id].decors` existed (v1.0 saves, early v1.1 saves): the owned decors where the
 * species can come. Generous on purpose (never punitive): a species seen before the
 * per-decor tracking is counted in every owned decor it lives in, and never in a decor
 * that is not owned yet.
 * @returns {string[]}
 */
export function legacySeenDecors(state, speciesId) {
  const def = VISITOR_BY_ID.get(speciesId);
  const owned = state.owned && Array.isArray(state.owned.decors) ? state.owned.decors : [];
  if (!def) return [];
  return owned.filter((d) => def.decors[d] || def.decors['*']);
}

/** Fill any field missing from a (migrated) save. */
export function normalizeState(raw) {
  const defaults = createState({ now: Number(raw.lastTick) || 0, seed: raw.seed });
  // A loaded game keeps its own daily block: don't merge a default day key into it.
  if (isPlainObject(raw.daily)) defaults.daily = { ...defaults.daily, dayKey: raw.daily.dayKey ?? defaults.daily.dayKey };
  const state = fillDefaults(raw, defaults);
  // Bird book entries without the per-decor tracking: see legacySeenDecors.
  if (isPlainObject(state.carnet)) {
    for (const [id, entry] of Object.entries(state.carnet)) {
      if (isPlainObject(entry) && !Array.isArray(entry.decors)) entry.decors = legacySeenDecors(state, id);
    }
  }
  return state;
}
