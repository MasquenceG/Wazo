// Wazo — game days: new day, days together, daily find in the nest, Grand Concert
// (GDD §4.0, §4.8, §4.9). Pure.

import { TUNING } from '../data/tuning.js';
import { DAYS_MILESTONES, DAYS_REPEAT } from '../data/unlocks.js';
import { TREATS } from './catalog.js';
import { dayKey } from './time.js';
import { seededRandom, randInt, pick, pickWeightedKey } from './rng.js';
import { newDaily } from './state.js';
import { gainFriendship } from './friendship.js';
import { grant, drawTreasure } from './rewards.js';
import { generateQuests, claimQuestBonus, describeQuest } from './quests.js';
import { ensureWeekly, progressWeekly, weeklyEffect } from './weekly.js';
import { concertCast } from './visitors.js';
import { t } from './text.js';

/** Milestone of a days-together count: { days, rewards, concert? } or null. */
export function daysMilestoneDef(count) {
  const explicit = DAYS_MILESTONES.find((m) => m.days === count);
  if (explicit) return explicit;
  if (count > DAYS_REPEAT.after && (count - DAYS_REPEAT.after) % DAYS_REPEAT.every === 0) return { days: count, rewards: DAYS_REPEAT.rewards };
  return null;
}

/** Reward specs of a days-together count ([] if no milestone). */
export function daysMilestone(count) {
  const def = daysMilestoneDef(count);
  return def ? def.rewards : [];
}

/** Day count of the Grand Concert (90). */
export const CONCERT_DAY = (DAYS_MILESTONES.find((m) => m.concert) || { days: 90 }).days;

/** Record `key` as a played day (count +1, never reset) and grant its milestone. */
export function countDay(ctx, key) {
  const { state } = ctx;
  if (state.days.played.includes(key)) return;
  state.days.count += 1;
  state.days.lastDayKey = key;
  state.days.played.push(key);
  const def = daysMilestoneDef(state.days.count);
  if (def && def.rewards.length) {
    const ev = { type: 'daysTogether', count: state.days.count, concert: !!def.concert, rewards: [] };
    ctx.events.push(ev);
    // Grand Concert: the scene plays before the letter and the gifts of the source 'days90'.
    if (def.concert) ctx.events.push(concertEvent(state, false));
    ev.rewards = grant(ctx, def.rewards, `days${state.days.count}`);
  }
}

function concertEvent(state, replay) {
  return { type: 'concert', cast: concertCast(state), replay, text: t('concert.intro', {}, state), arrivalGapSec: TUNING.visitor.concert.arrivalGapSec };
}

/** Action replayConcert (Carnet -> Souvenirs): the scene only, no reward. Once day 90 was reached. */
export function replayConcert(ctx) {
  const { state } = ctx;
  if (state.days.count < CONCERT_DAY && !state.flags.concertSeen) {
    ctx.events.push({ type: 'refused', action: 'replayConcert', reason: 'notReady' });
    return;
  }
  ctx.events.push(concertEvent(state, true));
}

/** Action concertSeen: the UI finished the first Grand Concert scene. */
export function markConcertSeen(ctx) {
  ctx.state.flags.concertSeen = true;
  ctx.events.push({ type: 'flagSet', flag: 'concertSeen' });
}

/**
 * Switch to a new game day if needed (only forwards: a clock set back keeps the
 * current day). In phase 'play': unclaimed wish bonus auto-granted, daily block reset,
 * days together +1 (+ milestone), first-visit friendship, new wishes, nest refilled,
 * weekly challenge period.
 * Before 'play' only the daily counters are reset.
 * @returns {boolean} true if a new day started
 */
export function ensureDay(ctx) {
  const { state, now } = ctx;
  const key = dayKey(now);
  const current = state.daily.dayKey;
  if (current && key <= current) return false;
  if (state.phase !== 'play') {
    state.daily = newDaily(key);
    return true;
  }
  if (state.daily.questBonus === 'ready') claimQuestBonus(ctx, { auto: true });
  state.daily = newDaily(key);
  const ev = { type: 'newDay', dayKey: key, prevDayKey: current, daysTogether: state.days.count };
  ctx.events.push(ev);
  countDay(ctx, key);
  ev.daysTogether = state.days.count;
  gainFriendship(ctx, 'visit');
  ensureWeekly(ctx);
  state.daily.quests = generateQuests(state, key);
  ctx.events.push({ type: 'quests', quests: state.daily.quests.map((q) => describeQuest(q, state)) });
  return true;
}

/**
 * Draw today's find (deterministic per seed + day: reloading does not reroll it).
 * Weights: tuning.nest.weights, or those of the weekly challenge 'treasures'.
 * @param {object} state
 * @param {string} key game day key
 * @param {number} [now] to read the weekly effect at that time (default: current theme)
 * @returns {{ kind: 'seeds', amount } | { kind: 'treasure', id } | { kind: 'food', id }}
 */
export function drawNest(state, key, now) {
  const rand = seededRandom(state.seed, 'nest', key);
  const n = TUNING.nest;
  const kind = pickWeightedKey(weeklyEffect(state, now).nestWeights ?? n.weights, rand);
  if (kind === 'seeds') return { kind: 'seeds', amount: randInt(rand, n.seedRange.min, n.seedRange.max) };
  if (kind === 'treasure') return { kind: 'treasure', id: drawTreasure(state, rand) };
  return { kind: 'food', id: pick(TREATS, rand) };
}

/** Action claimNest: take today's find. */
export function claimNest(ctx) {
  const { state, now } = ctx;
  if (state.daily.nestClaimed) {
    ctx.events.push({ type: 'refused', action: 'claimNest', reason: 'nestEmpty' });
    return;
  }
  state.daily.nestClaimed = true;
  const find = drawNest(state, state.daily.dayKey, now);
  const ev = { type: 'nestFind', ...find, rewards: [] };
  ctx.events.push(ev);
  if (find.kind === 'seeds') ev.rewards = grant(ctx, [{ kind: 'seeds', amount: find.amount }], 'nest');
  else if (find.kind === 'treasure') ev.rewards = grant(ctx, [{ kind: 'treasure', id: find.id }], 'nest');
  else ev.rewards = grant(ctx, [{ kind: 'food', id: find.id, qty: 1 }], 'nest');
  const r = ev.rewards[0];
  if (r && r.duplicate) {
    ev.duplicate = true;
    ev.seeds = r.seeds;
  }
  progressWeekly(ctx, 'nest');
}
