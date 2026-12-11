// Wazo — what the scene should show around the bird: period tint, season particles,
// event effects, ambience loop (GDD §4.0, §4.9, §4.10). Pure selector.

import { TUNING } from '../data/tuning.js';
import { DECOR_BY_ID } from './catalog.js';
import { getPeriod, getSeason, dayKey, inHourWindow } from './time.js';
import { hashString } from './rng.js';
import { getActiveEvents } from './calendar.js';

/** Winter snow: one game day out of two (seeded by day), always during the winter event. */
export function isSnowDay(state, now, events = getActiveEvents(state, now)) {
  if (events.some((e) => e.fx.includes('snowAlways'))) return true;
  if (getSeason(now) !== 'winter') return false;
  return hashString(`${state.seed}:snow:${dayKey(now)}`) % 2 === 0;
}

/**
 * @returns {{ decor: string, ambience: string, period: string, night: boolean, season: string,
 *   tint: {color: string, alpha: number} | null,
 *   particles: 'petals'|'fireflies'|'leaves'|'snow'|null, particleEverySec: number | null,
 *   fx: string[], events: string[], particlesMaxY: number|null }}
 *   fx: event effects ('garland', 'hearts', 'shootingStars', 'pumpkin', 'cake', 'petalShower').
 *   particlesMaxY: season particles drawn only above this y (Rebord de fenêtre: behind the glass).
 */
export function getAmbience(state, now) {
  const period = getPeriod(now);
  const season = getSeason(now);
  const events = getActiveEvents(state, now);
  const shower = events.some((e) => e.fx.includes('petalShower'));
  let particles = null;
  let every = null;
  if (shower) {
    particles = 'petals';
    every = TUNING.time.particleEverySec.petalShower;
  } else if (season === 'spring') {
    particles = 'petals';
    every = TUNING.time.particleEverySec.petals;
  } else if (season === 'summer') {
    const fh = TUNING.time.fireflyHours;
    if (inHourWindow(now, fh.from, fh.to)) particles = 'fireflies';
  } else if (season === 'autumn') {
    particles = 'leaves';
    every = TUNING.time.particleEverySec.leaves;
  }
  if (isSnowDay(state, now, events)) particles = 'snow';
  const fx = [...new Set(events.flatMap((e) => e.fx).filter((f) => f !== 'snowAlways'))];
  const decor = DECOR_BY_ID.get(state.decor);
  return {
    decor: state.decor,
    ambience: decor ? decor.ambience : null,
    period,
    night: period === 'night',
    season,
    tint: TUNING.time.tint[period] || null,
    particles,
    particleEverySec: particles === 'petals' || particles === 'leaves' ? every : null,
    fx,
    events: events.map((e) => e.id),
    particlesMaxY: decor && decor.particlesMaxY != null ? decor.particlesMaxY : null,
  };
}
