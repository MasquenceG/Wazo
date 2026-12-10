import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setLevel, find, findAll, sequence } from './game-helpers.js';
import { act, getEligibleVisitors, pickVisitor, getCarnet } from '../src/game/store.js';
import { mulberry32 } from '../src/game/rng.js';
import { VISITORS } from '../src/data/visitors.js';

const DAY_IDS = VISITORS.filter((v) => !v.night).map((v) => v.id);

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

test('night (22-7 h): only the owl, 8 % per draw, in every decor', () => {
  const { state } = newGame();
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  const night = local(2026, 12, 11, 23);
  for (const decor of ['bg.orchard', 'bg.pond', 'bg.woods', 'bg.meadow']) {
    assert.deepEqual(ids(getEligibleVisitors(state, night, decor)), ['visitor.owl']);
  }
  assert.equal(pickVisitor(state, night, sequence(0.07, 0, 0, 0)).id, 'visitor.owl');
  assert.equal(pickVisitor(state, night, sequence(0.09)), null);
  assert.ok(!ids(getEligibleVisitors(state, local(2026, 12, 11, 12))).includes('visitor.owl'));
});

test('seasons: swallows from April to September only; species per decor', () => {
  const { state } = newGame();
  const july = local(2026, 7, 10, 12);
  const dec = local(2026, 12, 10, 12);
  assert.deepEqual(ids(getEligibleVisitors(state, july, 'bg.pond')), ['visitor.kingfisher', 'visitor.moorhen', 'visitor.swallow', 'visitor.wagtail']);
  assert.deepEqual(ids(getEligibleVisitors(state, dec, 'bg.pond')), ['visitor.kingfisher', 'visitor.moorhen', 'visitor.wagtail']);
  assert.equal(getEligibleVisitors(state, july, 'bg.orchard').length, 6);
  assert.equal(getEligibleVisitors(state, july, 'bg.woods').length, 7);
  assert.equal(getEligibleVisitors(state, july, 'bg.meadow').length, 7);
});

test('weights: C 60 / PC 30 / R 10, x1.5 never seen, nuthatch uncommon in the orchard, seasonal boosts', () => {
  const { state } = newGame();
  const w = (now, decor) => Object.fromEntries(getEligibleVisitors(state, now, decor).map((v) => [v.id, v.weight]));
  const june = local(2026, 6, 10, 12);
  assert.equal(w(june, 'bg.orchard')['visitor.robin'], 90);
  assert.equal(w(june, 'bg.orchard')['visitor.nuthatch'], 45);
  assert.equal(w(june, 'bg.woods')['visitor.nuthatch'], 90);
  assert.equal(w(june, 'bg.pond')['visitor.kingfisher'], 15);
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  assert.equal(w(june, 'bg.orchard')['visitor.robin'], 60);
  assert.equal(w(local(2026, 10, 10, 12), 'bg.woods')['visitor.jay'], 90);
  assert.equal(w(june, 'bg.woods')['visitor.jay'], 45);
  assert.equal(w(local(2026, 12, 10, 12), 'bg.woods')['visitor.goldcrest'], 30);
  assert.equal(w(june, 'bg.woods')['visitor.goldcrest'], 15);
});

test('day chance 25 %, 50 % with a full feeder', () => {
  const { state, now } = newGame();
  setLevel(state, 3);
  state.carnet['visitor.robin'] = { count: 1, firstSeen: 0 };
  assert.ok(pickVisitor(state, now, sequence(0.24, 0.5, 0.5, 0.5)));
  assert.equal(pickVisitor(state, now, sequence(0.26)), null);
  state.seeds = 100;
  act(state, { type: 'fillFeeder' }, now);
  assert.ok(pickVisitor(state, now, sequence(0.49, 0.5, 0.5, 0.5)));
  assert.equal(pickVisitor(state, now, sequence(0.51)), null);
  assert.equal(pickVisitor(state, now + 31 * 60000, sequence(0.49)), null);
});

test('species distribution follows the weights (rare species stay rare)', () => {
  const { state, now } = newGame();
  seenAll(state, now);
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
  assert.ok(Math.abs(n / 40000 - 0.25) < 0.01);
  // woods: robin, bluetit, blackbird, nuthatch (C 60 each), jay, woodpecker (PC 30), goldcrest (R 10) = 310
  assert.ok(Math.abs(counts['visitor.goldcrest'] / n - 10 / 310) < 0.008);
  assert.ok(Math.abs(counts['visitor.robin'] / n - 60 / 310) < 0.015);
  assert.ok(!counts['visitor.owl'] && !counts['visitor.kingfisher']);
});

test('observation rewards: 1st 20, 3rd stamp 10, then 3 (max 5 per day)', () => {
  const { state, now } = newGame();
  const seedsOf = () => {
    const ev = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
    return find(ev, 'observed').seeds;
  };
  const e1 = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
  assert.equal(find(e1, 'newSpecies').seeds, 20);
  assert.equal(seedsOf(), 3);
  const e3 = act(state, { type: 'observe', species: 'visitor.bluetit' }, now);
  assert.equal(find(e3, 'stamp').seeds, 10);
  assert.deepEqual([seedsOf(), seedsOf(), seedsOf(), seedsOf(), seedsOf()], [3, 3, 3, 3, 0]);
  assert.equal(state.carnet['visitor.bluetit'].count, 8);
  assert.equal(state.carnet['visitor.bluetit'].firstSeen, now);
  assert.equal(find(act(state, { type: 'observe', species: 'visitor.dodo' }, now), 'refused').reason, 'unknown');
});

test('book milestones: 5 species 50 seeds, 10 binoculars, the 15 day species 150 seeds + title', () => {
  const { state, now } = newGame();
  const all = [];
  for (const id of DAY_IDS) all.push(...act(state, { type: 'observe', species: id }, now));
  const ms = findAll(all, 'carnetMilestone');
  assert.deepEqual(ms.map((m) => m.id), ['species5', 'species10', 'daySpecies']);
  assert.deepEqual(ms[0].rewards, [{ kind: 'seeds', amount: 50 }]);
  assert.equal(ms[1].rewards[0].id, 'acc.neck.binoculars');
  assert.deepEqual(ms[2].rewards, [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ornithologist' }]);
  assert.ok(state.titles.includes('ornithologist'));
  const c = getCarnet(state);
  assert.equal(c.seenCount, 15);
  assert.equal(c.total, 16);
  const owl = c.species.find((s) => s.id === 'visitor.owl');
  assert.equal(owl.hidden, true);
  assert.equal(owl.decors.length, 4);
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
