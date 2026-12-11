// Wazo — mood = average of the three gauges (GDD §4.1). Pure.

import { TUNING } from '../data/tuning.js';
import { weeklyEffect } from './weekly.js';

/** Mood ids from best to worst (same order as the frames of ui.mood). */
export const MOODS = ['radiant', 'content', 'grumpy', 'sulky'];

/**
 * @param {number} avg
 * @param {number} [radiantAt] Radiant threshold (75 ; 65 during the weekly challenge 'cuddles')
 */
export function moodOf(avg, radiantAt = TUNING.mood.thresholds.radiant) {
  const th = TUNING.mood.thresholds;
  if (avg >= radiantAt) return 'radiant';
  if (avg >= th.content) return 'content';
  if (avg >= th.grumpy) return 'grumpy';
  return 'sulky';
}

/**
 * @param {object} state
 * @param {number} [now] to check that the weekly effect is still current (default: current theme)
 * @returns {{ id: 'radiant'|'content'|'grumpy'|'sulky', avg: number, frame: number,
 *   friendshipMult: number, trickChancePerMin: number }}
 */
export function getMood(state, now) {
  const { satiety, clean, fun } = state.needs;
  const avg = (satiety + clean + fun) / 3;
  const id = moodOf(avg, weeklyEffect(state, now).radiantThreshold ?? TUNING.mood.thresholds.radiant);
  return {
    id,
    avg,
    frame: MOODS.indexOf(id),
    friendshipMult: id === 'radiant' ? TUNING.mood.radiantFriendshipMult : 1,
    trickChancePerMin: id === 'radiant' ? TUNING.mood.radiantTrickChancePerMin : 0,
  };
}
