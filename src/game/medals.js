// Wazo — mini-game medals (GDD §4.4 E, §10.4). Pure.
// Each tier is won once, at the end of a complete game reaching its threshold. Reaching a
// tier also grants every lower tier not owned yet (a direct gold = bronze + silver + gold).

import { TUNING } from '../data/tuning.js';
import { MINIGAMES } from '../data/quests.js';
import { MINIGAME_BY_ID } from './catalog.js';
import { grant } from './rewards.js';
import { t } from './text.js';

export const MEDAL_TIERS = ['bronze', 'silver', 'gold'];
/** The « 4 golds » bonus belongs to the 4 games of v1.1: the games added later never ask for it nor give it again. */
const ACE_GAMES = MINIGAMES.filter((g) => !g.since).map((g) => g.id);
const M = TUNING.medals;

/**
 * Does a complete result reach a tier?
 * @param {string} game
 * @param {'bronze'|'silver'|'gold'} tier
 * @param {'normal'|'hard'} mode
 * @param {{ score?: number, rounds?: number, found?: number, moves?: number }} result
 */
export function medalReached(game, tier, mode, result) {
  const th = M.thresholds[game] && M.thresholds[game][tier];
  if (!th) return false;
  if (th.mode && th.mode !== mode) return false;
  if (th.score != null) return (result.score || 0) >= th.score;
  // nests of Nid douillet: all of them, with few helping hands (0 is the best)
  if (th.rounds != null && th.maxMoves != null) return (result.rounds || 0) >= th.rounds && (result.moves || 0) <= th.maxMoves;
  if (th.rounds != null) return (result.rounds || 0) >= th.rounds;
  if (th.found != null) return (result.found || 0) >= th.found;
  if (th.maxMoves != null) return (result.moves || 0) > 0 && result.moves <= th.maxMoves;
  return false;
}

/**
 * After a complete game: grant the tiers newly reached. Emits one 'medal' event per tier,
 * then 'medalsAllGold' when the 4th gold is won.
 * @returns {string[]} tiers won by this game
 */
export function checkMedals(ctx, game, mode, result) {
  const { state } = ctx;
  if (!M.thresholds[game]) return [];
  const current = MEDAL_TIERS.indexOf(state.medals[game]);
  let best = -1;
  MEDAL_TIERS.forEach((tier, i) => {
    if (medalReached(game, tier, mode, result)) best = i;
  });
  if (best <= current) return [];
  const won = [];
  const gameName = MINIGAME_BY_ID.get(game)?.name || game;
  for (let i = current + 1; i <= best; i++) {
    const tier = MEDAL_TIERS[i];
    state.medals[game] = tier;
    won.push(tier);
    const ev = { type: 'medal', game, tier, text: t(`minigames.medal.${tier}`, { game: gameName }, state), rewards: [] };
    ctx.events.push(ev);
    ev.rewards = grant(ctx, M.rewards[tier], `medal.${game}.${tier}`);
  }
  if (won.includes('gold') && ACE_GAMES.includes(game) && ACE_GAMES.every((g) => state.medals[g] === 'gold')) {
    const ev = { type: 'medalsAllGold', text: t('minigames.medal.allGold', {}, state), rewards: [] };
    ctx.events.push(ev);
    ev.rewards = grant(ctx, M.allGold, 'medal.allGold');
  }
  return won;
}

/** Selector: medals per game, for the Play panel and Carnet -> Souvenirs. */
export function getMedals(state) {
  return MINIGAMES.map((g) => ({
    game: g.id,
    name: g.name,
    best: state.medals[g.id] || null,
    tiers: MEDAL_TIERS.map((tier) => ({
      tier,
      label: t(`play.medal.${tier}`, {}, state),
      won: MEDAL_TIERS.indexOf(state.medals[g.id]) >= MEDAL_TIERS.indexOf(tier),
      threshold: { ...M.thresholds[g.id][tier] },
    })),
  }));
}
