// Wazo — the nature calendar of the game day (GDD §4.9, ARCHITECTURE.md § Saisons). Pure:
// depends only on the game day (dayKey(now), rollover at 4 h); same 'MM-DD' → same state,
// whatever the year (29/02 is interpolated). Visual only: no game rule reads it. Nothing saved.

import { SEASON_KEYS, SEASON_STAGES, SEASON_RAMPS, SEASON_MATERIALS, SEASON_NAMED_DATES } from '../data/seasons.js';
import { dayKey, parseDayKey, daysInMonth, formatDayKey, seasonOf, getSeason } from './time.js';

export { seasonOf, getSeason };

export const YEAR_DAYS = 365;
/** Day of the year (0-based) of the 1st of each month, non-leap reference year. */
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const pad2 = (n) => String(n).padStart(2, '0');

/** Day of the reference year (0-364) of a month / day; 29/02 → 58.5. */
export function doyOf(month, day) {
  if (month === 2 && day === 29) return 58.5;
  return MONTH_START[month - 1] + day - 1;
}

/** 'MM-DD' → day of the reference year. */
export function mmddToDoy(mmdd) {
  const [m, d] = String(mmdd).split('-').map(Number);
  return doyOf(m, d);
}

/** Day of the year (integer 0-364) → 'MM-DD' of the reference (non-leap) year. */
export function doyToMmdd(doy) {
  const n = ((Math.floor(doy) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
  let m = 11;
  while (MONTH_START[m] > n) m--;
  return `${pad2(m + 1)}-${pad2(n - MONTH_START[m] + 1)}`;
}

/** Milestones [[MM-DD, v], ...] → sorted [[doy, v], ...] (cached per array). */
const parsed = new WeakMap();
function milestones(list) {
  let out = parsed.get(list);
  if (!out) {
    out = list.map(([d, v]) => [mmddToDoy(d), v]).sort((a, b) => a[0] - b[0]);
    parsed.set(list, out);
  }
  return out;
}

/** The two milestones around `doy` (looping) and the position t between them (0-1). */
function around(list, doy) {
  const ms = milestones(list);
  let i = -1;
  for (let k = 0; k < ms.length; k++) if (ms[k][0] <= doy) i = k;
  let a;
  let b;
  if (i === -1) {
    a = [ms[ms.length - 1][0] - YEAR_DAYS, ms[ms.length - 1][1]];
    b = ms[0];
  } else if (i === ms.length - 1) {
    a = ms[i];
    b = [ms[0][0] + YEAR_DAYS, ms[0][1]];
  } else {
    a = ms[i];
    b = ms[i + 1];
  }
  const span = b[0] - a[0];
  return { a: a[1], b: b[1], t: span > 0 ? (doy - a[0]) / span : 0 };
}

/** Value of a parameter on a day of the year (linear between milestones, looping). */
export function paramAt(list, doy) {
  const { a, b, t } = around(list, doy);
  return a + (b - a) * t;
}

/** Stage of a material on a day: { from, to, t } (plateau: from = to, t = 1). */
export function stageAt(list, doy) {
  const { a, b, t } = around(list, doy);
  if (a === b) return { from: a, to: a, t: 1 };
  return { from: a, to: b, t };
}

/** Share of a named stage in a stage fade (0-1): e.g. how « golden » the grass is today. */
export function stageWeight(stage, name) {
  if (!stage) return 0;
  if (stage.from === stage.to) return stage.from === name ? 1 : 0;
  return (stage.from === name ? 1 - stage.t : 0) + (stage.to === name ? stage.t : 0);
}

/**
 * Parses a debug date: 'YYYY-MM-DD' | 'MM-DD' | 'winter'|'spring'|'summer'|'autumn'.
 * @returns {{ year: number|null, month: number, day: number } | null} null if invalid
 */
export function parseSeasonDate(date) {
  if (date == null || date === '') return null;
  const s = String(date).trim().toLowerCase();
  const named = SEASON_NAMED_DATES[s];
  const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(named || s);
  if (!m) return null;
  const year = m[1] ? Number(m[1]) : null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  if (day > (year ? daysInMonth(year, month) : daysInMonth(2028, month))) return null; // 29/02 allowed without a year
  return { year, month, day };
}

const deepFreeze = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return Object.freeze(o);
};

const memo = new Map();
const MEMO_MAX = 48;

/** SeasonState of an explicit date (year used only for `date`). Memoised, frozen. */
export function seasonStateOf(year, month, day, forced = false) {
  const memoKey = `${year}-${month}-${day}|${forced ? 1 : 0}`;
  const hit = memo.get(memoKey);
  if (hit) return hit;
  const doy = doyOf(month, day);
  const p = {};
  for (const [k, list] of Object.entries(SEASON_KEYS)) p[k] = Math.round(paramAt(list, doy) * 10000) / 10000;
  const stages = {};
  for (const [k, list] of Object.entries(SEASON_STAGES)) stages[k] = stageAt(list, doy);
  const ramps = {};
  for (const [mat, track] of Object.entries(SEASON_MATERIALS)) {
    const st = stages[track];
    ramps[mat] = { from: SEASON_RAMPS[mat][st.from], to: SEASON_RAMPS[mat][st.to], t: st.t };
  }
  const state = deepFreeze({
    key: `${pad2(month)}-${pad2(day)}`,
    date: formatDayKey(year, month, day),
    season: seasonOf(month),
    doy,
    p,
    stages,
    ramps,
    forced: !!forced,
  });
  memo.set(memoKey, state);
  if (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value);
  return state;
}

/**
 * State of the nature on the game day of `now` (ARCHITECTURE.md § Saisons).
 * @param {number} now ms epoch
 * @param {{ date?: string|null }} [opts] debug date ('YYYY-MM-DD', 'MM-DD' or a season name):
 *   replaces the date of the day for the computation; invalid → ignored (real date)
 * @returns {Readonly<{ key: string, date: string, season: string, doy: number,
 *   p: Record<string, number>, stages: Record<string, {from: string, to: string, t: number}>,
 *   ramps: Record<string, {from: string[], to: string[], t: number}>, forced: boolean }>}
 */
export function seasonState(now, { date = null } = {}) {
  const today = parseDayKey(dayKey(now));
  const forced = parseSeasonDate(date);
  if (forced) return seasonStateOf(forced.year || today.year, forced.month, forced.day, true);
  return seasonStateOf(today.year, today.month, today.day, false);
}

/** 'DD/MM' label of a SeasonState (debug badge, gallery). */
export function seasonLabel(nature) {
  if (!nature) return '';
  const [m, d] = nature.key.split('-');
  return `${d}/${m}`;
}
