// Wazo — style and walk: colors, accessories, decor, perch, feeder (GDD §4.5, §4.6). Pure.

import { TUNING } from '../data/tuning.js';
import { ZONES, ACC_BY_ID, COLOR_BY_ID, DECOR_BY_ID, PERCH_BY_ID, paletteToRamps } from './catalog.js';
import { isUnlocked, unlockLevel } from './friendship.js';
import { progressQuests } from './quests.js';
import { MINUTE } from './time.js';
import { t } from './text.js';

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

/** Number of display slots unlocked by the nest: 0, 1 (level 11) or 2 (level 17). */
export function displaySlots(state) {
  return isUnlocked(state, 'display2') ? 2 : isUnlocked(state, 'display') ? 1 : 0;
}

/**
 * Action displayTreasure {slot, id}: show an owned treasure by the nest (slot 1 from level 11,
 * slot 2 from level 17) ; id null = put it back. A treasure shown in the other slot moves.
 */
export function displayTreasure(ctx, slotRaw, id) {
  const { state } = ctx;
  const slots = displaySlots(state);
  if (!slots) return refuse(ctx, 'displayTreasure', 'locked', { level: unlockLevel('display') });
  const slot = Number(slotRaw);
  if (slot !== 1 && slot !== 2) return refuse(ctx, 'displayTreasure', 'unknown');
  if (slot > slots) return refuse(ctx, 'displayTreasure', 'locked', { level: unlockLevel('display2') });
  if (!Array.isArray(state.display)) state.display = [null, null];
  const i = slot - 1;
  const prev = state.display[i] ?? null;
  if (id != null) {
    if (!state.treasures.includes(id)) return refuse(ctx, 'displayTreasure', 'notOwned', { id });
    const other = state.display.indexOf(id);
    if (other >= 0 && other !== i) state.display[other] = null;
  }
  state.display[i] = id ?? null;
  ctx.events.push({ type: 'displayChanged', slot, id: id ?? null, prev, display: state.display.slice() });
  if (id != null && id !== prev) progressQuests(ctx, 'display');
}

/** Action photoTaken: the photo mode saved or shared a picture (level 14). */
export function photoTaken(ctx) {
  const { state } = ctx;
  if (!isUnlocked(state, 'photo')) return refuse(ctx, 'photoTaken', 'locked', { level: unlockLevel('photo') });
  ctx.events.push({ type: 'photo' });
  progressQuests(ctx, 'photo');
}

const FEAST = 'item.feast';

/** Selector: feeder status (kind 'seed' | 'feast' while active ; feasts in stock). */
export function getFeeder(state, now) {
  const active = !!state.owned.feeder && state.feederUntil > now;
  const feasts = (state.supplies || {})[FEAST] || 0;
  const feastUnlocked = isUnlocked(state, 'feast');
  return {
    owned: !!state.owned.feeder,
    active,
    kind: active ? state.feederKind || 'seed' : null,
    until: active ? state.feederUntil : 0,
    remainingMs: active ? state.feederUntil - now : 0,
    remainingMin: active ? Math.ceil((state.feederUntil - now) / MINUTE) : 0,
    cost: TUNING.feeder.cost,
    feasts,
    // the panel offers the choice "Remplir — 20" / "Festin (×n)" when a feast can be laid
    canFeast: !!state.owned.feeder && feastUnlocked && feasts > 0,
    canFill: !!state.owned.feeder && !active,
  };
}

/**
 * Action fillFeeder {kind?}: 'seed' (default): 20 seeds, visitor chance 0.6 for 30 real
 * minutes, refused while the feeder is full ; 'feast': uses 1 item.feast (level 7), chance
 * 0.6 and rare species x2 for 30 minutes, replaces any current fill and restarts the timer.
 */
export function fillFeeder(ctx, kindRaw = 'seed') {
  const { state, now } = ctx;
  const F = TUNING.feeder;
  const kind = kindRaw === 'feast' ? 'feast' : 'seed';
  if (!state.owned.feeder) return refuse(ctx, 'fillFeeder', 'locked', { level: unlockLevel('feeder') });
  if (kind === 'feast') {
    if (!isUnlocked(state, 'feast')) return refuse(ctx, 'fillFeeder', 'locked', { level: unlockLevel('feast') });
    if (!((state.supplies[FEAST] || 0) > 0)) return refuse(ctx, 'fillFeeder', 'noFeast');
    state.supplies[FEAST] -= 1;
    if (state.supplies[FEAST] <= 0) delete state.supplies[FEAST];
    state.feederUntil = now + F.feastDurationMin * MINUTE;
    state.feederKind = 'feast';
    ctx.events.push({ type: 'feederFilled', kind, until: state.feederUntil, price: 0, seeds: state.seeds, feasts: state.supplies[FEAST] || 0, text: t('feeder.feastFilled', {}, state) });
  } else {
    if (state.feederUntil > now) return refuse(ctx, 'fillFeeder', 'feederFull', { until: state.feederUntil });
    if (state.seeds < F.cost) return refuse(ctx, 'fillFeeder', 'seeds', { missing: F.cost - state.seeds, price: F.cost });
    state.seeds -= F.cost;
    state.feederUntil = now + F.durationMin * MINUTE;
    state.feederKind = 'seed';
    ctx.events.push({ type: 'feederFilled', kind, until: state.feederUntil, price: F.cost, seeds: state.seeds, text: t('feeder.filled', {}, state) });
  }
  progressQuests(ctx, 'feeder', {});
}

/** tick: emit 'feederEmpty' once when the timer runs out. */
export function checkFeeder(ctx) {
  const { state, now } = ctx;
  if (state.feederUntil && state.feederUntil <= now) {
    state.feederUntil = 0;
    state.feederKind = 'seed';
    ctx.events.push({ type: 'feederEmpty' });
  }
}
