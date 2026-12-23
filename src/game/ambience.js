// Wazo — what the scene should show around the bird: period tint, season of the day
// (nature calendar, v1.2), season particles, event effects, ambience loop and the small
// winter touches (GDD §4.0, §4.9, §4.10). Pure selector.

import { TUNING } from '../data/tuning.js';
import { DECOR_BY_ID } from './catalog.js';
import { getPeriod, dayKey, inHourWindow, localHour } from './time.js';
import { hashString } from './rng.js';
import { getActiveEvents } from './calendar.js';
import { seasonState } from './seasons.js';
import { localSnow } from './climate.js';

/**
 * Snow day (flakes falling): every day during the winter event (fx snowAlways), otherwise
 * hash(seed:snow:day) % 1000 < 1000 × snowfall of the day (≈ 26/11 → 10/03).
 * @param {object} state
 * @param {number} now
 * @param {object} [nature] seasonState of the day (debug: forced date)
 * @param {object[]} [events] active events
 */
export function isSnowDay(state, now, nature = seasonState(now), events = getActiveEvents(state, now)) {
  if (events.some((e) => e.fx.includes('snowAlways'))) return true;
  const p = nature && nature.p ? nature.p.snowfall : 0;
  if (!(p > 0)) return false;
  return hashString(`${state.seed}:snow:${dayKey(now)}`) % 1000 < 1000 * p;
}

/** Snow cap level 0-3 of the props for a snow cover (GDD §4.9, Props). */
export function snowCapLevel(snow) {
  const [a, b, c] = TUNING.season.snowCap;
  if (!(snow >= a)) return 0;
  if (snow < b) return 1;
  if (snow < c) return 2;
  return 3;
}

/** Alpha of the warm veil of an indoor decor (Rebord): 0.06 × cold from cold 0.4, else 0. */
export function windowWarmAlpha(nature) {
  const W = TUNING.season.windowWarm;
  const cold = nature && nature.p ? nature.p.cold : 0;
  return cold >= W.cold ? Math.round(W.alpha * cold * 1000) / 1000 : 0;
}

/** Frame of fx.leaf: golden while the leaf stage is before russet, russet afterwards. */
export function leafStage(nature) {
  const st = nature && nature.stages && nature.stages.leaf;
  if (!st) return 'golden';
  if (st.from === 'russet' || st.from === 'brown') return 'russet';
  if ((st.to === 'russet' || st.to === 'brown') && st.t >= 0.5) return 'russet';
  return 'golden';
}

/**
 * @param {object} state
 * @param {number} now
 * @param {{ seasonDate?: string|null }} [opts] debug: forced date of the season rendering only
 * @returns {{ decor: string, ambience: string, period: string, night: boolean, season: string,
 *   nature: object, tint: {color: string, alpha: number} | null,
 *   particles: 'petals'|'fireflies'|'leaves'|'snow'|null, particleEverySec: number | null, fireflyMax: number,
 *   leafStage: 'golden'|'russet', snowCap: number, breath: boolean, puff: boolean, steam: boolean, windowWarm: number,
 *   indoor: boolean, fx: string[], events: string[], particlesMaxY: number|null }}
 *   fx: event effects ('garland', 'hearts', 'shootingStars', 'pumpkin', 'cake', 'petalShower').
 *   particlesMaxY: season particles drawn only above this y (Rebord de fenêtre: behind the glass).
 */
export function getAmbience(state, now, { seasonDate = null } = {}) {
  const period = getPeriod(now);
  const nature = seasonState(now, { date: seasonDate });
  const p = nature.p;
  const S = TUNING.season;
  const events = getActiveEvents(state, now);
  const decor = DECOR_BY_ID.get(state.decor);
  const indoor = !!(decor && decor.indoor);
  // One kind of season particle at a time: flakes > petal shower > petals > leaves > fireflies.
  let particles = null;
  let every = null;
  if (isSnowDay(state, now, nature, events)) {
    particles = 'snow';
  } else if (events.some((e) => e.fx.includes('petalShower'))) {
    particles = 'petals';
    every = TUNING.time.particleEverySec.petalShower;
  } else if (p.blossom >= S.particles.petals.min) {
    particles = 'petals';
    every = S.particles.petals.everySec[0] - S.particles.petals.everySec[1] * p.blossom;
  } else if (p.leafDrop >= S.particles.leaves.min) {
    particles = 'leaves';
    every = S.particles.leaves.everySec[0] - S.particles.leaves.everySec[1] * p.leafDrop;
  } else if (p.fireflies > 0) {
    const fh = TUNING.time.fireflyHours;
    if (inHourWindow(now, fh.from, fh.to)) particles = 'fireflies';
  }
  // v1.3: no petals nor leaves where no tree grows (the petal shower of an event still falls)
  const showered = events.some((e) => e.fx.includes('petalShower'));
  if (particles && decor && decor.noParticles && decor.noParticles.includes(particles) && !(particles === 'petals' && showered)) particles = null;
  const fx = [...new Set(events.flatMap((e) => e.fx).filter((f) => f !== 'snowAlways'))];
  const hour = localHour(now);
  const B = S.breath;
  const inHours = ([from, to]) => hour >= from && hour < to;
  const breath = !indoor && ((p.cold >= B.cold && inHours(B.hours)) || (p.cold >= B.allDayCold && inHours(B.allDayHours)));
  return {
    decor: state.decor,
    ambience: decor ? decor.ambience : null,
    period,
    night: period === 'night',
    season: nature.season,
    nature,
    tint: TUNING.time.tint[period] || null,
    particles,
    particleEverySec: particles === 'petals' || particles === 'leaves' ? Math.round(every * 1000) / 1000 : null,
    fireflyMax: Math.round(S.particles.fireflyMax * p.fireflies),
    leafStage: leafStage(nature),
    snowCap: snowCapLevel(localSnow(p, decor && decor.climate)),
    breath,
    puff: !indoor && p.cold >= S.puff.cold,
    steam: p.cold >= S.steam.cold,
    windowWarm: indoor ? windowWarmAlpha(nature) : 0,
    indoor,
    fx,
    events: events.map((e) => e.id),
    particlesMaxY: decor && decor.particlesMaxY != null ? decor.particlesMaxY : null,
  };
}
