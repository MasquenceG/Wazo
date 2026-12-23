// Wazo — wild visitors and the bird book (GDD §4.7, §10.4). Pure.
// The scene decides WHEN to draw (every getVisitorCheckSec(state) seconds, never during a
// mini-game, one visitor at a time) and calls pickVisitor(state, now, rand).

import { TUNING } from '../data/tuning.js';
import { VISITORS } from '../data/visitors.js';
import { DECORS } from '../data/decors.js';
import { VISITOR_BY_ID, DAY_VISITORS, DAY_VISITORS_V11, DECOR_BY_ID, PLANT_BY_ID } from './catalog.js';
import { getPeriod, gameMonth } from './time.js';
import { randInt, pickWeighted } from './rng.js';
import { addSeeds, grant } from './rewards.js';
import { progressQuests } from './quests.js';
import { progressWeekly, weeklyEffect } from './weekly.js';
import { getActiveEvents } from './calendar.js';
import { legacySeenDecors } from './state.js';
import { t } from './text.js';

const V = TUNING.visitor;

/** Rarity of a species in a decor (null if it never comes there). */
export function rarityIn(def, decor) {
  return def.decors[decor] || def.decors['*'] || null;
}

/** Is the feeder full at `now` (seed mix or feast)? */
export function isFeederFull(state, now) {
  return !!state.owned.feeder && state.feederUntil > now;
}

/** Is a feast in the feeder at `now`? */
export function isFeastActive(state, now) {
  return isFeederFull(state, now) && state.feederKind === 'feast';
}

/** Welcome bonus: the first 14 days together (and the tutorial). */
export function isNewcomer(state) {
  return (state.days.count || 0) <= V.newcomer.days;
}

/** Seconds between two visitor draws: 30 during the welcome bonus, then 45. */
export function getVisitorCheckSec(state) {
  return isNewcomer(state) ? V.newcomer.checkSec : V.checkSec;
}

/** Is the birdhouse finished (last step owned)? */
export function isBirdhouseDone(state) {
  return (state.owned.specials || []).includes('special.birdhouse3');
}

/**
 * Day chance of a visitor per draw = max of the applicable values: 0.30 ; 0.45 (welcome
 * bonus) ; 0.6 (feeder full, seed mix or feast) ; 0.6 in the decor of the weekly decor challenge.
 */
export function visitorChance(state, now, decor = state.decor) {
  const fx = weeklyEffect(state, now);
  let chance = V.chance;
  if (isNewcomer(state)) chance = Math.max(chance, V.newcomer.chance);
  if (isFeederFull(state, now)) chance = Math.max(chance, isFeastActive(state, now) ? V.feast.chance : V.feederChance);
  if (fx.decorChance && fx.decorChance[decor] != null) chance = Math.max(chance, fx.decorChance[decor]);
  return chance;
}

/** Night chance of the owl per draw: 0.08 (0.2 during the weekly challenge 'meetings'). */
export function nightChance(state, now) {
  return weeklyEffect(state, now).nightChance ?? V.nightChance;
}

/**
 * Species that can come now in the decor, with their draw weight: rarity x seasonal boost
 * x unseenMult (2.5 ; 5 during 'meetings') x plant in bloom x birdhouse (orchard, tits)
 * x weekly visitorMult x feast (rare species x2).
 * @returns {Array<{ id: string, rarity: 'C'|'PC'|'R', weight: number, seen: boolean }>}
 */
export function getEligibleVisitors(state, now, decor = state.decor) {
  const night = getPeriod(now) === 'night';
  const month = gameMonth(now);
  const fx = weeklyEffect(state, now);
  const unseenMult = fx.unseenMult ?? V.unseenMult;
  const planter = state.planter || {};
  const plant = planter.plant && planter.stage >= TUNING.planter.stages ? PLANT_BY_ID.get(planter.plant) : null;
  const birdhouse = isBirdhouseDone(state) && decor === TUNING.birdhouse.decor;
  const feast = isFeastActive(state, now);
  const out = [];
  for (const def of VISITORS) {
    if (def.night !== night) continue;
    if (!def.months.includes(month)) continue;
    const rarity = rarityIn(def, decor);
    if (!rarity) continue;
    let weight = V.rarityWeights[rarity];
    if (def.boost && def.boost.months.includes(month)) weight *= def.boost.mult;
    const seen = !!state.carnet[def.id];
    if (!seen) weight *= unseenMult;
    if (plant && plant.attracts[def.id]) weight *= plant.attracts[def.id];
    if (birdhouse && TUNING.birdhouse.species.includes(def.id)) weight *= V.birdhouseMult;
    if (fx.visitorMult && fx.visitorMult[def.id]) weight *= fx.visitorMult[def.id];
    if (feast && rarity === 'R') weight *= V.feast.rareMult;
    out.push({ id: def.id, rarity, weight, seen });
  }
  return out;
}

/** Visitor guaranteed right now (first robin of the tutorial, swallows event), or null. */
export function guaranteedVisitor(state, now) {
  const robin = VISITOR_BY_ID.get('visitor.robin');
  if (!state.carnet[robin.id] && rarityIn(robin, state.decor)) return robin.id;
  if (getPeriod(now) === 'night') return null;
  for (const ev of getActiveEvents(state, now)) {
    const g = ev.guarantee;
    if (!g || !g.decors.includes(state.decor)) continue;
    if (state.flags.swallowGuarantee === `${ev.id}:${ev.occurrence}`) continue;
    return g.visitor;
  }
  return null;
}

function arrival(state, id, rand) {
  const decor = DECOR_BY_ID.get(state.decor) || DECORS[0];
  const points = decor.points.visitors.length || V.points;
  // Birdhouse finished (orchard): the tits may land on its roof (points.birdhouseRoof), 5th arrival point.
  const roof = decor.points.birdhouseRoof && isBirdhouseDone(state) && TUNING.birdhouse.species.includes(id);
  const point = randInt(rand, 0, roof ? points : points - 1);
  const pos = point < points ? decor.points.visitors[point] : decor.points.birdhouseRoof;
  return {
    id,
    point,
    pos: pos ? { x: pos.x, y: pos.y } : null,
    birdhouse: point >= points,
    staySec: randInt(rand, V.staySec.min, V.staySec.max),
    guaranteed: false,
  };
}

/**
 * Visitor draw (pure). Night: the owls only, 8 % (20 % during 'meetings'). Day: visitorChance(),
 * then weighted species. Guaranteed visitors skip the chance roll until observed.
 * @param {object} state
 * @param {number} now
 * @param {() => number} rand
 * @returns {{ id: string, point: number, pos: {x, y}, birdhouse: boolean, staySec: number, guaranteed: boolean } | null}
 *   point = index of decor.points.visitors (4 = the birdhouse roof: pos = decor.points.birdhouseRoof,
 *   the feet of the visitor ; pos is resolved anyway)
 */
export function pickVisitor(state, now, rand) {
  if (state.phase !== 'play' && state.phase !== 'tutorial') return null;
  const forced = guaranteedVisitor(state, now);
  if (forced) return { ...arrival(state, forced, rand), guaranteed: true };
  if (getPeriod(now) === 'night') {
    if (rand() >= nightChance(state, now)) return null;
    const owl = pickWeighted(getEligibleVisitors(state, now), rand);
    return owl ? arrival(state, owl.id, rand) : null;
  }
  if (rand() >= visitorChance(state, now)) return null;
  const choice = pickWeighted(getEligibleVisitors(state, now), rand);
  return choice ? arrival(state, choice.id, rand) : null;
}

/**
 * Grand Concert cast (day 90): the 4 most observed species (tie: met first), whatever
 * the decor, season or hour. Fewer if fewer species were seen.
 * @returns {string[]} visitor ids
 */
export function concertCast(state) {
  return Object.entries(state.carnet)
    .filter(([id]) => VISITOR_BY_ID.has(id))
    .sort(([, a], [, b]) => b.count - a.count || a.firstSeen - b.firstSeen)
    .slice(0, V.concert.maxVisitors)
    .map(([id]) => id);
}

function milestoneReached(m, state) {
  const seen = Object.keys(state.carnet);
  if (m.dayOnly) return DAY_VISITORS_V11.every((id) => state.carnet[id]);
  if (m.all) return VISITORS.every((v) => state.carnet[v.id]);
  return seen.length >= m.count;
}

/** Action observe {species}: held 1.2 s on a visitor. */
export function observe(ctx, species) {
  const { state, now } = ctx;
  const def = VISITOR_BY_ID.get(species);
  if (!def) {
    ctx.events.push({ type: 'refused', action: 'observe', reason: 'unknown' });
    return;
  }
  const entry = state.carnet[species] || (state.carnet[species] = { count: 0, firstSeen: now, lastSeen: now, decors: [] });
  entry.count += 1;
  entry.lastSeen = now;
  // Per-decor tracking (Walk cards "Espèces vues ici").
  if (!Array.isArray(entry.decors)) entry.decors = legacySeenDecors(state, species);
  if (state.decor && !entry.decors.includes(state.decor)) entry.decors.push(state.decor);
  const S = V.seeds;
  let seeds = 0;
  let kind = 'again';
  if (entry.count === 1) {
    seeds = S.first;
    kind = 'new';
  } else if (entry.count === 3) {
    seeds = S.third;
    kind = 'stamp';
  } else if ((state.daily.caps.visitorSeeds || 0) < S.nextMaxPerDay) {
    state.daily.caps.visitorSeeds = (state.daily.caps.visitorSeeds || 0) + 1;
    seeds = S.next;
  }
  const ev = { type: 'observed', species, count: entry.count, kind, seeds, carnetCount: Object.keys(state.carnet).length };
  ctx.events.push(ev);
  if (kind === 'new') ctx.events.push({ type: 'newSpecies', species, name: def.name, secret: !!def.secret, seeds, carnetCount: ev.carnetCount });
  if (kind === 'stamp') ctx.events.push({ type: 'stamp', species, name: def.name, seeds });
  addSeeds(ctx, seeds, `observe.${kind}`);

  // Swallows event: the guarantee is used once the swallow has been observed.
  for (const e of getActiveEvents(state, now)) {
    if (e.guarantee && e.guarantee.visitor === species) state.flags.swallowGuarantee = `${e.id}:${e.occurrence}`;
  }

  for (const m of TUNING.carnet.milestones) {
    if (state.milestones.includes(m.id) || !milestoneReached(m, state)) continue;
    state.milestones.push(m.id);
    const mev = { type: 'carnetMilestone', id: m.id, count: Object.keys(state.carnet).length, rewards: [] };
    ctx.events.push(mev);
    mev.rewards = grant(ctx, m.rewards, `carnet.${m.id}`);
  }
  progressQuests(ctx, 'observe', { species });
  progressWeekly(ctx, 'observe', { species, decor: state.decor });
}

/** Next month (1-12) after `month` when a species can come, or null if never. */
function nextMonthIn(months, month) {
  for (let i = 1; i <= 12; i++) {
    const m = ((month - 1 + i) % 12) + 1;
    if (months.includes(m)) return m;
  }
  return null;
}

/**
 * Selector: the bird book, in GDD order.
 * With `now`: inSeason / backIn ("Revient en {mois}") per species and visibleNow (species that
 * can come this month in an owned decor; the secret owl counts only once seen).
 * @returns {{ species: object[], seenCount: number, total: number, dayTotal: number, milestones: string[],
 *   visibleNow: number|null, visibleNowText: string }}
 */
export function getCarnet(state, now = null) {
  const month = now != null ? gameMonth(now) : null;
  const species = VISITORS.map((def, i) => {
    const entry = state.carnet[def.id];
    const decors = Object.keys(def.decors).includes('*') ? DECORS.map((d) => d.id) : Object.keys(def.decors);
    const inSeason = month != null ? def.months.includes(month) : null;
    const backInMonth = month != null && !inSeason ? nextMonthIn(def.months, month) : null;
    return {
      index: i + 1,
      id: def.id,
      seen: !!entry,
      hidden: !entry && !!def.secret, // "???" silhouette
      name: def.name,
      latin: def.latin,
      rarity: def.rarity,
      decors,
      decorNames: decors.map((d) => DECORS.find((x) => x.id === d)?.name || d),
      season: def.season,
      anecdote: def.anecdote,
      signature: def.signature,
      count: entry ? entry.count : 0,
      firstSeen: entry ? entry.firstSeen : null,
      stamp: !!entry && entry.count >= 3,
      inSeason,
      backInMonth,
      backIn: backInMonth ? t('carnet.backIn', { month: t('calendar.months', { variant: backInMonth - 1 }, state) }, state) : '',
    };
  });
  let visibleNow = null;
  if (month != null) {
    visibleNow = VISITORS.filter(
      (def) => def.months.includes(month) && (!def.secret || state.carnet[def.id]) && state.owned.decors.some((d) => rarityIn(def, d)),
    ).length;
  }
  return {
    species,
    seenCount: species.filter((s) => s.seen).length,
    total: VISITORS.length,
    dayTotal: DAY_VISITORS.length,
    milestones: state.milestones.slice(),
    visibleNow,
    visibleNowText: visibleNow != null ? t('carnet.visibleNow', { n: visibleNow }, state) : '',
  };
}

/**
 * Species already observed IN this decor (Walk cards), out of the species that can come
 * there. Uses carnet[id].decors (filled by observe); an entry without it (older save)
 * falls back to legacySeenDecors.
 */
export function speciesSeenIn(state, decor) {
  const all = VISITORS.filter((v) => rarityIn(v, decor));
  const seenHere = (v) => {
    const entry = state.carnet[v.id];
    if (!entry) return false;
    const decors = Array.isArray(entry.decors) ? entry.decors : legacySeenDecors(state, v.id);
    return decors.includes(decor);
  };
  return { seen: all.filter(seenHere).map((v) => v.id), total: all.length };
}
