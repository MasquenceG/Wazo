// Wazo — game days: new day, days together, daily find in the nest (GDD §4.0, §4.8, §4.9). Pure.

import { TUNING } from '../data/tuning.js';
import { DAYS_MILESTONES, DAYS_REPEAT } from '../data/unlocks.js';
import { TREATS } from './catalog.js';
import { dayKey } from './time.js';
import { seededRandom, randInt, pick, pickWeightedKey } from './rng.js';
import { newDaily } from './state.js';
import { gainFriendship } from './friendship.js';
import { grant, drawTreasure } from './rewards.js';
import { generateQuests, claimQuestBonus, describeQuest } from './quests.js';

/** Reward specs of a days-together count ([] if no milestone). */
export function daysMilestone(count) {
  const explicit = DAYS_MILESTONES.find((m) => m.days === count);
  if (explicit) return explicit.rewards;
  if (count > DAYS_REPEAT.after && (count - DAYS_REPEAT.after) % DAYS_REPEAT.every === 0) return DAYS_REPEAT.rewards;
  return [];
}

/** Record `key` as a played day (count +1, never reset) and grant its milestone. */
export function countDay(ctx, key) {
  const { state } = ctx;
  if (state.days.played.includes(key)) return;
  state.days.count += 1;
  state.days.lastDayKey = key;
  state.days.played.push(key);
  const specs = daysMilestone(state.days.count);
  if (specs.length) {
    const ev = { type: 'daysTogether', count: state.days.count, rewards: [] };
    ctx.events.push(ev);
    ev.rewards = grant(ctx, specs, `days${state.days.count}`);
  }
}

/**
 * Switch to a new game day if needed (only forwards: a clock set back keeps the
 * current day). In phase 'play': unclaimed wish bonus auto-granted, daily block reset,
 * days together +1 (+ milestone), first-visit friendship, new wishes, nest refilled.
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
  state.daily.quests = generateQuests(state, key);
  ctx.events.push({ type: 'quests', quests: state.daily.quests.map((q) => describeQuest(q, state)) });
  return true;
}

/**
 * Draw today's find (deterministic per seed + day: reloading does not reroll it).
 * @returns {{ kind: 'seeds', amount } | { kind: 'treasure', id } | { kind: 'food', id }}
 */
export function drawNest(state, key) {
  const rand = seededRandom(state.seed, 'nest', key);
  const n = TUNING.nest;
  const kind = pickWeightedKey(n.weights, rand);
  if (kind === 'seeds') return { kind: 'seeds', amount: randInt(rand, n.seedRange.min, n.seedRange.max) };
  if (kind === 'treasure') return { kind: 'treasure', id: drawTreasure(state, rand) };
  return { kind: 'food', id: pick(TREATS, rand) };
}

/** Action claimNest: take today's find. */
export function claimNest(ctx) {
  const { state } = ctx;
  if (state.daily.nestClaimed) {
    ctx.events.push({ type: 'refused', action: 'claimNest', reason: 'nestEmpty' });
    return;
  }
  state.daily.nestClaimed = true;
  const find = drawNest(state, state.daily.dayKey);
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
}
