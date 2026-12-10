// Wazo — time of reference (GDD §4.0). Pure: `now` (ms epoch) is always a parameter.
// Local time = the runtime's timezone (the player's phone in the browser).

import { TUNING } from '../data/tuning.js';

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const pad2 = (n) => String(n).padStart(2, '0');

/** Local wall-clock parts of `now`. month 1-12, weekday 0 = Sunday. */
export function localParts(now) {
  const d = new Date(now);
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
    weekday: d.getDay(),
  };
}

export function formatDayKey(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Game day 'YYYY-MM-DD': local date, rolling over at `rolloverHour` (4 h).
 * Computed on the wall clock (not now - 4 h in ms), so DST days behave.
 */
export function dayKey(now, rolloverHour = TUNING.time.dayRolloverHour) {
  const d = new Date(now);
  let y = d.getFullYear();
  let m = d.getMonth();
  let day = d.getDate();
  if (d.getHours() < rolloverHour) {
    const prev = new Date(y, m, day - 1, 12);
    y = prev.getFullYear();
    m = prev.getMonth();
    day = prev.getDate();
  }
  return formatDayKey(y, m + 1, day);
}

/** { year, month, day } of a 'YYYY-MM-DD' key. */
export function parseDayKey(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  return { year, month, day };
}

/** Whole days from key a to key b (b - a). */
export function daysBetween(a, b) {
  const pa = parseDayKey(a);
  const pb = parseDayKey(b);
  return Math.round((Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day)) / DAY);
}

/** Key shifted by n days. */
export function addDays(key, n) {
  const p = parseDayKey(key);
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + n));
  return formatDayKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Period of the local hour: 'dawn' (7-9) | 'day' (9-19) | 'dusk' (19-22) | 'night' (22-7). */
export function getPeriod(now) {
  const h = new Date(now).getHours();
  const p = TUNING.time.periods;
  if (h >= p.night || h < p.dawn) return 'night';
  if (h < p.day) return 'dawn';
  if (h < p.dusk) return 'day';
  return 'dusk';
}

export function isNight(now) {
  return getPeriod(now) === 'night';
}

/** month * 100 + day, for date comparisons. */
export function monthDay(month, day) {
  return month * 100 + day;
}

/** Is (month, day) within [start, end] (inclusive; end before start = spans New Year)? */
export function inDateRange(month, day, start, end) {
  const md = monthDay(month, day);
  const s = monthDay(start.month, start.day);
  const e = monthDay(end.month, end.day);
  return s <= e ? md >= s && md <= e : md >= s || md <= e;
}

/** Season of the game day: 'spring' | 'summer' | 'autumn' | 'winter' (fixed dates, GDD §4.9). */
export function getSeason(now) {
  const { month, day } = parseDayKey(dayKey(now));
  return seasonOf(month, day);
}

export function seasonOf(month, day) {
  const s = TUNING.time.seasons;
  const md = monthDay(month, day);
  if (md >= monthDay(s.spring.month, s.spring.day) && md < monthDay(s.summer.month, s.summer.day)) return 'spring';
  if (md >= monthDay(s.summer.month, s.summer.day) && md < monthDay(s.autumn.month, s.autumn.day)) return 'summer';
  if (md >= monthDay(s.autumn.month, s.autumn.day) && md < monthDay(s.winter.month, s.winter.day)) return 'autumn';
  return 'winter';
}

/** Month (1-12) of the game day. */
export function gameMonth(now) {
  return parseDayKey(dayKey(now)).month;
}

/** Local hour (0-23). */
export function localHour(now) {
  return new Date(now).getHours();
}

/** Is the local hour within [from, to) (to < from = past midnight)? */
export function inHourWindow(now, from, to) {
  const h = localHour(now);
  return from <= to ? h >= from && h < to : h >= from || h < to;
}
