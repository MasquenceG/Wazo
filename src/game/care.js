// Wazo — direct care interactions (GDD §4.2, §4.5). Pure.
// Every interaction works whatever the mood; the first one while Sulky triggers
// a mini-reconciliation ('reconcile' event).

import { TUNING } from '../data/tuning.js';
import { FOOD_BY_ID, TRICK_BY_ID, itemName } from './catalog.js';
import { getMood } from './mood.js';
import { addNeed } from './needs.js';
import { gainFriendship, addFriendshipPoints, isUnlocked, unlockLevel } from './friendship.js';
import { progressQuests } from './quests.js';
import { progressWeekly } from './weekly.js';
import { getVoice } from './voice.js';
import { gameMonth } from './time.js';
import { t } from './text.js';

function refuse(ctx, action, reason, extra = {}) {
  ctx.events.push({ type: 'refused', action, reason, ...extra });
}

/** Start of an interaction: mood before the action + reconciliation if Sulky. */
function begin(ctx) {
  const { state } = ctx;
  const mood = getMood(state).id;
  if (mood === 'sulky' && !state.flags.reconciled) {
    state.flags.reconciled = true;
    ctx.events.push({ type: 'reconcile', text: t('care.reconcile', {}, state) });
  }
  return { radiant: mood === 'radiant' };
}

/** Action pet {streak?}: one stroke (0.6 s of rubbing); streak = strokes in the current rub. */
export function pet(ctx, streakRaw) {
  const { state } = ctx;
  const P = TUNING.pet;
  const streak = Math.max(1, Math.floor(Number(streakRaw) || 1));
  const { radiant } = begin(ctx);
  const ev = { type: 'pet', streak, melt: streak >= P.meltAt, tickle: streak > P.tickleAt, fun: 0, friendship: 0 };
  ctx.events.push(ev);
  ev.fun = addNeed(state, 'fun', P.fun);
  ev.friendship = gainFriendship(ctx, 'pet', { radiant });
  progressQuests(ctx, 'pet');
  progressWeekly(ctx, 'pet');
}

/** Action feed {food}: food dropped on the bird. Refused (food given back) if satiety >= 95. */
export function feed(ctx, food) {
  const { state, now } = ctx;
  const def = FOOD_BY_ID.get(food);
  if (!def) return refuse(ctx, 'feed', 'unknown', { food });
  if (!def.free && !((state.foods[food] || 0) > 0)) return refuse(ctx, 'feed', 'noFood', { food });
  if (state.needs.satiety >= TUNING.food.refuseAbove) {
    return refuse(ctx, 'feed', 'full', { food, text: t('care.refused.full', {}, state) });
  }
  const { radiant } = begin(ctx);
  if (!def.free) {
    state.foods[food] -= 1;
    if (state.foods[food] <= 0) delete state.foods[food];
  }
  const favorite = !!def.treat && food === state.bird.favoriteFood;
  const winter = def.funWinter != null && (def.winterMonths || []).includes(gameMonth(now));
  const funBase = (winter ? def.funWinter : def.fun) * (favorite ? TUNING.friendship.favoriteFoodMult : 1);
  const ev = { type: 'feed', food, favorite, satiety: 0, fun: 0, friendship: 0, left: def.free ? null : state.foods[food] || 0 };
  ctx.events.push(ev);
  ev.satiety = addNeed(state, 'satiety', def.satiety);
  ev.fun = addNeed(state, 'fun', funBase);

  if (favorite) {
    const discovered = !state.bird.favoriteKnown;
    state.bird.favoriteKnown = true;
    ctx.events.push({
      type: 'favoriteFood',
      food,
      discovered,
      text: discovered ? t('care.favoriteFound', { food: itemName(food) }, state) : t('care.favorite', {}, state),
    });
  } else if (def.treat && !state.bird.favoriteKnown && !state.flags.notFavoriteHint) {
    state.flags.notFavoriteHint = true;
    ctx.events.push({ type: 'notFavorite', food, text: t('care.notFavorite', {}, state) });
  }

  if (def.friendship) {
    // Cake: friendship outside caps, instead of the meal points.
    ev.friendship = addFriendshipPoints(ctx, def.friendship, 'cake');
    ev.cake = true;
  } else {
    ev.friendship = gainFriendship(ctx, 'meal', { radiant, mult: favorite ? TUNING.friendship.favoriteFoodMult : 1 });
  }
  progressQuests(ctx, 'feed', { food });
  if (!def.free) progressWeekly(ctx, 'treat', { food });
}

const BUBBLES = 'item.bubbles';

/**
 * Action bath: +60 cleanliness. Refused ('clean': he dips a foot) if cleanliness >= 90.
 * A bubble bath in stock is used by the bath: +10 fun, bubbles: true (fx.bubble).
 */
export function bath(ctx) {
  const { state } = ctx;
  const B = TUNING.bath;
  if (state.needs.clean >= B.refuseAbove) return refuse(ctx, 'bath', 'clean', { text: t('care.refused.clean', {}, state) });
  const { radiant } = begin(ctx);
  const bubbles = (state.supplies[BUBBLES] || 0) > 0;
  const ev = { type: 'bath', clean: 0, friendship: 0, bubbles };
  ctx.events.push(ev);
  ev.clean = addNeed(state, 'clean', B.clean);
  if (bubbles) {
    state.supplies[BUBBLES] -= 1;
    if (state.supplies[BUBBLES] <= 0) delete state.supplies[BUBBLES];
    ev.fun = addNeed(state, 'fun', TUNING.bubbles.fun);
    ev.bubblesLeft = state.supplies[BUBBLES] || 0;
    ev.text = t('care.bubbles', {}, state);
  }
  ev.friendship = gainFriendship(ctx, 'bath', { radiant });
  progressQuests(ctx, 'bath');
}

/** Action whistle: she plays 3 notes, he answers (his own song from level 7). */
export function whistle(ctx) {
  const { state } = ctx;
  const { radiant } = begin(ctx);
  const ownSong = isUnlocked(state, 'song');
  const ev = { type: 'whistle', ownSong, song: ownSong ? getVoice(state).song : null, fun: 0, friendship: 0 };
  ctx.events.push(ev);
  ev.fun = addNeed(state, 'fun', TUNING.whistle.fun);
  ev.friendship = gainFriendship(ctx, 'whistle', { radiant });
  progressQuests(ctx, 'whistle');
  progressWeekly(ctx, 'whistle');
}

/** Action featherCatch: the feather was caught (max 3 per game). */
export function featherCatch(ctx) {
  const { state } = ctx;
  const F = TUNING.feather;
  if (state.feather.catches >= F.maxCatches) return refuse(ctx, 'featherCatch', 'featherMax');
  begin(ctx);
  state.feather.catches += 1;
  const fun = addNeed(state, 'fun', F.funPerCatch);
  ctx.events.push({ type: 'featherCatch', catches: state.feather.catches, fun, done: state.feather.catches >= F.maxCatches });
}

/** Action featherEnd: end of a feather game (3 catches or 15 s). */
export function featherEnd(ctx) {
  const { state } = ctx;
  const { radiant } = begin(ctx);
  const catches = state.feather.catches;
  state.feather.catches = 0;
  const ev = { type: 'featherEnd', catches, friendship: 0, text: t('care.featherDone', { n: catches }, state) };
  ctx.events.push(ev);
  ev.friendship = gainFriendship(ctx, 'feather', { radiant });
  progressQuests(ctx, 'feather');
}

/**
 * Action trick {trick}: dance (4), bow (6), spin (8), concert (13), wave (16), finale (19).
 * Combo tricks (concert, finale) have no own tag: `combo` = tags played one after the other
 * (`anim` = the first one), `song` = his 8 notes for the concert, `fx` = particles.
 */
export function trick(ctx, id) {
  const { state } = ctx;
  if (!TRICK_BY_ID.has(id)) return refuse(ctx, 'trick', 'unknown');
  if (!isUnlocked(state, `trick.${id}`)) return refuse(ctx, 'trick', 'locked', { level: unlockLevel(`trick.${id}`) });
  begin(ctx);
  const def = TRICK_BY_ID.get(id);
  const fun = addNeed(state, 'fun', TUNING.trick.fun);
  ctx.events.push({
    type: 'trick',
    trick: id,
    anim: def.combo ? def.combo[0] : id,
    combo: def.combo ? def.combo.slice() : null,
    song: def.song ? getVoice(state).song : null,
    fx: (def.fx || []).slice(),
    fun,
  });
  progressQuests(ctx, 'trick', { trick: id });
}

/** Action cuddle {seconds}: long press >= 2 s (level 9); +1 fun/s, max 10 per cuddle. */
export function cuddle(ctx, secondsRaw) {
  const { state } = ctx;
  const C = TUNING.cuddle;
  if (!isUnlocked(state, 'cuddle')) return refuse(ctx, 'cuddle', 'locked', { level: unlockLevel('cuddle') });
  begin(ctx);
  const seconds = Math.max(0, Number(secondsRaw) || 0);
  const fun = addNeed(state, 'fun', Math.min(C.maxFun, Math.floor(seconds * C.funPerSec)));
  ctx.events.push({ type: 'cuddle', seconds, fun, text: t('care.cuddle', {}, state) });
  progressQuests(ctx, 'cuddle');
}
