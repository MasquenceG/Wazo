// Wazo — mood = average of the three gauges (GDD §4.1). Pure.

import { TUNING } from '../data/tuning.js';

/** Mood ids from best to worst (same order as the frames of ui.mood). */
export const MOODS = ['radiant', 'content', 'grumpy', 'sulky'];

export function moodOf(avg) {
  const th = TUNING.mood.thresholds;
  if (avg >= th.radiant) return 'radiant';
  if (avg >= th.content) return 'content';
  if (avg >= th.grumpy) return 'grumpy';
  return 'sulky';
}

/**
 * @returns {{ id: 'radiant'|'content'|'grumpy'|'sulky', avg: number, frame: number,
 *   friendshipMult: number, trickChancePerMin: number }}
 */
export function getMood(state) {
  const { satiety, clean, fun } = state.needs;
  const avg = (satiety + clean + fun) / 3;
  const id = moodOf(avg);
  return {
    id,
    avg,
    frame: MOODS.indexOf(id),
    friendshipMult: id === 'radiant' ? TUNING.mood.radiantFriendshipMult : 1,
    trickChancePerMin: id === 'radiant' ? TUNING.mood.radiantTrickChancePerMin : 0,
  };
}
