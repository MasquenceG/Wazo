// Wazo — needs (GDD §4.1): three gauges 0-100, floor 20, never punitive. Pure.

import { TUNING } from '../data/tuning.js';
import { MINUTE, DAY, HOUR, isNight } from './time.js';

const N = TUNING.needs;

export function clampNeed(v) {
  return Math.min(N.max, Math.max(N.floor, v));
}

/** Add `delta` to a gauge, clamped to [floor, max]. Returns the applied delta. */
export function addNeed(state, key, delta) {
  const before = state.needs[key];
  state.needs[key] = clampNeed(before + delta);
  return state.needs[key] - before;
}

/**
 * Decay the needs from `from` to `to` (ms), by steps aligned on 10 min, each step
 * using the day or night rate of its start. Simulates at most 14 days. Same code
 * offline (on load) and in game (tick every 10 s). Does nothing if to <= from.
 * @returns {number} simulated duration (ms)
 */
export function applyElapsed(state, from, to) {
  if (!(to > from)) return 0;
  const step = N.offlineStepMin * MINUTE;
  let t = Math.max(from, to - N.offlineMaxDays * DAY);
  const start = t;
  const keys = N.keys;
  while (t < to) {
    const end = Math.min(to, (Math.floor(t / step) + 1) * step);
    const hours = (end - t) / HOUR;
    const factor = isNight(t) ? N.nightFactor : 1;
    let allFloor = true;
    for (const key of keys) {
      const v = state.needs[key];
      if (v > N.floor) {
        state.needs[key] = Math.max(N.floor, v - N.decayPerHour[key] * factor * hours);
        if (state.needs[key] > N.floor) allFloor = false;
      }
    }
    t = end;
    if (allFloor) break;
  }
  return to - start;
}

/**
 * Need bubble to show above the bird: the lowest gauge under `bubbleBelow`, or null.
 * @returns {{ need: 'satiety'|'clean'|'fun', value: number, everySec: number, durationSec: number } | null}
 */
export function getNeedBubble(state, moodId) {
  let best = null;
  for (const key of N.keys) {
    const v = state.needs[key];
    if (v < N.bubbleBelow && (!best || v < best.value)) best = { need: key, value: v };
  }
  if (!best) return null;
  return {
    ...best,
    everySec: moodId === 'grumpy' || moodId === 'sulky' ? N.bubbleEverySecGrumpy : N.bubbleEverySec,
    durationSec: N.bubbleDurationSec,
  };
}
