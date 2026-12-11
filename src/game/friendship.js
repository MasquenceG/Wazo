// Wazo — friendship points, levels 1-20, unlocks, molt, letters (GDD §4.3). Pure.
// ctx = { state, now, events } (see store.js).

import { TUNING } from '../data/tuning.js';
import { LEVELS } from '../data/unlocks.js';
import { grant, addLetter } from './rewards.js';
import { shopNewAt } from './catalog.js';
import { startWeekly } from './weekly.js';
import { t } from './text.js';

const F = TUNING.friendship;
export const MAX_LEVEL = F.levels.length;

const round1 = (x) => Math.round(x * 10) / 10;

/** Level (1-20) for a number of cumulated points. */
export function levelFor(points) {
  let lvl = 1;
  for (let i = 0; i < F.levels.length; i++) if (points >= F.levels[i]) lvl = i + 1;
  return lvl;
}

export function getLevel(state) {
  return levelFor(state.friendship);
}

/** Friendship threshold of the n-th letter after the last level (n >= 1). */
export function letterThreshold(n) {
  return F.levels[MAX_LEVEL - 1] + F.letterEvery * n;
}

/** Number of the next friendship letter (letters received before v1.1 do not count). */
function nextLetterNumber(state) {
  return Math.max(0, (state.lettersSent || 0) - (state.lettersBase || 0)) + 1;
}

/**
 * Progress bar of the top bar. After level 20, progress towards the next letter.
 * @returns {{ level: number, points: number, from: number, to: number, ratio: number,
 *   max: boolean, toNext: number }}
 */
export function getLevelProgress(state) {
  const level = getLevel(state);
  const points = state.friendship;
  let from;
  let to;
  if (level < MAX_LEVEL) {
    from = F.levels[level - 1];
    to = F.levels[level];
  } else {
    to = letterThreshold(nextLetterNumber(state));
    from = to - F.letterEvery;
  }
  const ratio = Math.max(0, Math.min(1, (points - from) / (to - from)));
  return { level, points, from, to, ratio, max: level >= MAX_LEVEL, toNext: round1(Math.max(0, to - points)) };
}

/** Level at which an unlock key becomes available (null if unknown). */
export function unlockLevel(key) {
  for (const def of LEVELS) if (def.unlocks.includes(key)) return def.level;
  return null;
}

/** Is a feature unlocked? Keys: see src/data/unlocks.js. Unknown key -> false. */
export function isUnlocked(state, key) {
  const lvl = unlockLevel(key);
  return lvl != null && getLevel(state) >= lvl;
}

/**
 * Friendship from a capped source (GDD §4.3 table). Increments the daily counter.
 * @param {object} ctx
 * @param {'visit'|'pet'|'meal'|'bath'|'whistle'|'feather'|'minigame'|'quest'} source
 * @param {{ radiant?: boolean, mult?: number }} [opts] radiant: mood was Radiant before the action
 * @returns {number} points gained (0 if the daily cap is reached)
 */
export function gainFriendship(ctx, source, opts = {}) {
  const caps = ctx.state.daily.caps;
  const cap = F.dailyCap[source];
  if (cap != null && (caps[source] || 0) >= cap) {
    ctx.events.push({ type: 'capReached', source, cap });
    return 0;
  }
  if (cap != null) caps[source] = (caps[source] || 0) + 1;
  let amount = F.gain[source] * (opts.mult || 1);
  if (opts.radiant && F.radiantSources.includes(source)) amount *= TUNING.mood.radiantFriendshipMult;
  amount = round1(amount);
  addFriendshipPoints(ctx, amount, source);
  return amount;
}

/** Add points outside caps; handles level-ups and letters. */
export function addFriendshipPoints(ctx, amount, source) {
  const { state } = ctx;
  if (!(amount > 0)) return 0;
  const before = levelFor(state.friendship);
  state.friendship = round1(state.friendship + amount);
  const after = levelFor(state.friendship);
  ctx.events.push({ type: 'friendship', amount, source, total: state.friendship, level: after });
  replayLevelUps(ctx, before, after);
  checkLetters(ctx);
  return amount;
}

/** Raise friendship to at least `points` (onboarding). */
export function raiseFriendshipTo(ctx, points, source) {
  const missing = round1(points - ctx.state.friendship);
  if (missing > 0) addFriendshipPoints(ctx, missing, source);
}

/** Play the level-ups of levels from+1 .. to (popups, gifts, letters). Also used by the v2 migration. */
export function replayLevelUps(ctx, from, to) {
  for (let lvl = from + 1; lvl <= to; lvl++) applyLevelUp(ctx, lvl);
}

function applyLevelUp(ctx, level) {
  const { state } = ctx;
  const def = LEVELS.find((l) => l.level === level);
  if (!def) return;
  const ev = {
    type: 'levelUp',
    level,
    unlocks: def.unlocks.slice(),
    labels: def.unlocks.map((k) => t(`unlocks.${k}`, {}, state)),
    rewards: [],
    shopNew: shopNewAt(level),
  };
  if (ev.shopNew) ev.shopNewText = t('friendship.shopNew', {}, state);
  ctx.events.push(ev);
  // level letters (11+) are emitted as their own 'letter' event right after this one
  ev.rewards = grant(ctx, def.gifts, `level${level}`);
  if (def.unlocks.includes('molt') && !state.bird.molted) {
    state.bird.molted = true;
    const fluffFlew = state.bird.equip.head === 'acc.head.fluff';
    if (fluffFlew) state.bird.equip.head = null;
    if (!state.owned.acc.includes('acc.head.fluff')) state.owned.acc.push('acc.head.fluff');
    ctx.events.push({ type: 'molt', fluffFlew, souvenir: 'acc.head.fluff' });
  }
  if (def.unlocks.includes('friendForLife') && !state.certificateAt) {
    state.certificateAt = ctx.now;
    ctx.events.push({ type: 'certificate', at: ctx.now, hatchedAt: state.hatchedAt });
  }
  // Weekly challenge: the first period starts the day level 6 is reached.
  if (def.unlocks.includes('weekly')) startWeekly(ctx);
}

function checkLetters(ctx) {
  const { state } = ctx;
  while (levelFor(state.friendship) >= MAX_LEVEL && state.friendship >= letterThreshold(nextLetterNumber(state))) {
    state.lettersSent += 1;
    const rewards = grant(ctx, F.letterGift, 'letter');
    addLetter(ctx, { kind: 'letter', id: 'friendship', index: state.lettersSent - 1 }, 'friendship', rewards);
  }
}
