// Wazo — lookups over the content tables of src/data/ (pure, read-only).

import { COLORS, ROBES, ZONES } from '../data/colors.js';
import { FOODS, TREATS, ACCESSORIES, TREASURES } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { VISITORS } from '../data/visitors.js';
import { MINIGAMES, TRICKS } from '../data/quests.js';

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

export { ZONES, TREATS };

/** Owned-collection key of state.owned per item kind. */
export const OWNED_KEY = { color: 'colors', acc: 'acc', decor: 'decors', perch: 'perches' };

/**
 * Find any catalog item by id.
 * @returns {{ kind: 'food'|'color'|'acc'|'decor'|'perch'|'treasure', def: object } | null}
 */
export function findItem(id) {
  if (FOOD_BY_ID.has(id)) return { kind: 'food', def: FOOD_BY_ID.get(id) };
  if (ACC_BY_ID.has(id)) return { kind: 'acc', def: ACC_BY_ID.get(id) };
  if (DECOR_BY_ID.has(id)) return { kind: 'decor', def: DECOR_BY_ID.get(id) };
  if (PERCH_BY_ID.has(id)) return { kind: 'perch', def: PERCH_BY_ID.get(id) };
  if (TREASURE_BY_ID.has(id)) return { kind: 'treasure', def: TREASURE_BY_ID.get(id) };
  if (COLOR_BY_ID.has(id)) return { kind: 'color', def: COLOR_BY_ID.get(id) };
  return null;
}

/** Display name of any item / color / visitor / minigame / trick id ('' if unknown). */
export function itemName(id) {
  const found = findItem(id);
  if (found) return found.def.name;
  if (VISITOR_BY_ID.has(id)) return VISITOR_BY_ID.get(id).name;
  if (MINIGAME_BY_ID.has(id)) return MINIGAME_BY_ID.get(id).name;
  if (TRICK_BY_ID.has(id)) return TRICK_BY_ID.get(id).label;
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

export const START_COLORS = COLORS.filter((c) => c.source === 'start').map((c) => c.id);
export const DAY_VISITORS = VISITORS.filter((v) => !v.night).map((v) => v.id);
