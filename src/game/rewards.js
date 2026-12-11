// Wazo — granting rewards (seeds, foods, supplies, swatches, accessories, treasures, letters...). Pure.
// Reward specs: see src/data/unlocks.js. grant() returns the RESOLVED rewards:
//   { kind: 'seeds', amount }            { kind: 'food', id, qty }       { kind: 'supply', id, qty }
//   { kind: 'color'|'acc'|'perch'|'decor'|'special', id, duplicate, seeds? }
//   { kind: 'treasure', id, duplicate, seeds? }   { kind: 'feeder', id: 'prop.feeder' }
//   { kind: 'friendship', amount }       { kind: 'letter', letterKind, index?, level?, key?, title, text, signature }
//   { kind: 'title', id }
// Low-level feedback events: 'seeds' (each gain) and 'item' (each object).

import { TUNING } from '../data/tuning.js';
import { COLORS } from '../data/colors.js';
import { TREASURES } from '../data/items.js';
import { SECRETS } from '../data/secrets.js';
import { OWNED_KEY, TREATS, itemName } from './catalog.js';
import { stateRandom, pick, pickWeighted, pickWeightedKey } from './rng.js';
import { addFriendshipPoints, levelFor } from './friendship.js';
import { t, format } from './text.js';

/** Add seeds (> 0) and emit a 'seeds' event. */
export function addSeeds(ctx, amount, reason) {
  if (!(amount > 0)) return 0;
  ctx.state.seeds += amount;
  ctx.events.push({ type: 'seeds', amount, reason, total: ctx.state.seeds });
  return amount;
}

export function addFood(ctx, id, qty, source) {
  const foods = ctx.state.foods;
  foods[id] = (foods[id] || 0) + qty;
  ctx.events.push({ type: 'item', kind: 'food', id, qty, source, duplicate: false });
}

/** Add a supply (bubble bath, feast, seed packet) to state.supplies. */
export function addSupply(ctx, id, qty, source) {
  const supplies = ctx.state.supplies;
  supplies[id] = (supplies[id] || 0) + qty;
  ctx.events.push({ type: 'item', kind: 'supply', id, qty, source, duplicate: false });
}

/** Does the state own this object? kind: 'color' | 'acc' | 'decor' | 'perch' | 'special' | 'treasure' | 'food' | 'supply'. */
export function owns(state, kind, id) {
  if (kind === 'treasure') return state.treasures.includes(id);
  if (kind === 'food') return (state.foods[id] || 0) > 0;
  if (kind === 'supply') return ((state.supplies || {})[id] || 0) > 0;
  const list = state.owned[OWNED_KEY[kind]];
  return Array.isArray(list) && list.includes(id);
}

/** Rarity weights of treasures (rare boosted from level 6). */
export function treasureRarityWeights(state) {
  const n = TUNING.nest;
  return levelFor(state.friendship) >= n.boostLevel ? n.treasureRarityBoosted : n.treasureRarity;
}

/** Treasures that the nest and { kind: 'treasure' } rewards can draw (exclusive ones excluded). */
export const NEST_TREASURES = TREASURES.filter((x) => x.nest !== false);

/**
 * Draw a treasure id among the nest treasures: rarity first (imposed if `rarity`), then
 * within the rarity, treasures not owned yet weigh x nest.unownedMult.
 * @param {object} state
 * @param {() => number} rand
 * @param {'C'|'PC'|'R'} [rarity]
 */
export function drawTreasure(state, rand, rarity) {
  const r = rarity || pickWeightedKey(treasureRarityWeights(state), rand);
  let pool = NEST_TREASURES.filter((x) => x.rarity === r);
  if (!pool.length) pool = NEST_TREASURES;
  const mult = TUNING.nest.unownedMult;
  return pickWeighted(pool, rand, (x) => (state.treasures.includes(x.id) ? 1 : mult)).id;
}

/**
 * Grant a list of reward specs.
 * @param {object} ctx { state, now, events }
 * @param {object[]} specs
 * @param {string} source reason shown in events ('level3', 'days7', 'nest', 'reunion'...)
 * @param {() => number} [rand] defaults to the state's own RNG
 * @returns {object[]} resolved rewards
 */
export function grant(ctx, specs, source, rand) {
  const r = rand || stateRandom(ctx.state);
  const out = [];
  for (const spec of specs || []) {
    const res = grantOne(ctx, spec, source, r);
    if (res) out.push(res);
  }
  return out;
}

function grantOne(ctx, spec, source, rand) {
  const { state, events } = ctx;
  switch (spec.kind) {
    case 'seeds':
      addSeeds(ctx, spec.amount, source);
      return { kind: 'seeds', amount: spec.amount };
    case 'food': {
      const qty = spec.qty ?? 1;
      addFood(ctx, spec.id, qty, source);
      return { kind: 'food', id: spec.id, qty };
    }
    case 'supply': {
      const qty = spec.qty ?? 1;
      addSupply(ctx, spec.id, qty, source);
      return { kind: 'supply', id: spec.id, qty };
    }
    case 'treat': {
      const id = pick(TREATS, rand);
      addFood(ctx, id, 1, source);
      return { kind: 'food', id, qty: 1 };
    }
    case 'color':
    case 'acc':
    case 'perch':
    case 'decor':
    case 'special':
      return grantOwned(ctx, spec.kind, spec.id, source);
    case 'treasure':
      return grantTreasure(ctx, spec.id ?? drawTreasure(state, rand, spec.rarity), source);
    case 'feeder': {
      const duplicate = state.owned.feeder === true;
      state.owned.feeder = true;
      events.push({ type: 'item', kind: 'feeder', id: 'prop.feeder', source, duplicate });
      return { kind: 'feeder', id: 'prop.feeder', duplicate };
    }
    case 'friendship':
      addFriendshipPoints(ctx, spec.amount, source);
      return { kind: 'friendship', amount: spec.amount };
    case 'letter':
      return addLetter(ctx, spec, source, []);
    case 'title':
      if (!state.titles.includes(spec.id)) state.titles.push(spec.id);
      events.push({ type: 'title', id: spec.id, label: t(`carnet.titles.${spec.id}`, {}, state) });
      return { kind: 'title', id: spec.id };
    default:
      return null;
  }
}

function grantOwned(ctx, kind, id, source) {
  const owned = ctx.state.owned;
  const key = OWNED_KEY[kind];
  if (!Array.isArray(owned[key])) owned[key] = [];
  const list = owned[key];
  if (list.includes(id)) {
    const seeds = TUNING.duplicateItemSeeds;
    ctx.events.push({ type: 'item', kind, id, source, duplicate: true, seeds });
    addSeeds(ctx, seeds, 'duplicate');
    return { kind, id, duplicate: true, seeds };
  }
  list.push(id);
  ctx.events.push({ type: 'item', kind, id, source, duplicate: false });
  return { kind, id, duplicate: false };
}

/** Treasures of a shelf (1 or 2). */
export function shelfTreasures(shelf) {
  return TREASURES.filter((x) => (x.shelf || 1) === shelf);
}

/**
 * Add a treasure; duplicate -> seeds. Completing a shelf: shelf 1 -> the 'collection'
 * swatch (Nacre) ; shelf 2 -> tuning.treasureShelves[2] (seeds + title magpie).
 */
export function grantTreasure(ctx, id, source) {
  const { state } = ctx;
  if (state.treasures.includes(id)) {
    const seeds = TUNING.nest.duplicateSeeds;
    ctx.events.push({ type: 'item', kind: 'treasure', id, source, duplicate: true, seeds });
    addSeeds(ctx, seeds, 'duplicate');
    return { kind: 'treasure', id, duplicate: true, seeds };
  }
  state.treasures.push(id);
  ctx.events.push({ type: 'item', kind: 'treasure', id, source, duplicate: false });
  const def = TREASURES.find((x) => x.id === id);
  const shelf = (def && def.shelf) || 1;
  if (shelfTreasures(shelf).every((x) => state.treasures.includes(x.id))) {
    const specs =
      shelf === 1
        ? COLORS.filter((c) => c.source === 'collection').map((c) => ({ kind: 'color', id: c.id }))
        : TUNING.treasureShelves[shelf] || [];
    const ev = { type: 'collectionComplete', shelf, rewards: [] };
    if (shelf === 2) ev.text = t('carnet.shelf2Complete', {}, state);
    ctx.events.push(ev);
    ev.rewards = grant(ctx, specs, `shelf${shelf}`);
  }
  return { kind: 'treasure', id, duplicate: false };
}

/**
 * Store a letter and emit a 'letter' event.
 * spec.id: 'friendship' (spec.index) | 'level' (spec.level) | 'days90' | 'days365' | 'secret' (spec.key)
 */
export function addLetter(ctx, spec, source, rewards = []) {
  const { state } = ctx;
  const letter = { kind: spec.id, at: ctx.now };
  if (spec.id === 'friendship') letter.index = spec.index;
  if (spec.id === 'level') letter.level = spec.level;
  if (spec.id === 'secret') letter.key = spec.key;
  state.letters.push(letter);
  const resolved = resolveLetter(letter, state);
  ctx.events.push({ type: 'letter', ...resolved, source, rewards });
  return { kind: 'letter', ...resolved };
}

/** Title and text of a stored letter (for the carnet). Paragraphs are separated by \n\n. */
export function resolveLetter(letter, state) {
  const base = { letterKind: letter.kind, at: letter.at };
  const title = t('letters.title', {}, state);
  const signature = t('letters.signature', {}, state);
  switch (letter.kind) {
    case 'friendship':
      return { ...base, index: letter.index, title, text: t('letters.list', { variant: letter.index }, state), signature };
    case 'level':
      return { ...base, level: letter.level, title, text: t(`letters.levels.${letter.level}`, {}, state), signature };
    case 'days90':
    case 'days365':
      return { ...base, title, text: t(`letters.${letter.kind}`, {}, state), signature };
    case 'secret': {
      const s = SECRETS.find((x) => `secret:${x.month}-${x.day}` === letter.key);
      return {
        ...base,
        key: letter.key,
        title: s ? format(s.title || t('events.secret.title'), {}, state) : t('events.secret.title', {}, state),
        text: s ? format(s.message || '', {}, state) : '',
        signature: s && s.signed ? signature : '',
      };
    }
    default:
      return { ...base, title: '', text: '', signature: '' };
  }
}

/** Human label of a resolved reward (popups). */
export function describeReward(reward, state = null) {
  const item = reward.id ? itemName(reward.id) || t(`carnet.titles.${reward.id}`, {}, state) : '';
  if (reward.duplicate && reward.seeds) return t('rewards.duplicate', { item, seeds: reward.seeds }, state);
  switch (reward.kind) {
    case 'seeds':
      return t('rewards.seeds', { amount: reward.amount }, state);
    case 'food':
      return t('rewards.food', { item, qty: reward.qty }, state);
    case 'supply':
      return t('rewards.supply', { item, qty: reward.qty }, state);
    case 'special':
      return t('rewards.acc', { item }, state); // '{item}'
    case 'friendship':
      return t('rewards.friendship', { amount: reward.amount }, state);
    case 'letter':
      return t('rewards.letter', {}, state);
    default:
      return t(`rewards.${reward.kind}`, { item }, state);
  }
}
