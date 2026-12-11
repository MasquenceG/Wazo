// Wazo — shop (GDD §4.5): provisions (foods + supplies), swatches, accessories, decors &
// objects (decors, perches, specials). Pure.
// The UI handles the two-tap confirmation ("Acheter — 120" then "Confirmer").

import { COLORS } from '../data/colors.js';
import { FOODS, ACCESSORIES, SUPPLIES, SPECIALS } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { CALENDAR_EVENTS } from '../data/events.js';
import { findItem, TREATS } from './catalog.js';
import { getLevel, unlockLevel } from './friendship.js';
import { owns } from './rewards.js';
import { getActiveEvents } from './calendar.js';
import { weeklyEffect } from './weekly.js';
import { t } from './text.js';

const SHOP_KEY = 'shop';
const MAX_QTY = 99;
const QTY_KINDS = new Set(['food', 'supply']);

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
  if (kind === 'food' || kind === 'decor' || kind === 'supply' || kind === 'special') return def.price > 0;
  if (kind === 'color') return def.source === 'shop';
  return def.source === 'shop' && def.price > 0;
}

/** Price after the weekly challenge 'treats' (the 4 treats at -50 %, rounded up). */
export function shopPrice(state, kind, def, now) {
  if (kind !== 'food' || !TREATS.includes(def.id)) return def.price;
  const mult = weeklyEffect(state, now).treatPriceMult;
  return mult ? Math.ceil(def.price * mult) : def.price;
}

const eventName = (id) => CALENDAR_EVENTS.find((e) => e.id === id)?.name || id;

function entry(state, kind, def, stock, now) {
  const level = Math.max(shopLevel(), def.level || 0);
  const owned = QTY_KINDS.has(kind) ? false : owns(state, kind, def.id);
  const available = !def.event || (kind === 'color' ? stock.colors.has(def.id) : stock.foods.has(def.id));
  const playerLevel = getLevel(state);
  const price = shopPrice(state, kind, def, now);
  const requiresOk = !def.requires || owns(state, 'special', def.requires);
  const qty = kind === 'food' ? state.foods[def.id] || 0 : kind === 'supply' ? (state.supplies || {})[def.id] || 0 : owned ? 1 : 0;
  return {
    kind,
    id: def.id,
    name: def.name,
    price,
    basePrice: def.price,
    discount: price < def.price,
    level,
    locked: playerLevel < level,
    owned,
    qty,
    event: def.event || null,
    eventName: def.event ? eventName(def.event) : null,
    eventOnlyText: def.event ? t('shop.eventOnly', { event: eventName(def.event) }, state) : null,
    available,
    requires: def.requires || null,
    requiresOk,
    icon: def.icon || null,
    affordable: state.seeds >= price,
    canBuy: playerLevel >= level && available && !owned && requiresOk && state.seeds >= price,
    ramp: kind === 'color' ? def.ramp.slice() : undefined,
  };
}

/**
 * Selector: shop tabs. Event-only entries are listed only while their event is on.
 * Specials are hidden once owned and until the previous step (`requires`) is owned.
 * @returns {{ seeds: number, open: boolean, level: number, tabs: Array<{ id: string, label: string, items: object[] }> }}
 */
export function getShop(state, now) {
  const stock = eventStock(state, now);
  const list = (kind, defs) =>
    defs
      .filter((d) => isForSale(kind, d))
      .map((d) => entry(state, kind, d, stock, now))
      .filter((e) => (e.available || !e.event) && (e.kind !== 'special' || (!e.owned && e.requiresOk)));
  const tabs = [
    { id: 'treats', items: [...list('food', FOODS), ...list('supply', SUPPLIES)] },
    { id: 'colors', items: list('color', COLORS) },
    { id: 'accessories', items: list('acc', ACCESSORIES) },
    { id: 'decors', items: [...list('decor', DECORS), ...list('perch', PERCHES), ...list('special', SPECIALS)] },
  ];
  return {
    seeds: state.seeds,
    open: getLevel(state) >= shopLevel(),
    level: shopLevel(),
    tabs: tabs.map((tab) => ({ ...tab, label: t(`shop.tabs.${tab.id}`, {}, state) })),
  };
}

/** Action buy {id, qty?}: qty only for foods and supplies (1-99). */
export function buy(ctx, id, qtyRaw = 1) {
  const { state, now } = ctx;
  const refuse = (reason, extra = {}) => ctx.events.push({ type: 'refused', action: 'buy', reason, id, ...extra });
  const found = findItem(id);
  if (!found || !isForSale(found.kind, found.def)) return refuse('notForSale');
  const { kind, def } = found;
  const e = entry(state, kind, def, eventStock(state, now), now);
  if (e.locked) return refuse('locked', { level: e.level });
  if (!e.available) return refuse('unavailable');
  if (e.owned) return refuse('owned');
  if (!e.requiresOk) return refuse('requires', { requires: def.requires, text: t('shop.requiresPrevious', {}, state) });
  const qty = QTY_KINDS.has(kind) ? Math.max(1, Math.min(MAX_QTY, Math.floor(Number(qtyRaw) || 1))) : 1;
  const cost = e.price * qty;
  if (state.seeds < cost) return refuse('seeds', { missing: cost - state.seeds, price: cost });
  state.seeds -= cost;
  if (kind === 'food') state.foods[id] = (state.foods[id] || 0) + qty;
  else if (kind === 'supply') state.supplies[id] = (state.supplies[id] || 0) + qty;
  else if (kind === 'color') state.owned.colors.push(id);
  else if (kind === 'acc') state.owned.acc.push(id);
  else if (kind === 'decor') state.owned.decors.push(id);
  else if (kind === 'perch') state.owned.perches.push(id);
  else if (kind === 'special') state.owned.specials.push(id);
  ctx.events.push({ type: 'bought', kind, id, name: def.name, qty, price: cost, seeds: state.seeds, discount: e.discount });
  ctx.events.push({ type: 'item', kind, id, qty, source: 'shop', duplicate: false });
  if (def.step) {
    ctx.events.push({ type: 'birdhouse', step: def.step, done: def.step === 3, text: t(`birdhouse.step${def.step}`, {}, state) });
  }
}
