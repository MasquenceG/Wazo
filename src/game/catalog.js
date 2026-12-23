// Wazo — lookups over the content tables of src/data/ (pure, read-only).

import { COLORS, ROBES, ZONES } from '../data/colors.js';
import { FOODS, TREATS, ACCESSORIES, TREASURES, SUPPLIES, PLANTS, SPECIALS } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { VISITORS } from '../data/visitors.js';
import { MINIGAMES, TRICKS } from '../data/quests.js';
import { WEEKLY } from '../data/weekly.js';

const byId = (list) => new Map(list.map((x) => [x.id, x]));

export const COLOR_BY_ID = byId(COLORS);
export const ROBE_BY_ID = byId(ROBES);
export const FOOD_BY_ID = byId(FOODS);
export const ACC_BY_ID = byId(ACCESSORIES);
export const TREASURE_BY_ID = byId(TREASURES);
export const DECOR_BY_ID = byId(DECORS);
export const PERCH_BY_ID = byId(PERCHES);
export const VISITOR_BY_ID = byId(VISITORS);
export const MINIGAME_BY_ID = byId(MINIGAMES);
export const TRICK_BY_ID = byId(TRICKS);
export const SUPPLY_BY_ID = byId(SUPPLIES);
export const PLANT_BY_ID = byId(PLANTS);
export const SPECIAL_BY_ID = byId(SPECIALS);
export const WEEKLY_BY_ID = byId(WEEKLY);

export { ZONES, TREATS };

/** Owned-collection key of state.owned per item kind. */
export const OWNED_KEY = { color: 'colors', acc: 'acc', decor: 'decors', perch: 'perches', special: 'specials' };

/**
 * Find any catalog item by id.
 * @returns {{ kind: 'food'|'supply'|'special'|'color'|'acc'|'decor'|'perch'|'treasure', def: object } | null}
 */
export function findItem(id) {
  if (FOOD_BY_ID.has(id)) return { kind: 'food', def: FOOD_BY_ID.get(id) };
  if (SUPPLY_BY_ID.has(id)) return { kind: 'supply', def: SUPPLY_BY_ID.get(id) };
  if (SPECIAL_BY_ID.has(id)) return { kind: 'special', def: SPECIAL_BY_ID.get(id) };
  if (ACC_BY_ID.has(id)) return { kind: 'acc', def: ACC_BY_ID.get(id) };
  if (DECOR_BY_ID.has(id)) return { kind: 'decor', def: DECOR_BY_ID.get(id) };
  if (PERCH_BY_ID.has(id)) return { kind: 'perch', def: PERCH_BY_ID.get(id) };
  if (TREASURE_BY_ID.has(id)) return { kind: 'treasure', def: TREASURE_BY_ID.get(id) };
  if (COLOR_BY_ID.has(id)) return { kind: 'color', def: COLOR_BY_ID.get(id) };
  return null;
}

/** Display name of any item / color / visitor / minigame / trick / plant id ('' if unknown). */
export function itemName(id) {
  const found = findItem(id);
  if (found) return found.def.name;
  if (VISITOR_BY_ID.has(id)) return VISITOR_BY_ID.get(id).name;
  if (MINIGAME_BY_ID.has(id)) return MINIGAME_BY_ID.get(id).name;
  if (TRICK_BY_ID.has(id)) return TRICK_BY_ID.get(id).label;
  if (PLANT_BY_ID.has(id)) return PLANT_BY_ID.get(id).name;
  return '';
}

/**
 * Palette (swatch id per zone) -> ramps for core/assets getRecolored().
 * @param {{body: string, wing: string, belly: string, accent: string}} palette
 * @returns {{body: string[], wing: string[], belly: string[], accent: string[]}}
 */
export function paletteToRamps(palette) {
  const out = {};
  for (const zone of ZONES) {
    const color = COLOR_BY_ID.get(palette?.[zone]) || COLORS[0];
    out[zone] = color.ramp.slice();
  }
  return out;
}

/**
 * Permanent shop articles (event-only ones excluded), with their kind and level.
 * Used by the level-up popup ("Nouveautés en boutique") and the simulations.
 * @returns {Array<{ kind: string, id: string, price: number, level: number }>}
 */
export function permanentShopItems() {
  const out = [];
  const add = (kind, d) => out.push({ kind, id: d.id, price: d.price, level: d.level || 0, requires: d.requires || null });
  COLORS.filter((c) => c.source === 'shop' && !c.event).forEach((c) => add('color', c));
  ACCESSORIES.filter((a) => a.source === 'shop' && a.price > 0).forEach((a) => add('acc', a));
  DECORS.filter((d) => d.price > 0).forEach((d) => add('decor', d));
  PERCHES.filter((p) => p.source === 'shop' && p.price > 0).forEach((p) => add('perch', p));
  SPECIALS.filter((s) => s.price > 0).forEach((s) => add('special', s));
  SUPPLIES.filter((s) => s.price > 0).forEach((s) => add('supply', s));
  return out;
}

/** Is at least one shop article unlocked exactly at this level? (level-up popup line) */
export function shopNewAt(level) {
  return level > 2 && permanentShopItems().some((x) => x.level === level);
}

export const START_COLORS = COLORS.filter((c) => c.source === 'start').map((c) => c.id);
export const DAY_VISITORS = VISITORS.filter((v) => !v.night).map((v) => v.id);
/** The 27 day species of v1.1: the milestone 'daySpecies' never asks for the later ones. */
export const DAY_VISITORS_V11 = VISITORS.filter((v) => !v.night && !v.since).map((v) => v.id);
