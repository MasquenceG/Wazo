// Wazo — rewards of a finished mini-game (GDD §4.4): computed here only, from `result`. Pure.

import { TUNING } from '../data/tuning.js';
import { MINIGAME_BY_ID } from './catalog.js';
import { isUnlocked, unlockLevel, gainFriendship } from './friendship.js';
import { addNeed } from './needs.js';
import { addSeeds } from './rewards.js';
import { progressQuests } from './quests.js';
import { progressWeekly, weeklyEffect } from './weekly.js';
import { checkMedals } from './medals.js';
import { minigameBaseSeeds, recordValue, recordKey, isNewRecord, normalizeMode } from './minigame-rules.js';
import { t } from './text.js';

const M = TUNING.minigame;

const toInt = (v) => Math.max(0, Math.floor(Number(v) || 0));

/** Number of fully rewarded games per day: 4, or 5 during the weekly challenge 'games'. */
export function fullRewardsPerDay(state, now) {
  return weeklyEffect(state, now).fullRewardsPerDay ?? M.fullRewardsPerDay;
}

/** Full games left today (top bar / Play panel). */
export function fullGamesLeft(state, now) {
  return Math.max(0, fullRewardsPerDay(state, now) - state.daily.fullGames);
}

/**
 * Seeds actually granted: 100 % for the first `cap` full games of the day (4), then 25 % (floor, min 1).
 * @param {number} base
 * @param {number} fullGamesBefore
 * @param {number} [cap]
 */
export function reducedSeeds(base, fullGamesBefore, cap = M.fullRewardsPerDay) {
  if (fullGamesBefore < cap) return base;
  if (base <= 0) return 0;
  return Math.max(M.reducedMin, Math.floor(base * M.reducedMult));
}

/**
 * Action minigameEnd {game, mode?, result: {completed, score, rounds, found, moves}}.
 * mode: 'normal' (default) | 'hard' | 'challenge' (ignored by the games without a Challenge mode). Abandon (completed false) = no gain, no loss.
 */
export function endMinigame(ctx, game, rawResult = {}, modeRaw = undefined) {
  const { state, now } = ctx;
  if (!MINIGAME_BY_ID.has(game)) {
    ctx.events.push({ type: 'refused', action: 'minigameEnd', reason: 'unknown' });
    return;
  }
  if (!isUnlocked(state, `minigame.${game}`)) {
    ctx.events.push({ type: 'refused', action: 'minigameEnd', reason: 'locked', level: unlockLevel(`minigame.${game}`) });
    return;
  }
  rawResult = rawResult || {};
  // v1.3 games have no Challenge mode: always Normal
  const mode = MINIGAME_BY_ID.get(game).hard ? normalizeMode(modeRaw ?? rawResult.mode) : 'normal';
  if (mode === 'hard' && !isUnlocked(state, `mode.${game}`)) {
    ctx.events.push({ type: 'refused', action: 'minigameEnd', reason: 'locked', level: unlockLevel(`mode.${game}`) });
    return;
  }
  const result = {
    completed: rawResult.completed === true,
    score: toInt(rawResult.score),
    rounds: toInt(rawResult.rounds),
    found: toInt(rawResult.found),
    moves: toInt(rawResult.moves),
  };
  const cap = fullRewardsPerDay(state, now);
  const key = recordKey(game, mode);
  const prevRecord = state.records[key] || 0;
  const ev = {
    type: 'minigameResult',
    game,
    mode,
    ...result,
    seeds: 0,
    baseSeeds: 0,
    bonusSeeds: 0,
    reduced: false,
    tiredText: null,
    friendship: 0,
    recordKey: key,
    record: prevRecord,
    newRecord: false,
    medals: [],
    fullGames: state.daily.fullGames,
    fullGamesLeft: Math.max(0, cap - state.daily.fullGames),
  };
  ctx.events.push(ev);
  if (!result.completed) return;

  // Semaine du chant: +5 seeds per complete echo game, after the 25/35 cap, before the reduction.
  const bonus = game === 'echo' ? weeklyEffect(state, now).echoBonusSeeds || 0 : 0;
  const base = minigameBaseSeeds(game, result, mode) + bonus;
  const seeds = reducedSeeds(base, state.daily.fullGames, cap);
  ev.baseSeeds = base;
  ev.bonusSeeds = bonus;
  ev.seeds = seeds;
  ev.reduced = state.daily.fullGames >= cap;
  if (ev.reduced) ev.tiredText = t('minigames.tired', {}, state);
  state.daily.fullGames += 1;
  ev.fullGames = state.daily.fullGames;
  ev.fullGamesLeft = Math.max(0, cap - state.daily.fullGames);

  const value = recordValue(game, result);
  if (isNewRecord(game, value, prevRecord)) {
    state.records[key] = value;
    ev.record = value;
    ev.newRecord = true;
  }

  addSeeds(ctx, seeds, `minigame.${game}`);
  ev.fun = addNeed(state, 'fun', M.reward.fun);
  ev.satiety = addNeed(state, 'satiety', M.reward.satiety);
  ev.friendship = gainFriendship(ctx, 'minigame');
  ev.medals = checkMedals(ctx, game, mode, result);
  progressQuests(ctx, 'minigame', { game, mode, ...result });
  progressWeekly(ctx, 'minigame', { game, mode });
  if (game === 'berries') progressWeekly(ctx, 'berriesPoints', { score: result.score });
}
