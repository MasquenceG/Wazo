// Shared helpers of the game-*.test.js files (not a test file itself).
// Local time is pinned to Europe/Paris so that DST and 4 h rollover tests are
// deterministic whatever the container's TZ.
process.env.TZ = 'Europe/Paris';

import { createGame, act } from '../src/game/store.js';
import { TUNING } from '../src/data/tuning.js';

export const MIN = 60 * 1000;
export const H = 60 * MIN;
export const DAY = 24 * H;

/** Local (Europe/Paris) timestamp. month 1-12. */
export function local(y, m, d, h = 12, min = 0) {
  return new Date(y, m - 1, d, h, min).getTime();
}

export const types = (events) => events.map((e) => e.type);
export const find = (events, type) => events.find((e) => e.type === type);
export const findAll = (events, type) => events.filter((e) => e.type === type);

/**
 * Game played through the onboarding (phase 'play', level 2). Today's wishes are
 * cleared unless keepQuests, so that friendship / seeds assertions stay exact.
 */
export function newGame({ now = local(2026, 12, 10, 10), seed = 1234, name = 'Pépin', pronoun = 'il', robe = 'robin', keepQuests = false } = {}) {
  const state = createGame({ now, seed });
  const events = [];
  for (const a of [
    { type: 'hatch' },
    { type: 'chooseRobe', robe },
    { type: 'setName', name, pronoun },
    { type: 'placeNest' },
    { type: 'finishOnboarding' },
  ]) {
    events.push(...act(state, a, now));
  }
  if (!keepQuests) state.daily.quests = [];
  return { state, events, now };
}

/** Set friendship to the threshold of `level` (no level-up side effects). */
export function setLevel(state, level) {
  state.friendship = TUNING.friendship.levels[level - 1];
  if (level >= 3) {
    state.bird.molted = true;
    state.owned.feeder = true;
  }
}

export function setNeeds(state, satiety, clean, fun) {
  state.needs = { satiety, clean, fun };
}

/** rand() returning the given values in a loop. */
export function sequence(...values) {
  let i = 0;
  return () => values[i++ % values.length];
}

/** Bare ctx for internal module functions. */
export function ctxOf(state, now) {
  return { state, now, events: [] };
}
