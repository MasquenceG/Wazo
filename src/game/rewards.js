// Wazo — granting rewards (seeds, foods, swatches, accessories, treasures, letters...). Pure.
// Reward specs: see src/data/unlocks.js. grant() returns the RESOLVED rewards:
//   { kind: 'seeds', amount }            { kind: 'food', id, qty }
//   { kind: 'color'|'acc'|'perch'|'decor', id, duplicate, seeds? }
//   { kind: 'treasure', id, duplicate, seeds? }   { kind: 'feeder', id: 'prop.feeder' }
//   { kind: 'friendship', amount }       { kind: 'letter', letterKind, index?, key?, title, text }
//   { kind: 'title', id }
// Low-level feedback events: 'seeds' (each gain) and 'item' (each object).

import { TUNING } from '../data/tuning.js';
import { COLORS } from '../data/colors.js';
import { TREASURES } from '../data/items.js';
import { SECRETS } from '../data/secrets.js';
import { OWNED_KEY, TREATS, itemName } from './catalog.js';
import { stateRandom, pick, pickWeightedKey } from './rng.js';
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

/** Does the state own this object? kind: 'color' | 'acc' | 'decor' | 'perch' | 'treasure' | 'food'. */
export function owns(state, kind, id) {
  if (kind === 'treasure') return state.treasures.includes(id);
  if (kind === 'food') return (state.foods[id] || 0) > 0;
  const list = state.owned[OWNED_KEY[kind]];
  return Array.isArray(list) && list.includes(id);
}

/** Rarity weights of treasures (rare boosted from level 6). */
export function treasureRarityWeights(state) {
  const n = TUNING.nest;
  return levelFor(state.friendship) >= n.boostLevel ? n.treasureRarityBoosted : n.treasureRarity;
}

/** Draw a treasure id: rarity first, then uniform within the rarity. */
export function drawTreasure(state, rand) {
  const rarity = pickWeightedKey(treasureRarityWeights(state), rand);
  return pick(TREASURES.filter((x) => x.rarity === rarity), rand).id;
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
    case 'treat': {
      const id = pick(TREATS, rand);
      addFood(ctx, id, 1, source);
      return { kind: 'food', id, qty: 1 };
    }
    case 'color':
    case 'acc':
    case 'perch':
    case 'decor':
      return grantOwned(ctx, spec.kind, spec.id, source);
    case 'treasure':
      return grantTreasure(ctx, spec.id ?? drawTreasure(state, rand), source);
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
  const list = ctx.state.owned[OWNED_KEY[kind]];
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

/** Add a treasure; duplicate -> seeds; full collection -> the 'collection' swatch. */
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
  if (TREASURES.every((x) => state.treasures.includes(x.id))) {
    const specs = COLORS.filter((c) => c.source === 'collection').map((c) => ({ kind: 'color', id: c.id }));
    const rewards = grant(ctx, specs, 'collection');
    ctx.events.push({ type: 'collectionComplete', rewards });
  }
  return { kind: 'treasure', id, duplicate: false };
}

/**
 * Store a letter and emit a 'letter' event.
 * spec.id: 'friendship' (spec.index) | 'days365' | 'secret' (spec.key, spec.title, spec.message)
 */
export function addLetter(ctx, spec, source, rewards = []) {
  const { state } = ctx;
  const letter = { kind: spec.id, at: ctx.now };
  if (spec.id === 'friendship') letter.index = spec.index;
  if (spec.id === 'secret') letter.key = spec.key;
  state.letters.push(letter);
  const resolved = resolveLetter(letter, state);
  ctx.events.push({ type: 'letter', ...resolved, source, rewards });
  return { kind: 'letter', ...resolved };
}

/** Title and text of a stored letter (for the carnet). */
export function resolveLetter(letter, state) {
  const base = { letterKind: letter.kind, at: letter.at };
  if (letter.kind === 'friendship') {
    return { ...base, index: letter.index, title: t('letters.title', {}, state), text: t('letters.list', { variant: letter.index }, state), signature: t('letters.signature', {}, state) };
  }
  if (letter.kind === 'days365') {
    return { ...base, title: t('letters.title', {}, state), text: t('letters.days365', {}, state), signature: t('letters.signature', {}, state) };
  }
  if (letter.kind === 'secret') {
    const s = SECRETS.find((x) => `secret:${x.month}-${x.day}` === letter.key);
    return {
      ...base,
      key: letter.key,
      title: s ? format(s.title || t('events.secret.title'), {}, state) : t('events.secret.title', {}, state),
      text: s ? format(s.message || '', {}, state) : '',
      signature: '',
    };
  }
  return { ...base, title: '', text: '', signature: '' };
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
    case 'friendship':
      return t('rewards.friendship', { amount: reward.amount }, state);
    case 'letter':
      return t('rewards.letter', {}, state);
    default:
      return t(`rewards.${reward.kind}`, { item }, state);
  }
}
