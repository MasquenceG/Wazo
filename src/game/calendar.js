// Wazo — dated events (GDD §4.9): active occurrences, popups, yearly gifts, wishes. Pure.
// Occurrence = one edition of an event: 'YYYY' (start year, so the winter event of
// 15/12/2026 -> 02/01/2027 is '2026' all along), 'YYYY-MM' for the monthly one.

import { TUNING } from '../data/tuning.js';
import { CALENDAR_EVENTS } from '../data/events.js';
import { SECRETS } from '../data/secrets.js';
import { dayKey, parseDayKey, daysInMonth, inDateRange, inHourWindow, monthDay } from './time.js';
import { grant, addSeeds } from './rewards.js';
import { t, format } from './text.js';

function hatchParts(state) {
  return state.hatchedAt != null ? parseDayKey(dayKey(state.hatchedAt)) : null;
}

/**
 * Raw active occurrences at `now`.
 * @returns {Array<{ id: string, eventId: string, def: object, occurrence: string, vars: object, gift: object[], secret?: object }>}
 */
export function activeOccurrences(state, now) {
  const key = dayKey(now);
  const { year, month, day } = parseDayKey(key);
  const hatch = hatchParts(state);
  const out = [];
  for (const def of CALENDAR_EVENTS) {
    if (def.kind === 'range') {
      if (!inDateRange(month, day, def.start, def.end)) continue;
      if (def.hours && !inHourWindow(now, def.hours.from, def.hours.to)) continue;
      const wraps = monthDay(def.start.month, def.start.day) > monthDay(def.end.month, def.end.day);
      const occYear = wraps && monthDay(month, day) <= monthDay(def.end.month, def.end.day) ? year - 1 : year;
      out.push({ id: def.id, eventId: def.id, def, occurrence: String(occYear), vars: {}, gift: def.gift || [] });
    } else if (def.kind === 'birthday') {
      if (!hatch || year <= hatch.year || month !== hatch.month) continue;
      if (day !== Math.min(hatch.day, daysInMonth(year, month))) continue;
      out.push({ id: def.id, eventId: def.id, def, occurrence: String(year), vars: { n: year - hatch.year }, gift: def.gift || [] });
    } else if (def.kind === 'monthly') {
      if (!hatch) continue;
      const months = (year - hatch.year) * 12 + (month - hatch.month);
      if (months < 1 || months % 12 === 0) continue; // the birthday replaces it
      if (day !== Math.min(hatch.day, daysInMonth(year, month))) continue;
      out.push({ id: def.id, eventId: def.id, def, occurrence: key.slice(0, 7), vars: { n: months }, gift: def.gift || [] });
    } else if (def.kind === 'secret') {
      for (const s of SECRETS) {
        if (s.month !== month || s.day !== day) continue;
        const id = `secret:${s.month}-${s.day}`;
        const gift = [{ kind: 'letter', id: 'secret', key: id }];
        if (s.giftAccessory) gift.push({ kind: 'acc', id: s.giftAccessory });
        if (Array.isArray(s.gifts)) gift.push(...s.gifts);
        out.push({ id, eventId: def.id, def, occurrence: String(year), vars: {}, gift, secret: s });
      }
    }
  }
  // The secret letter is the "last gift" of the day: always after the other events.
  return out.filter((o) => !o.secret).concat(out.filter((o) => o.secret));
}

/** Greeting of the active secret date (replaces "Bonjour !"), or null. */
export function getHello(state, now) {
  if (state.phase !== 'play') return null;
  const occ = activeOccurrences(state, now).find((o) => o.secret && o.secret.hello);
  return occ ? format(occ.secret.hello, {}, state) : null;
}

function describe(occ, state) {
  const claimed = state.events[occ.id] === occ.occurrence;
  const title = occ.secret
    ? format(occ.secret.title || t('events.secret.title'), occ.vars, state)
    : t(`events.${occ.eventId}.title`, occ.vars, state);
  const text = occ.secret ? format(occ.secret.message || '', occ.vars, state) : t(`events.${occ.eventId}.text`, occ.vars, state);
  return {
    id: occ.id,
    eventId: occ.eventId,
    name: occ.def.name,
    title,
    text,
    occurrence: occ.occurrence,
    vars: { ...occ.vars },
    fx: ((occ.secret && occ.secret.fx) || occ.def.fx || []).slice(),
    signature: occ.secret && occ.secret.signed ? t('letters.signature', {}, state) : '',
    shop: occ.def.shop ? { colors: [...(occ.def.shop.colors || [])], foods: [...(occ.def.shop.foods || [])] } : null,
    guarantee: occ.def.guarantee || null,
    gift: occ.gift.slice(),
    hasGift: occ.gift.length > 0,
    claimed,
    claimable: occ.gift.length > 0 && !claimed,
  };
}

/** Selector: active events with texts, fx and gift status. */
export function getActiveEvents(state, now) {
  if (state.phase !== 'play') return [];
  return activeOccurrences(state, now).map((occ) => describe(occ, state));
}

export function isEventActive(state, now, eventId) {
  return getActiveEvents(state, now).some((e) => e.eventId === eventId);
}

/** Emit 'eventStart' once per occurrence (popup at the first opening during the event). */
export function checkEventStarts(ctx) {
  const { state, now } = ctx;
  for (const ev of getActiveEvents(state, now)) {
    if (state.eventsSeen[ev.id] === ev.occurrence) continue;
    state.eventsSeen[ev.id] = ev.occurrence;
    ctx.events.push({ type: 'eventStart', ...ev });
  }
}

/** Action claimEvent {id}: the gift of an active event, once per occurrence. */
export function claimEvent(ctx, id) {
  const { state, now } = ctx;
  const occ = activeOccurrences(state, now).find((o) => o.id === id);
  if (!occ || state.phase !== 'play') {
    ctx.events.push({ type: 'refused', action: 'claimEvent', reason: 'notActive', id });
    return;
  }
  if (!occ.gift.length) {
    ctx.events.push({ type: 'refused', action: 'claimEvent', reason: 'noGift', id });
    return;
  }
  if (state.events[id] === occ.occurrence) {
    ctx.events.push({ type: 'refused', action: 'claimEvent', reason: 'claimed', id });
    return;
  }
  state.events[id] = occ.occurrence;
  const ev = { type: 'eventClaimed', id, eventId: occ.eventId, occurrence: occ.occurrence, rewards: [] };
  ctx.events.push(ev);
  ev.rewards = grant(ctx, occ.gift, `event.${occ.eventId}`);
}

/** Action wish: a shooting star touched during the Perseids (+5 seeds, max 10 per night). */
export function wish(ctx) {
  const { state, now } = ctx;
  const P = TUNING.perseids;
  if (!isEventActive(state, now, 'perseids')) {
    ctx.events.push({ type: 'refused', action: 'wish', reason: 'notActive' });
    return;
  }
  const caps = state.daily.caps;
  if ((caps.wishes || 0) >= P.maxWishesPerNight) {
    ctx.events.push({ type: 'refused', action: 'wish', reason: 'cap', text: t('events.perseids.wishCap', {}, state) });
    return;
  }
  caps.wishes = (caps.wishes || 0) + 1;
  ctx.events.push({ type: 'wish', seeds: P.wishSeeds, wishes: caps.wishes, left: P.maxWishesPerNight - caps.wishes });
  addSeeds(ctx, P.wishSeeds, 'wish');
}
