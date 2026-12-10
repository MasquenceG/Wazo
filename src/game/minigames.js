// Wazo — rewards of a finished mini-game (GDD §4.4): computed here only, from `result`. Pure.

import { TUNING } from '../data/tuning.js';
import { MINIGAME_BY_ID } from './catalog.js';
import { isUnlocked, unlockLevel, gainFriendship } from './friendship.js';
import { addNeed } from './needs.js';
import { addSeeds } from './rewards.js';
import { progressQuests } from './quests.js';
import { minigameBaseSeeds, recordValue } from './minigame-rules.js';
import { t } from './text.js';

const M = TUNING.minigame;

const toInt = (v) => Math.max(0, Math.floor(Number(v) || 0));

/** Seeds actually granted: 100 % for the first 4 full games of the day, then 25 % (floor, min 1). */
export function reducedSeeds(base, fullGamesBefore) {
  if (fullGamesBefore < M.fullRewardsPerDay) return base;
  if (base <= 0) return 0;
  return Math.max(M.reducedMin, Math.floor(base * M.reducedMult));
}

/**
 * Action minigameEnd {game, result: {completed, score, rounds, found}}.
 * Abandon (completed false) = no gain, no loss.
 */
export function endMinigame(ctx, game, rawResult = {}) {
  const { state } = ctx;
  if (!MINIGAME_BY_ID.has(game)) {
    ctx.events.push({ type: 'refused', action: 'minigameEnd', reason: 'unknown' });
    return;
  }
  if (!isUnlocked(state, `minigame.${game}`)) {
    ctx.events.push({ type: 'refused', action: 'minigameEnd', reason: 'locked', level: unlockLevel(`minigame.${game}`) });
    return;
  }
  const result = {
    completed: rawResult.completed === true,
    score: toInt(rawResult.score),
    rounds: toInt(rawResult.rounds),
    found: toInt(rawResult.found),
  };
  const prevRecord = state.records[game] || 0;
  const ev = {
    type: 'minigameResult',
    game,
    ...result,
    seeds: 0,
    baseSeeds: 0,
    reduced: false,
    tiredText: null,
    friendship: 0,
    record: prevRecord,
    newRecord: false,
    fullGames: state.daily.fullGames,
    fullGamesLeft: Math.max(0, M.fullRewardsPerDay - state.daily.fullGames),
  };
  ctx.events.push(ev);
  if (!result.completed) return;

  const base = minigameBaseSeeds(game, result);
  const seeds = reducedSeeds(base, state.daily.fullGames);
  ev.baseSeeds = base;
  ev.seeds = seeds;
  ev.reduced = state.daily.fullGames >= M.fullRewardsPerDay;
  if (ev.reduced) ev.tiredText = t('minigames.tired', {}, state);
  state.daily.fullGames += 1;
  ev.fullGames = state.daily.fullGames;
  ev.fullGamesLeft = Math.max(0, M.fullRewardsPerDay - state.daily.fullGames);

  const value = recordValue(game, result);
  if (value > prevRecord) {
    state.records[game] = value;
    ev.record = value;
    ev.newRecord = true;
  }

  addSeeds(ctx, seeds, `minigame.${game}`);
  ev.fun = addNeed(state, 'fun', M.reward.fun);
  ev.satiety = addNeed(state, 'satiety', M.reward.satiety);
  ev.friendship = gainFriendship(ctx, 'minigame');
  progressQuests(ctx, 'minigame', { game, ...result });
}
