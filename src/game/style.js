// Wazo — style and walk: colors, accessories, decor, perch, feeder (GDD §4.5, §4.6). Pure.

import { TUNING } from '../data/tuning.js';
import { ZONES, ACC_BY_ID, COLOR_BY_ID, DECOR_BY_ID, PERCH_BY_ID, paletteToRamps } from './catalog.js';
import { isUnlocked, unlockLevel } from './friendship.js';
import { progressQuests } from './quests.js';
import { MINUTE } from './time.js';

function refuse(ctx, action, reason, extra = {}) {
  ctx.events.push({ type: 'refused', action, reason, ...extra });
}

/** Action setColor {zone, color}: color workshop (level 2), free to change. */
export function setColor(ctx, zone, color) {
  const { state } = ctx;
  if (!isUnlocked(state, 'workshop')) return refuse(ctx, 'setColor', 'locked', { level: unlockLevel('workshop') });
  if (!ZONES.includes(zone) || !COLOR_BY_ID.has(color)) return refuse(ctx, 'setColor', 'unknown');
  if (!state.owned.colors.includes(color)) return refuse(ctx, 'setColor', 'notOwned');
  const prev = state.bird.palette[zone];
  state.bird.palette[zone] = color;
  ctx.events.push({ type: 'colorChanged', zone, color, prev, palette: { ...state.bird.palette }, ramps: paletteToRamps(state.bird.palette) });
}

/**
 * Action equip {slot?, id}: id null = remove what is worn on `slot`.
 * Accessories are unlocked at level 2.
 */
export function equip(ctx, slotRaw, id) {
  const { state } = ctx;
  if (!isUnlocked(state, 'accessories')) return refuse(ctx, 'equip', 'locked', { level: unlockLevel('accessories') });
  if (id == null) {
    if (slotRaw !== 'head' && slotRaw !== 'neck') return refuse(ctx, 'equip', 'unknown');
    const prev = state.bird.equip[slotRaw];
    state.bird.equip[slotRaw] = null;
    ctx.events.push({ type: 'equipped', slot: slotRaw, id: null, prev, equip: { ...state.bird.equip } });
    return;
  }
  const def = ACC_BY_ID.get(id);
  if (!def || (slotRaw && slotRaw !== def.slot)) return refuse(ctx, 'equip', 'unknown');
  if (!state.owned.acc.includes(id)) return refuse(ctx, 'equip', 'notOwned');
  const prev = state.bird.equip[def.slot];
  state.bird.equip[def.slot] = id;
  ctx.events.push({ type: 'equipped', slot: def.slot, id, prev, equip: { ...state.bird.equip } });
  progressQuests(ctx, 'equip', { id });
}

/** Action setDecor {decor}: walk to an owned decor. */
export function setDecor(ctx, decor) {
  const { state } = ctx;
  if (!DECOR_BY_ID.has(decor)) return refuse(ctx, 'setDecor', 'unknown');
  if (!state.owned.decors.includes(decor)) return refuse(ctx, 'setDecor', 'notOwned');
  const prev = state.decor;
  state.decor = decor;
  ctx.events.push({ type: 'decorChanged', decor, prev, ambience: DECOR_BY_ID.get(decor).ambience });
  if (decor !== prev) progressQuests(ctx, 'decor', { decor });
}

/** Action setPerch {perch}: global perch, placed on the current decor's perch point. */
export function setPerch(ctx, perch) {
  const { state } = ctx;
  if (!PERCH_BY_ID.has(perch)) return refuse(ctx, 'setPerch', 'unknown');
  if (!state.owned.perches.includes(perch)) return refuse(ctx, 'setPerch', 'notOwned');
  const prev = state.perch;
  state.perch = perch;
  ctx.events.push({ type: 'perchChanged', perch, prev });
}

/** Selector: feeder status. */
export function getFeeder(state, now) {
  const active = !!state.owned.feeder && state.feederUntil > now;
  return {
    owned: !!state.owned.feeder,
    active,
    until: active ? state.feederUntil : 0,
    remainingMs: active ? state.feederUntil - now : 0,
    remainingMin: active ? Math.ceil((state.feederUntil - now) / MINUTE) : 0,
    cost: TUNING.feeder.cost,
  };
}

/** Action fillFeeder: 20 seeds, doubles the visitor chance for 30 real minutes. */
export function fillFeeder(ctx) {
  const { state, now } = ctx;
  const F = TUNING.feeder;
  if (!state.owned.feeder) return refuse(ctx, 'fillFeeder', 'locked', { level: unlockLevel('feeder') });
  if (state.feederUntil > now) return refuse(ctx, 'fillFeeder', 'feederFull', { until: state.feederUntil });
  if (state.seeds < F.cost) return refuse(ctx, 'fillFeeder', 'seeds', { missing: F.cost - state.seeds, price: F.cost });
  state.seeds -= F.cost;
  state.feederUntil = now + F.durationMin * MINUTE;
  ctx.events.push({ type: 'feederFilled', until: state.feederUntil, price: F.cost, seeds: state.seeds });
  progressQuests(ctx, 'feeder', {});
}

/** tick: emit 'feederEmpty' once when the timer runs out. */
export function checkFeeder(ctx) {
  const { state, now } = ctx;
  if (state.feederUntil && state.feederUntil <= now) {
    state.feederUntil = 0;
    ctx.events.push({ type: 'feederEmpty' });
  }
}
