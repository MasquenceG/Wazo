// Wazo — planter and herbarium (GDD §4.12, §10.4). Pure.
// One global plant (the same in every decor): sow a seed packet (stage 0), water once per
// game day (+1 stage, +2 during the weekly challenge 'garden'), in bloom at stage 3. Never
// wilts. In bloom, its species weigh x3 (x4) in the visitor draw (src/game/visitors.js).

import { TUNING } from '../data/tuning.js';
import { PLANTS, SUPPLIES } from '../data/items.js';
import { PLANT_BY_ID, SUPPLY_BY_ID, itemName } from './catalog.js';
import { dayKey } from './time.js';
import { isUnlocked, unlockLevel } from './friendship.js';
import { addNeed } from './needs.js';
import { grant } from './rewards.js';
import { progressQuests } from './quests.js';
import { progressWeekly, weeklyEffect } from './weekly.js';
import { t } from './text.js';

const PL = TUNING.planter;

function refuse(ctx, action, reason, extra = {}) {
  ctx.events.push({ type: 'refused', action, reason, ...extra });
}

/** Action sow {seed}: uses 1 seed packet ; replaces the current plant (no refund). */
export function sow(ctx, seedId) {
  const { state } = ctx;
  if (!isUnlocked(state, 'planter')) return refuse(ctx, 'sow', 'locked', { level: unlockLevel('planter') });
  const def = SUPPLY_BY_ID.get(seedId);
  if (!def || def.use !== 'planter') return refuse(ctx, 'sow', 'unknown', { id: seedId });
  if (!((state.supplies[seedId] || 0) > 0)) return refuse(ctx, 'sow', 'noSeeds', { id: seedId, text: t('garden.noSeeds', {}, state) });
  state.supplies[seedId] -= 1;
  if (state.supplies[seedId] <= 0) delete state.supplies[seedId];
  const replaced = state.planter.plant;
  state.planter.plant = def.plant;
  state.planter.stage = 0;
  ctx.events.push({ type: 'sown', plant: def.plant, seed: seedId, name: PLANT_BY_ID.get(def.plant).name, replaced, left: state.supplies[seedId] || 0 });
}

/** Action water: once per game day, a plant must be sown. +2 fun, grows the plant. */
export function water(ctx) {
  const { state, now } = ctx;
  if (!isUnlocked(state, 'planter')) return refuse(ctx, 'water', 'locked', { level: unlockLevel('planter') });
  const p = state.planter;
  if (!p.plant) return refuse(ctx, 'water', 'empty', { text: t('garden.empty', {}, state) });
  const key = dayKey(now);
  if (p.wateredOn === key) return refuse(ctx, 'water', 'watered', { text: t('garden.watered', {}, state) });
  const growth = weeklyEffect(state, now).growthPerWater ?? PL.growthPerWater;
  const prevStage = p.stage;
  p.stage = Math.min(PL.stages, p.stage + growth);
  p.wateredOn = key;
  const ev = { type: 'watered', plant: p.plant, stage: p.stage, prevStage, fun: 0 };
  ctx.events.push(ev);
  ev.fun = addNeed(state, 'fun', PL.waterFun);
  if (prevStage < PL.stages && p.stage >= PL.stages) bloom(ctx, p.plant);
  progressQuests(ctx, 'water');
  progressWeekly(ctx, 'water');
}

/** A plant reaches stage 3: herbarium page (first time: 30 seeds ; 4 pages: 100 seeds + title). */
function bloom(ctx, plant) {
  const { state } = ctx;
  const def = PLANT_BY_ID.get(plant);
  const first = !state.herbier.includes(plant);
  const ev = { type: 'bloom', plant, name: def.name, first, complete: false, text: t('garden.bloom', { plant: def.name }, state), rewards: [] };
  ctx.events.push(ev);
  if (!first) return;
  state.herbier.push(plant);
  ev.rewards = grant(ctx, PL.firstBloom, `bloom.${plant}`);
  if (PLANTS.every((x) => state.herbier.includes(x.id))) {
    ev.complete = true;
    ev.completeText = t('garden.herbierComplete', {}, state);
    ev.rewards.push(...grant(ctx, PL.complete, 'herbier'));
  }
}

/**
 * Selector: the planter panel and the herbarium tab.
 * @returns {{ unlocked: boolean, plant: string|null, name: string, stage: number, stageName: string,
 *   bloom: boolean, wateredToday: boolean, canWater: boolean, attracts: string[],
 *   seeds: Array<{ id, plant, name, qty }>, herbier: Array<{ id, name, fact, attracts, done }>, herbierCount: number }}
 */
export function getPlanter(state, now) {
  const p = state.planter;
  const def = p.plant ? PLANT_BY_ID.get(p.plant) : null;
  const watered = !!p.plant && p.wateredOn === dayKey(now);
  return {
    unlocked: isUnlocked(state, 'planter'),
    plant: p.plant,
    name: def ? def.name : '',
    stage: p.stage,
    stageName: def ? t('garden.stages', { variant: p.stage }, state) : '',
    bloom: !!def && p.stage >= PL.stages,
    wateredToday: watered,
    canWater: !!def && !watered && isUnlocked(state, 'planter'),
    attracts: def ? Object.keys(def.attracts) : [],
    attractsText: def ? t('garden.attracts', { species: Object.keys(def.attracts).map(itemName).join(', ') }, state) : '',
    seeds: SUPPLIES.filter((s) => s.use === 'planter').map((s) => ({ id: s.id, plant: s.plant, name: s.name, qty: state.supplies[s.id] || 0 })),
    herbier: PLANTS.map((x) => ({ id: x.id, name: x.name, fact: x.fact, attracts: Object.keys(x.attracts), done: state.herbier.includes(x.id) })),
    herbierCount: state.herbier.length,
    herbierCountText: t('garden.herbierCount', { n: state.herbier.length }, state),
  };
}
