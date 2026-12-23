// Wazo — daily wishes (GDD §4.9). Pure.
// Drawn once per game day with an RNG seeded by hash(seed + ':' + dayKey), stored in
// state.daily.quests (reloading never changes them). No debt from one day to the next.

import { TUNING } from '../data/tuning.js';
import { QUEST_TYPES, MINIGAMES, TRICKS } from '../data/quests.js';
import { VISITORS } from '../data/visitors.js';
import { TREATS, ACC_BY_ID, MINIGAME_BY_ID, itemName } from './catalog.js';
import { seededRandom, shuffle, pick } from './rng.js';
import { parseDayKey } from './time.js';
import { levelFor, isUnlocked, gainFriendship } from './friendship.js';
import { grant } from './rewards.js';
import { t } from './text.js';

const Q = TUNING.quests;

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

export function targetFor(def, level) {
  const tg = def.target;
  if (typeof tg === 'number') return tg;
  if (tg.perLevel != null) return Math.min(tg.max, tg.base + tg.perLevel * level);
  if (tg.perTwoLevels != null) return Math.min(tg.max, tg.base + tg.perTwoLevels * Math.floor(level / 2));
  if (tg.from7 != null) return level >= 7 ? tg.from7 : tg.base;
  return 1;
}

/** Moves allowed by the wish mg_pairs: max(10, 16 - floor(level / 4)). */
export function pairsWishMoves(level) {
  return Math.max(10, 16 - Math.floor(level / 4));
}

/** Helping hands allowed by the wish mg_cozy. */
export const COZY_WISH_HINTS = 3;

/** Species of the wish observe_species: seen, by day, in season this month, coming in an owned decor. */
function speciesCandidates(state, key) {
  const { month } = parseDayKey(key);
  return VISITORS.filter(
    (v) => !v.night && state.carnet[v.id] && v.months.includes(month) && state.owned.decors.some((d) => v.decors[d] || v.decors['*']),
  ).map((v) => v.id);
}

function candidates(def, state, key) {
  // Parameter candidates for a wish type; [] = not eligible, [null] = no parameter.
  const r = def.requires || {};
  if (r.feeder && !state.owned.feeder) return [];
  if (r.planted && !(state.planter && state.planter.plant && state.planter.wateredOn !== key)) return [];
  if (r.treasures && state.treasures.length < r.treasures) return [];
  if (def.game && !isUnlocked(state, `minigame.${def.game}`)) return [];
  switch (def.param) {
    case 'species':
      return speciesCandidates(state, key);
    case 'moves':
      return [pairsWishMoves(levelFor(state.friendship))];
    case 'hints':
      return [COZY_WISH_HINTS];
    case 'treat':
      return TREATS.slice();
    case 'game':
      return MINIGAMES.filter((g) => isUnlocked(state, `minigame.${g.id}`)).map((g) => g.id);
    case 'decor': {
      if (state.owned.decors.length < (r.decors || 2)) return [];
      return state.owned.decors.filter((d) => d !== state.decor);
    }
    case 'acc': {
      const worn = [state.bird.equip.head, state.bird.equip.neck];
      const free = state.owned.acc.filter((a) => !worn.includes(a));
      return free.length >= (r.accessories || 1) ? free : [];
    }
    case 'trick': {
      const known = TRICKS.filter((tr) => isUnlocked(state, `trick.${tr.id}`)).map((tr) => tr.id);
      return known.length >= (r.tricks || 1) ? known : [];
    }
    default:
      return [null];
  }
}

const PARAM_KEY = { treat: 'food', game: 'game', decor: 'decor', acc: 'acc', trick: 'trick', species: 'species', moves: 'moves', hints: 'moves' };

/**
 * Draw the wishes of a game day (deterministic for a given state + day key).
 * @returns {Array<{ id: string, params: object, target: number, progress: number, done: boolean }>}
 */
export function generateQuests(state, key) {
  const rand = seededRandom(state.seed, key);
  const level = levelFor(state.friendship);
  const eligible = [];
  for (const def of QUEST_TYPES) {
    if (level < def.minLevel) continue;
    const cands = candidates(def, state, key);
    if (cands.length) eligible.push({ def, cands });
  }
  const chosen = [];
  let minigames = 0;
  for (const entry of shuffle(eligible, rand)) {
    if (chosen.length >= Q.perDay) break;
    if (entry.def.minigame && minigames >= Q.maxMinigame) continue;
    chosen.push(entry);
    if (entry.def.minigame) minigames += 1;
  }
  return chosen.map(({ def, cands }) => {
    const params = {};
    if (def.param) params[PARAM_KEY[def.param]] = pick(cands, rand);
    return { id: def.id, params, target: targetFor(def, level), progress: 0, done: false };
  });
}

function matches(q, kind, data) {
  switch (q.id) {
    case 'feed_any':
      return kind === 'feed' ? q.progress + 1 : null;
    case 'feed_treat':
      return kind === 'feed' && data.food === q.params.food ? q.target : null;
    case 'bath':
    case 'pet':
    case 'whistle':
    case 'feather':
    case 'observe':
    case 'feeder':
      return kind === q.id ? q.progress + 1 : null;
    case 'mg_play':
      return kind === 'minigame' && data.completed && data.game === q.params.game ? q.target : null;
    case 'mg_berries':
      return kind === 'minigame' && data.completed && data.game === 'berries' ? Math.max(q.progress, data.score) : null;
    case 'mg_echo':
      return kind === 'minigame' && data.completed && data.game === 'echo' ? Math.max(q.progress, data.rounds) : null;
    case 'mg_hide':
      return kind === 'minigame' && data.completed && data.game === 'hide' ? Math.max(q.progress, data.found) : null;
    case 'mg_pairs':
      return kind === 'minigame' && data.completed && data.game === 'pairs' && data.moves > 0 && data.moves <= q.params.moves ? q.target : null;
    case 'mg_quiz':
      return kind === 'minigame' && data.completed && data.game === 'quiz' ? Math.max(q.progress, data.found) : null;
    case 'mg_cozy':
      return kind === 'minigame' && data.completed && data.game === 'cozy' && data.rounds >= 3 && data.moves <= q.params.moves ? q.target : null;
    case 'observe_species':
      return kind === 'observe' && data.species === q.params.species ? q.target : null;
    case 'water':
    case 'cuddle':
    case 'display':
    case 'photo':
      return kind === q.id ? q.progress + 1 : null;
    case 'walk':
      return kind === 'decor' && data.decor === q.params.decor ? q.target : null;
    case 'wear':
      return kind === 'equip' && data.id === q.params.acc ? q.target : null;
    case 'trick':
      return kind === 'trick' && data.trick === q.params.trick ? q.target : null;
    default:
      return null;
  }
}

/**
 * Advance the wishes after a player action.
 * kind: 'feed' {food} | 'bath' | 'pet' | 'whistle' | 'feather' | 'observe' {species} | 'feeder'
 *       | 'minigame' {game, mode, completed, score, rounds, found, moves} | 'decor' {decor}
 *       | 'equip' {id} | 'trick' {trick} | 'water' | 'cuddle' | 'display' | 'photo'
 * Mini-game wishes accept both modes (data.game is the base game id).
 */
export function progressQuests(ctx, kind, data = {}) {
  const { state, events } = ctx;
  const quests = state.daily.quests;
  quests.forEach((q, index) => {
    if (q.done) return;
    const next = matches(q, kind, data);
    if (next == null || next <= q.progress) return;
    q.progress = Math.min(q.target, next);
    if (q.progress >= q.target) {
      q.done = true;
      const ev = { type: 'questDone', index, quest: describeQuest(q, state), rewards: [] };
      events.push(ev);
      ev.rewards = grant(ctx, Q.reward, 'quest');
      const friendship = gainFriendship(ctx, 'quest');
      if (friendship > 0) ev.rewards.push({ kind: 'friendship', amount: friendship });
    } else {
      events.push({ type: 'questProgress', index, quest: describeQuest(q, state) });
    }
  });
  if (quests.length && state.daily.questBonus === 'pending' && quests.every((q) => q.done)) {
    state.daily.questBonus = 'ready';
    events.push({ type: 'allQuestsDone', bonus: Q.allBonus.slice(), text: t('quests.allDone', {}, state) });
  }
}

/** Grant the bonus of the 3 wishes (action claimQuestBonus, or automatically at day change). */
export function claimQuestBonus(ctx, { auto = false } = {}) {
  const { state } = ctx;
  if (state.daily.questBonus !== 'ready') {
    ctx.events.push({ type: 'refused', action: 'claimQuestBonus', reason: state.daily.questBonus === 'claimed' ? 'claimed' : 'notReady' });
    return;
  }
  state.daily.questBonus = 'claimed';
  const rewards = grant(ctx, Q.allBonus, 'questBonus', seededRandom(state.seed, 'bonus', state.daily.dayKey));
  ctx.events.push({ type: 'questBonus', rewards, auto });
}

/** Wish with its resolved bubble text. */
export function describeQuest(q, state) {
  const vars = { n: q.params.moves ?? q.target };
  if (q.params.species) vars.species = itemName(q.params.species);
  if (q.params.food) vars.food = lowerFirst(itemName(q.params.food));
  if (q.params.game) {
    vars.game = itemName(q.params.game);
    vars.gameTo = MINIGAME_BY_ID.get(q.params.game)?.toPlay || vars.game;
  }
  if (q.params.decor) {
    vars.decor = itemName(q.params.decor);
    vars.decorAt = t(`decorsAt.${q.params.decor}`, {}, state);
  }
  if (q.params.acc) vars.acc = ACC_BY_ID.get(q.params.acc)?.the || itemName(q.params.acc);
  if (q.params.trick) vars.trick = itemName(q.params.trick);
  return { ...q, params: { ...q.params }, text: t(`quests.${q.id}`, vars, state) };
}

/**
 * Selector: today's wishes with texts.
 * @returns {{ dayKey: string, quests: object[], doneCount: number, bonus: 'pending'|'ready'|'claimed', left: number }}
 */
export function getQuests(state) {
  const quests = state.daily.quests.map((q) => describeQuest(q, state));
  const doneCount = quests.filter((q) => q.done).length;
  return { dayKey: state.daily.dayKey, quests, doneCount, left: quests.length - doneCount, bonus: state.daily.questBonus };
}
