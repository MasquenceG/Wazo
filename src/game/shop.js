// Wazo — shop (GDD §4.5): treats, swatches, accessories, decors & perches. Pure.
// The UI handles the two-tap confirmation ("Acheter — 120" then "Confirmer").

import { COLORS } from '../data/colors.js';
import { FOODS, ACCESSORIES } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { findItem } from './catalog.js';
import { getLevel, unlockLevel } from './friendship.js';
import { owns } from './rewards.js';
import { getActiveEvents } from './calendar.js';

const SHOP_KEY = 'shop';
const MAX_QTY = 99;

function shopLevel() {
  return unlockLevel(SHOP_KEY) || 2;
}

/** Ids sold only during an event, available right now. */
function eventStock(state, now) {
  const colors = new Set();
  const foods = new Set();
  for (const ev of getActiveEvents(state, now)) {
    if (!ev.shop) continue;
    ev.shop.colors.forEach((c) => colors.add(c));
    ev.shop.foods.forEach((f) => foods.add(f));
  }
  return { colors, foods };
}

function isForSale(kind, def) {
  if (kind === 'food' || kind === 'decor') return def.price > 0;
  if (kind === 'color') return def.source === 'shop';
  return def.source === 'shop' && def.price > 0;
}

function entry(state, kind, def, stock) {
  const level = Math.max(shopLevel(), def.level || 0);
  const owned = kind === 'food' ? false : owns(state, kind, def.id);
  const available = !def.event || (kind === 'color' ? stock.colors.has(def.id) : stock.foods.has(def.id));
  const playerLevel = getLevel(state);
  return {
    kind,
    id: def.id,
    name: def.name,
    price: def.price,
    level,
    locked: playerLevel < level,
    owned,
    qty: kind === 'food' ? state.foods[def.id] || 0 : owned ? 1 : 0,
    event: def.event || null,
    available,
    affordable: state.seeds >= def.price,
    canBuy: playerLevel >= level && available && !owned && state.seeds >= def.price,
    ramp: kind === 'color' ? def.ramp.slice() : undefined,
  };
}

/**
 * Selector: shop tabs. Event-only entries are listed only while their event is on.
 * @returns {{ seeds: number, open: boolean, level: number, tabs: Array<{ id: string, items: object[] }> }}
 */
export function getShop(state, now) {
  const stock = eventStock(state, now);
  const list = (kind, defs) =>
    defs
      .filter((d) => isForSale(kind, d))
      .map((d) => entry(state, kind, d, stock))
      .filter((e) => e.available || !e.event);
  return {
    seeds: state.seeds,
    open: getLevel(state) >= shopLevel(),
    level: shopLevel(),
    tabs: [
      { id: 'treats', items: list('food', FOODS) },
      { id: 'colors', items: list('color', COLORS) },
      { id: 'accessories', items: list('acc', ACCESSORIES) },
      { id: 'decors', items: [...list('decor', DECORS), ...list('perch', PERCHES)] },
    ],
  };
}

/** Action buy {id, qty?}: qty only for foods (1-99). */
export function buy(ctx, id, qtyRaw = 1) {
  const { state, now } = ctx;
  const refuse = (reason, extra = {}) => ctx.events.push({ type: 'refused', action: 'buy', reason, id, ...extra });
  const found = findItem(id);
  if (!found || !isForSale(found.kind, found.def)) return refuse('notForSale');
  const { kind, def } = found;
  const e = entry(state, kind, def, eventStock(state, now));
  if (e.locked) return refuse('locked', { level: e.level });
  if (!e.available) return refuse('unavailable');
  if (e.owned) return refuse('owned');
  const qty = kind === 'food' ? Math.max(1, Math.min(MAX_QTY, Math.floor(Number(qtyRaw) || 1))) : 1;
  const cost = def.price * qty;
  if (state.seeds < cost) return refuse('seeds', { missing: cost - state.seeds, price: cost });
  state.seeds -= cost;
  if (kind === 'food') state.foods[id] = (state.foods[id] || 0) + qty;
  else if (kind === 'color') state.owned.colors.push(id);
  else if (kind === 'acc') state.owned.acc.push(id);
  else if (kind === 'decor') state.owned.decors.push(id);
  else if (kind === 'perch') state.owned.perches.push(id);
  ctx.events.push({ type: 'bought', kind, id, name: def.name, qty, price: cost, seeds: state.seeds });
  ctx.events.push({ type: 'item', kind, id, qty, source: 'shop', duplicate: false });
}
