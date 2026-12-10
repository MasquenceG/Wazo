// Wazo — wild visitors and the bird book (GDD §4.7). Pure.
// The scene decides WHEN to draw (every tuning.visitor.checkSec, never during a
// mini-game, one visitor at a time) and calls pickVisitor(state, now, rand).

import { TUNING } from '../data/tuning.js';
import { VISITORS } from '../data/visitors.js';
import { DECORS } from '../data/decors.js';
import { VISITOR_BY_ID, DAY_VISITORS } from './catalog.js';
import { getPeriod, gameMonth } from './time.js';
import { randInt, pickWeighted } from './rng.js';
import { addSeeds, grant } from './rewards.js';
import { progressQuests } from './quests.js';
import { getActiveEvents } from './calendar.js';

const V = TUNING.visitor;

/** Rarity of a species in a decor (null if it never comes there). */
export function rarityIn(def, decor) {
  return def.decors[decor] || def.decors['*'] || null;
}

/** Is the feeder full at `now`? */
export function isFeederFull(state, now) {
  return state.owned.feeder && state.feederUntil > now;
}

/**
 * Species that can come now in the current decor, with their draw weight
 * (rarity weight x seasonal boost x 1.5 if never observed).
 * @returns {Array<{ id: string, rarity: 'C'|'PC'|'R', weight: number, seen: boolean }>}
 */
export function getEligibleVisitors(state, now, decor = state.decor) {
  const night = getPeriod(now) === 'night';
  const month = gameMonth(now);
  const out = [];
  for (const def of VISITORS) {
    if (def.night !== night) continue;
    if (!def.months.includes(month)) continue;
    const rarity = rarityIn(def, decor);
    if (!rarity) continue;
    let weight = V.rarityWeights[rarity];
    if (def.boost && def.boost.months.includes(month)) weight *= def.boost.mult;
    const seen = !!state.carnet[def.id];
    if (!seen) weight *= V.unseenMult;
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

function arrival(id, rand) {
  return {
    id,
    point: randInt(rand, 0, V.points - 1),
    staySec: randInt(rand, V.staySec.min, V.staySec.max),
    guaranteed: false,
  };
}

/**
 * Visitor draw (pure). Night: only the owl, 8 %. Day: 25 % (50 % feeder full), then
 * weighted species. Guaranteed visitors skip the chance roll until observed.
 * @param {object} state
 * @param {number} now
 * @param {() => number} rand
 * @returns {{ id: string, point: number, staySec: number, guaranteed: boolean } | null}
 *   point = index of decor.points.visitors
 */
export function pickVisitor(state, now, rand) {
  if (state.phase !== 'play' && state.phase !== 'tutorial') return null;
  const forced = guaranteedVisitor(state, now);
  if (forced) return { ...arrival(forced, rand), guaranteed: true };
  if (getPeriod(now) === 'night') {
    if (rand() >= V.nightChance) return null;
    const owls = getEligibleVisitors(state, now);
    const owl = pickWeighted(owls, rand);
    return owl ? arrival(owl.id, rand) : null;
  }
  const chance = isFeederFull(state, now) ? V.feederChance : V.chance;
  if (rand() >= chance) return null;
  const choice = pickWeighted(getEligibleVisitors(state, now), rand);
  return choice ? arrival(choice.id, rand) : null;
}

function milestoneReached(m, state) {
  const seen = Object.keys(state.carnet);
  if (m.dayOnly) return DAY_VISITORS.every((id) => state.carnet[id]);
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
  const entry = state.carnet[species] || (state.carnet[species] = { count: 0, firstSeen: now, lastSeen: now });
  entry.count += 1;
  entry.lastSeen = now;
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
}

/**
 * Selector: the bird book, in GDD order.
 * @returns {{ species: object[], seenCount: number, total: number, dayTotal: number, milestones: string[] }}
 */
export function getCarnet(state) {
  const species = VISITORS.map((def, i) => {
    const entry = state.carnet[def.id];
    const decors = Object.keys(def.decors).includes('*') ? DECORS.map((d) => d.id) : Object.keys(def.decors);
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
    };
  });
  return {
    species,
    seenCount: species.filter((s) => s.seen).length,
    total: VISITORS.length,
    dayTotal: DAY_VISITORS.length,
    milestones: state.milestones.slice(),
  };
}

/** Species already seen in a decor (Walk cards). */
export function speciesSeenIn(state, decor) {
  const all = VISITORS.filter((v) => rarityIn(v, decor));
  return { seen: all.filter((v) => state.carnet[v.id]).map((v) => v.id), total: all.length };
}
