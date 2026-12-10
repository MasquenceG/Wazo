// Wazo — first session (GDD §2): egg, robe, name (+ il/elle), nest, first care, trust. Pure.
// Phases: 'egg' -> hatch -> 'robe' -> chooseRobe -> 'name' -> setName -> 'nest'
//         -> placeNest -> 'tutorial' (feed / pet / whistle work) -> finishOnboarding -> 'play'

import { TUNING } from '../data/tuning.js';
import { SUGGESTED_NAMES } from '../data/texts.js';
import { ROBE_BY_ID, TREATS, paletteToRamps } from './catalog.js';
import { seededRandom, pick } from './rng.js';
import { dayKey } from './time.js';
import { newDaily } from './state.js';
import { raiseFriendshipTo } from './friendship.js';
import { grant } from './rewards.js';
import { countDay } from './days.js';
import { generateQuests, describeQuest } from './quests.js';
import { getVoice } from './voice.js';
import { t } from './text.js';

const NAME_RE = new RegExp(TUNING.name.pattern, 'u');

function refuse(ctx, action, reason, extra = {}) {
  ctx.events.push({ type: 'refused', action, reason, ...extra });
}

function wrongPhase(ctx, action, expected) {
  refuse(ctx, action, 'phase', { phase: ctx.state.phase, expected });
}

/**
 * Validate a bird name: 1-12 characters, letters, spaces, '-' and "'" (typographic
 * apostrophes are normalized, spaces collapsed).
 * @returns {{ ok: boolean, name: string, reason?: 'empty'|'tooLong'|'chars' }}
 */
export function validateName(raw) {
  const name = String(raw ?? '')
    .replace(/[’‘ʼ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  const len = [...name].length;
  if (len < TUNING.name.minLen) return { ok: false, name, reason: 'empty' };
  if (len > TUNING.name.maxLen) return { ok: false, name, reason: 'tooLong' };
  if (!NAME_RE.test(name) || !/\p{L}/u.test(name)) return { ok: false, name, reason: 'chars' };
  return { ok: true, name };
}

/** Selector: random suggested name ("Une idée ?"), different from `current` when possible. */
export function getNameIdea(rand, current = '') {
  const pool = SUGGESTED_NAMES.filter((n) => n !== current);
  return pick(pool.length ? pool : SUGGESTED_NAMES, rand);
}

/** Action hatch: the egg hatches (after 3 s of holding, counted by the scene). */
export function hatch(ctx) {
  const { state, now } = ctx;
  if (state.phase !== 'egg') return wrongPhase(ctx, 'hatch', 'egg');
  state.bird.favoriteFood = pick(TREATS, seededRandom(state.seed, 'favorite'));
  state.hatchedAt = now;
  state.phase = 'robe';
  ctx.events.push({ type: 'hatched', at: now });
}

/** Action chooseRobe {robe}: one of the 4 starting robes. */
export function chooseRobe(ctx, robeId) {
  const { state } = ctx;
  if (state.phase !== 'robe') return wrongPhase(ctx, 'chooseRobe', 'robe');
  const robe = ROBE_BY_ID.get(robeId);
  if (!robe) return refuse(ctx, 'chooseRobe', 'unknown');
  state.bird.robe = robe.id;
  state.bird.palette = { ...robe.palette };
  state.phase = 'name';
  ctx.events.push({ type: 'robeChosen', robe: robe.id, palette: { ...robe.palette }, ramps: paletteToRamps(robe.palette) });
}

function applyName(ctx, action, raw) {
  const v = validateName(raw);
  if (!v.ok) {
    refuse(ctx, action, 'invalidName', { detail: v.reason, text: t('names.invalid') });
    return null;
  }
  return v.name;
}

/** Action setName {name, pronoun?}: name and 'il' | 'elle' (default 'il'). */
export function setName(ctx, rawName, pronoun) {
  const { state } = ctx;
  if (state.phase !== 'name') return wrongPhase(ctx, 'setName', 'name');
  const name = applyName(ctx, 'setName', rawName);
  if (name == null) return;
  state.bird.name = name;
  if (pronoun === 'il' || pronoun === 'elle') state.bird.pronoun = pronoun;
  state.phase = 'nest';
  ctx.events.push({
    type: 'named',
    name,
    pronoun: state.bird.pronoun,
    voice: getVoice(state),
    text: t('onboarding.nameEcho', {}, state),
  });
}

/** Action placeNest: the nest is back in the apple tree. */
export function placeNest(ctx) {
  const { state } = ctx;
  if (state.phase !== 'nest') return wrongPhase(ctx, 'placeNest', 'nest');
  state.phase = 'tutorial';
  ctx.events.push({ type: 'nestPlaced', decor: state.decor });
}

/**
 * Action finishOnboarding: friendship raised to 40 (level 2), 50 seeds + 2 raspberries,
 * day 1 of "days together", first wishes. The nest stays empty until tomorrow.
 */
export function finishOnboarding(ctx) {
  const { state, now } = ctx;
  if (state.phase !== 'tutorial') return wrongPhase(ctx, 'finishOnboarding', 'tutorial');
  state.phase = 'play';
  const key = dayKey(now);
  if (state.daily.dayKey !== key) state.daily = newDaily(key);
  const ev = { type: 'onboardingDone', rewards: [], text: t('onboarding.trust', {}, state) };
  ctx.events.push(ev);
  raiseFriendshipTo(ctx, TUNING.onboarding.friendshipAtEnd, 'onboarding');
  const specs = [{ kind: 'seeds', amount: TUNING.start.seeds }];
  for (const [id, qty] of Object.entries(TUNING.start.foods)) specs.push({ kind: 'food', id, qty });
  ev.rewards = grant(ctx, specs, 'onboarding');
  countDay(ctx, key);
  state.daily.caps.visit = TUNING.friendship.dailyCap.visit; // day 1: no extra visit bonus
  state.daily.nestClaimed = true; // "Reviens demain : {name} aura peut-être trouvé quelque chose"
  state.daily.quests = generateQuests(state, key);
  ctx.events.push({ type: 'quests', quests: state.daily.quests.map((q) => describeQuest(q, state)) });
}

/** Action rename {name} (Options). */
export function rename(ctx, rawName) {
  const { state } = ctx;
  const name = applyName(ctx, 'rename', rawName);
  if (name == null) return;
  const prev = state.bird.name;
  state.bird.name = name;
  ctx.events.push({ type: 'renamed', name, prev, voice: getVoice(state) });
}

/** Action setPronoun {pronoun}: 'il' | 'elle'. */
export function setPronoun(ctx, pronoun) {
  const { state } = ctx;
  if (pronoun !== 'il' && pronoun !== 'elle') return refuse(ctx, 'setPronoun', 'unknown');
  const prev = state.bird.pronoun;
  state.bird.pronoun = pronoun;
  ctx.events.push({ type: 'pronounChanged', pronoun, prev });
}
