import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setLevel, find, findAll, sequence } from './game-helpers.js';
import { act, getEligibleVisitors, pickVisitor, getCarnet, getVisitorCheckSec, concertCast, getWalk, serialize, loadGame } from '../src/game/store.js';
import { mulberry32 } from '../src/game/rng.js';
import { VISITORS } from '../src/data/visitors.js';
import { DECORS } from '../src/data/decors.js';

const DAY_IDS = VISITORS.filter((v) => !v.night && !v.since).map((v) => v.id); // the 27 of v1.1

function seenAll(state, now) {
  for (const v of VISITORS) state.carnet[v.id] = { count: 5, firstSeen: now, lastSeen: now };
}

const ids = (list) => list.map((v) => v.id).sort();

test('the first visitor is always a robin (tutorial), until it is observed', () => {
  const { state, now } = newGame();
  const p = pickVisitor(state, now, sequence(0.99));
  assert.equal(p.id, 'visitor.robin');
  assert.equal(p.guaranteed, true);
  assert.ok(p.point >= 0 && p.point <= 3);
  assert.ok(p.staySec >= 25 && p.staySec <= 45);
  act(state, { type: 'observe', species: 'visitor.robin' }, now);
  assert.equal(pickVisitor(state, now, sequence(0.99)), null);
});

test('night (22-7 h): only the owls, 8 % per draw: tawny owl everywhere but the beach, barn owl in the open', () => {
  const { state } = newGame();
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  const night = local(2026, 12, 11, 23);
  for (const decor of ['bg.orchard', 'bg.pond', 'bg.woods', 'bg.meadow', 'bg.window']) {
    const barn = ['bg.orchard', 'bg.meadow'].includes(decor) ? ['visitor.barnowl'] : [];
    assert.deepEqual(ids(getEligibleVisitors(state, night, decor)), [...barn, 'visitor.owl']);
  }
  assert.deepEqual(ids(getEligibleVisitors(state, night, 'bg.shore')), ['visitor.barnowl']);
  assert.deepEqual(ids(getEligibleVisitors(state, night, 'bg.mountain')), ['visitor.owl']);
  state.decor = 'bg.woods';
  assert.equal(pickVisitor(state, night, sequence(0.07, 0, 0, 0)).id, 'visitor.owl');
  assert.equal(pickVisitor(state, night, sequence(0.09)), null);
  assert.ok(!ids(getEligibleVisitors(state, local(2026, 12, 11, 12))).includes('visitor.owl'));
});

test('seasons: swallows from April to September only; species per decor', () => {
  const { state } = newGame();
  const july = local(2026, 7, 10, 12);
  const dec = local(2026, 12, 10, 12);
  assert.deepEqual(ids(getEligibleVisitors(state, july, 'bg.pond')), ['visitor.cormorant', 'visitor.egret', 'visitor.grebe', 'visitor.heron', 'visitor.kingfisher', 'visitor.moorhen', 'visitor.swallow', 'visitor.wagtail']);
  assert.deepEqual(ids(getEligibleVisitors(state, dec, 'bg.pond')), ['visitor.cormorant', 'visitor.egret', 'visitor.grebe', 'visitor.heron', 'visitor.kingfisher', 'visitor.moorhen', 'visitor.siskin', 'visitor.wagtail']);
  assert.equal(getEligibleVisitors(state, july, 'bg.orchard').length, 16);
  assert.equal(getEligibleVisitors(state, july, 'bg.woods').length, 13);
  assert.equal(getEligibleVisitors(state, july, 'bg.meadow').length, 11);
  assert.equal(getEligibleVisitors(state, july, 'bg.window').length, 9);
});

test('weights: C 60 / PC 30 / R 10, x2.5 never seen, nuthatch uncommon in the orchard, seasonal boosts', () => {
  const { state } = newGame();
  const w = (now, decor) => Object.fromEntries(getEligibleVisitors(state, now, decor).map((v) => [v.id, v.weight]));
  const june = local(2026, 6, 10, 12);
  assert.equal(w(june, 'bg.orchard')['visitor.robin'], 150);
  assert.equal(w(june, 'bg.orchard')['visitor.nuthatch'], 75);
  assert.equal(w(june, 'bg.woods')['visitor.nuthatch'], 150);
  assert.equal(w(june, 'bg.pond')['visitor.kingfisher'], 25);
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  assert.equal(w(june, 'bg.orchard')['visitor.robin'], 60);
  assert.equal(w(local(2026, 10, 10, 12), 'bg.woods')['visitor.jay'], 150);
  assert.equal(w(june, 'bg.woods')['visitor.jay'], 75);
  assert.equal(w(local(2026, 12, 10, 12), 'bg.woods')['visitor.goldcrest'], 50);
  assert.equal(w(june, 'bg.woods')['visitor.goldcrest'], 25);
});

test('day chance 30 % (45 % the first 14 days, checked every 30 s), 60 % with a full feeder', () => {
  const { state, now } = newGame();
  setLevel(state, 3);
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  assert.equal(state.days.count, 1);
  assert.equal(getVisitorCheckSec(state), 30);
  assert.ok(pickVisitor(state, now, sequence(0.44, 0.5, 0.5, 0.5)));
  assert.equal(pickVisitor(state, now, sequence(0.46)), null);
  state.days.count = 15;
  assert.equal(getVisitorCheckSec(state), 45);
  assert.ok(pickVisitor(state, now, sequence(0.29, 0.5, 0.5, 0.5)));
  assert.equal(pickVisitor(state, now, sequence(0.31)), null);
  state.seeds = 100;
  act(state, { type: 'fillFeeder' }, now);
  assert.ok(pickVisitor(state, now, sequence(0.59, 0.5, 0.5, 0.5)));
  assert.equal(pickVisitor(state, now, sequence(0.61)), null);
  assert.equal(pickVisitor(state, now + 31 * 60000, sequence(0.31)), null);
});

test('species distribution follows the weights (rare species stay rare)', () => {
  const { state, now } = newGame();
  seenAll(state, now);
  state.days.count = 20;
  state.decor = 'bg.woods';
  state.owned.decors.push('bg.woods');
  const june = local(2026, 6, 10, 12);
  const rand = mulberry32(99);
  const counts = {};
  let n = 0;
  for (let i = 0; i < 40000; i++) {
    const p = pickVisitor(state, june, rand);
    if (!p) continue;
    counts[p.id] = (counts[p.id] || 0) + 1;
    n += 1;
  }
  assert.ok(Math.abs(n / 40000 - 0.3) < 0.01);
  // woods in June: 8 C (60) + 4 PC (30) + goldcrest R (10) = 610
  assert.ok(Math.abs(counts['visitor.goldcrest'] / n - 10 / 610) < 0.006);
  assert.ok(Math.abs(counts['visitor.robin'] / n - 60 / 610) < 0.012);
  assert.ok(!counts['visitor.owl'] && !counts['visitor.kingfisher']);
});

test('v1.1 weights: plant in bloom (x3, goldfinch x4), feast (rare x2), weekly visitorMult / unseenMult', () => {
  const { state, now } = newGame();
  setLevel(state, 9);
  seenAll(state, now);
  state.owned.decors.push('bg.meadow');
  const dec = local(2026, 12, 10, 12);
  const w = (decor) => Object.fromEntries(getEligibleVisitors(state, dec, decor).map((v) => [v.id, v.weight]));
  const base = w('bg.meadow');
  state.planter = { plant: 'teasel', stage: 2, wateredOn: null };
  assert.equal(w('bg.meadow')['visitor.goldfinch'], base['visitor.goldfinch'], 'no effect before the bloom');
  state.planter.stage = 3;
  assert.equal(w('bg.meadow')['visitor.goldfinch'], base['visitor.goldfinch'] * 4);
  state.planter = { plant: 'sunflower', stage: 3, wateredOn: null };
  assert.equal(w('bg.orchard')['visitor.greattit'], 60 * 3);
  // feast: rare species x2
  setLevel(state, 7);
  state.planter = { plant: null, stage: 0, wateredOn: null };
  state.supplies['item.feast'] = 1;
  const before = w('bg.orchard');
  act(state, { type: 'fillFeeder', kind: 'feast' }, dec);
  const after = w('bg.orchard');
  assert.equal(after['visitor.greenwoodpecker'], before['visitor.greenwoodpecker'] * 2);
  assert.equal(after['visitor.robin'], before['visitor.robin']);
  // weekly 'tits' (x3) and 'meetings' (never seen x5)
  state.weekly = { start: '2026-12-10', period: 0, theme: 'tits', progress: 0, done: false, wins: {}, history: [] };
  assert.equal(w('bg.woods')['visitor.longtailedtit'], 30 * 3 * 1.5); // + winter boost
  state.weekly.theme = 'meetings';
  delete state.carnet['visitor.wren'];
  assert.equal(w('bg.woods')['visitor.wren'], 60 * 5);
});
test('observation rewards: 1st 15, 3rd stamp 8, then 2 (max 5 per day)', () => {
  const { state, now } = newGame();
  const seedsOf = () => {
    const ev = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
    return find(ev, 'observed').seeds;
  };
  const e1 = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
  assert.equal(find(e1, 'newSpecies').seeds, 15);
  assert.equal(seedsOf(), 2);
  const e3 = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
  assert.equal(find(e3, 'stamp').seeds, 8);
  assert.deepEqual([seedsOf(), seedsOf(), seedsOf(), seedsOf(), seedsOf()], [2, 2, 2, 2, 0]);
  assert.equal(state.carnet['visitor.bluetit'].count, 8);
  assert.equal(state.carnet['visitor.bluetit'].firstSeen, now);
  assert.equal(find(act(state, { type: 'observe', species: 'visitor.dodo' }, now), 'refused').reason, 'unknown');
});

test('book milestones: 5, 10, 15, 20, 25 species, then the 27 day species (150 seeds + title); « Revient en »', () => {
  const { state, now } = newGame();
  const all = [];
  for (const id of DAY_IDS) all.push(...act(state, { type: 'observe', species: id }, now));
  const ms = findAll(all, 'carnetMilestone');
  assert.deepEqual(ms.map((m) => m.id), ['species5', 'species10', 'species15', 'species20', 'species25', 'daySpecies']);
  assert.deepEqual(ms[0].rewards, [{ kind: 'seeds', amount: 50 }]);
  assert.equal(ms[1].rewards[0].id, 'acc.neck.binoculars');
  assert.equal(ms[2].rewards[0].amount, 100);
  assert.equal(ms[2].rewards[1].kind, 'treasure');
  assert.deepEqual(ms[3].rewards, [{ kind: 'color', id: 'opal', duplicate: false }]);
  assert.deepEqual(ms[4].rewards, [{ kind: 'seeds', amount: 200 }, { kind: 'supply', id: 'item.feast', qty: 2 }]);
  assert.deepEqual(ms[5].rewards, [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ornithologist' }]);
  assert.ok(state.titles.includes('ornithologist'));
  assert.equal(state.supplies['item.feast'], 2);
  const c = getCarnet(state);
  assert.equal(c.seenCount, 27);
  assert.equal(c.total, 44);
  assert.equal(c.dayTotal, 42);
  const owl = c.species.find((s) => s.id === 'visitor.owl');
  assert.equal(owl.hidden, true);
  assert.equal(owl.decors.length, 6);
  // « Revient en avril » for the swallow in December
  const dec = getCarnet(state, local(2026, 12, 10, 12));
  const swallow = dec.species.find((s) => s.id === 'visitor.swallow');
  assert.deepEqual([swallow.inSeason, swallow.backInMonth, swallow.backIn], [false, 4, 'Revient en avril']);
  assert.equal(dec.species.find((s) => s.id === 'visitor.robin').backIn, '');
  assert.ok(dec.visibleNow > 5 && dec.visibleNowText.includes(String(dec.visibleNow)));
});

test('v1.3 milestones: 32, 38, then the 44 species ; daySpecies never asks for the new ones', () => {
  const { state, now } = newGame();
  const all = [];
  for (const v of VISITORS) all.push(...act(state, { type: 'observe', species: v.id }, now));
  const ms = findAll(all, 'carnetMilestone');
  assert.deepEqual(ms.map((m) => [m.id, m.count]).slice(5), [['daySpecies', 27], ['species32', 32], ['species38', 38], ['speciesAll', 44]]);
  assert.ok(state.titles.includes('naturalist'));
});

test('Grand Concert cast: the 4 most observed species (owl included), ties by the oldest first sighting', () => {
  const { state } = newGame();
  const add = (id, count, firstSeen) => (state.carnet[id] = { count, firstSeen, lastSeen: firstSeen });
  add('visitor.robin', 12, 5);
  add('visitor.bluetit', 30, 9);
  add('visitor.wren', 12, 2);
  add('visitor.jay', 3, 1);
  add('visitor.owl', 50, 1);
  add('visitor.sparrow', 12, 7);
  assert.deepEqual(concertCast(state), ['visitor.owl', 'visitor.bluetit', 'visitor.wren', 'visitor.robin']);
  state.carnet = {};
  add('visitor.robin', 1, 1);
  assert.deepEqual(concertCast(state), ['visitor.robin']);
});
test('finished birdhouse: the tits may land on its roof, a point of the decor data (birdhouseRoof)', () => {
  const { state } = newGame();
  setLevel(state, 15);
  seenAll(state, 0);
  state.days.count = 30;
  const june = local(2027, 6, 10, 12);
  const roof = DECORS.find((d) => d.id === 'bg.orchard').points.birdhouseRoof;
  assert.deepEqual(roof, { x: 28, y: 179 });
  const draw = () => {
    const rand = mulberry32(7);
    const out = [];
    for (let i = 0; i < 6000; i++) {
      const p = pickVisitor(state, june, rand);
      if (p) out.push(p);
    }
    return out;
  };
  assert.ok(!draw().some((p) => p.birdhouse), 'not before the last step');
  state.owned.specials = ['special.birdhouse1', 'special.birdhouse2', 'special.birdhouse3'];
  const picks = draw();
  const onRoof = picks.filter((p) => p.birdhouse);
  assert.ok(onRoof.length > 10);
  for (const p of onRoof) {
    assert.ok(['visitor.bluetit', 'visitor.greattit'].includes(p.id), p.id);
    assert.equal(p.point, 4);
    assert.deepEqual(p.pos, roof);
  }
  state.decor = 'bg.woods';
  state.owned.decors.push('bg.woods');
  assert.ok(!draw().some((p) => p.birdhouse), 'orchard only');
});

test('Walk « Espèces vues ici »: a species counts only in the decors where it was observed', () => {
  const { state, now } = newGame();
  setLevel(state, 7);
  state.owned.decors.push('bg.woods');
  const card = (d) => getWalk(state).find((x) => x.id === d);
  act(state, { type: 'observe', species: 'visitor.robin' }, now); // in the orchard
  act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
  assert.deepEqual(state.carnet['visitor.robin'].decors, ['bg.orchard']);
  assert.equal(card('bg.orchard').speciesSeen, 2);
  assert.equal(card('bg.woods').speciesSeen, 0, 'robin and blue tit live in the woods too, but were not seen there');
  assert.equal(card('bg.meadow').speciesSeen, 0, 'never been there');
  assert.equal(card('bg.woods').speciesTotal, 15);
  act(state, { type: 'setDecor', decor: 'bg.woods' }, now);
  act(state, { type: 'observe', species: 'visitor.robin' }, now);
  act(state, { type: 'observe', species: 'visitor.robin' }, now);
  assert.deepEqual(state.carnet['visitor.robin'].decors, ['bg.orchard', 'bg.woods'], 'each decor once');
  assert.deepEqual(card('bg.woods').speciesSeenIds, ['visitor.robin']);
  assert.equal(card('bg.orchard').speciesSeen, 2);
});

test('« Espèces vues ici » on an older save (entries without decors): owned decors where the species lives, never the others', () => {
  const { state, now } = newGame();
  setLevel(state, 7);
  state.owned.decors = ['bg.orchard', 'bg.pond'];
  for (const id of ['visitor.robin', 'visitor.blackbird', 'visitor.wagtail', 'visitor.owl']) state.carnet[id] = { count: 2, firstSeen: now, lastSeen: now };
  // before the save is reloaded, the selector already uses the same fallback
  assert.equal(getWalk(state).find((x) => x.id === 'bg.woods').speciesSeen, 0);
  const { state: s } = loadGame(serialize(state), now + 60000);
  assert.deepEqual(s.carnet['visitor.robin'].decors, ['bg.orchard']);
  assert.deepEqual(s.carnet['visitor.blackbird'].decors, ['bg.orchard'], 'woods and meadow not owned');
  assert.deepEqual(s.carnet['visitor.wagtail'].decors, ['bg.pond']);
  assert.deepEqual(s.carnet['visitor.owl'].decors, ['bg.orchard', 'bg.pond']);
  const card = (d) => getWalk(s).find((x) => x.id === d);
  assert.equal(card('bg.orchard').speciesSeen, 3);
  assert.equal(card('bg.pond').speciesSeen, 2);
  assert.equal(card('bg.woods').speciesSeen, 0);
  assert.equal(card('bg.meadow').speciesSeen, 0);
  assert.equal(card('bg.window').speciesSeen, 0);
  // a decor bought later only counts what is observed there from then on
  s.owned.decors.push('bg.woods');
  assert.equal(getWalk(s).find((x) => x.id === 'bg.woods').speciesSeen, 0);
  // reloading again changes nothing (no duplicate, no re-backfill)
  const again = loadGame(serialize(s), now + 120000).state;
  assert.deepEqual(again.carnet['visitor.robin'].decors, ['bg.orchard']);
});

test('Return of the swallows: swallow guaranteed on the first pond / meadow visit, until observed', () => {
  const { state } = newGame();
  setLevel(state, 7);
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  state.owned.decors.push('bg.pond');
  state.decor = 'bg.pond';
  const april = local(2027, 4, 5, 12);
  const p = pickVisitor(state, april, sequence(0.99));
  assert.equal(p.id, 'visitor.swallow');
  assert.equal(p.guaranteed, true);
  act(state, { type: 'observe', species: 'visitor.swallow' }, april);
  assert.equal(pickVisitor(state, april, sequence(0.99)), null);
  state.decor = 'bg.orchard';
  assert.equal(pickVisitor(state, local(2027, 4, 6, 12), sequence(0.99)), null);
});
