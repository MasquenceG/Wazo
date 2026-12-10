// Wazo — the scenes' clock. `now()` = wall clock + an offset (QA cheat `advance`).
// Pure: the base clock is injected (Date.now in the browser, a stub in tests).

import { TUNING } from '../data/tuning.js';

/**
 * @param {() => number} [base] wall clock in ms epoch
 * @param {number} [offsetMs] initial offset (cheats only)
 * @returns {{ now(): number, advance(ms: number): number, offset: number }}
 */
export function createClock(base = () => Date.now(), offsetMs = 0) {
  let offset = Number(offsetMs) || 0;
  return {
    now: () => base() + offset,
    advance(ms) {
      offset += Number(ms) || 0;
      return offset;
    },
    get offset() {
      return offset;
    },
    set offset(v) {
      offset = Number(v) || 0;
    },
  };
}

/**
 * Milliseconds from `now` to one minute after the next game-day rollover (4 h local).
 * @param {number} now
 * @param {number} [rolloverHour]
 */
export function msToNextDay(now, rolloverHour = TUNING.time.dayRolloverHour) {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), rolloverHour, 1, 0, 0);
  if (next.getTime() <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now;
}
