import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setLevel, find, findAll, DAY } from './game-helpers.js';
import { act, tick, getPlanter, getProps, getSouvenirs, loadGame, serialize } from '../src/game/store.js';

test('planter (level 9): sow, water once a day, bloom at stage 3, herbarium page + 30 seeds', () => {
  const { state, now } = newGame();
  assert.equal(find(act(state, { type: 'water' }, now), 'refused').reason, 'locked');
  setLevel(state, 9);
  assert.equal(getProps(state).planter.stage, 0);
  assert.equal(find(act(state, { type: 'water' }, now), 'refused').reason, 'empty');
  assert.equal(find(act(state, { type: 'sow', seed: 'seed.holly' }, now), 'refused').reason, 'noSeeds');
  state.seeds = 500;
  act(state, { type: 'buy', id: 'seed.holly' }, now);
  const sown = find(act(state, { type: 'sow', seed: 'seed.holly' }, now), 'sown');
  assert.deepEqual([sown.plant, sown.replaced, sown.left], ['holly', null, 0]);
  let day = now;
  const w1 = find(act(state, { type: 'water' }, day), 'watered');
  assert.deepEqual([w1.stage, w1.fun > 0], [1, true]);
  assert.equal(find(act(state, { type: 'water' }, day + 3600000), 'refused').reason, 'watered');
  assert.equal(getPlanter(state, day).canWater, false);
  day = local(2026, 12, 11, 9);
  tick(state, day);
  act(state, { type: 'water' }, day);
  day = local(2026, 12, 12, 9);
  tick(state, day);
  const seeds = state.seeds;
  const ev = act(state, { type: 'water' }, day);
  const bloom = find(ev, 'bloom');
  assert.deepEqual([bloom.plant, bloom.first, bloom.complete], ['holly', true, false]);
  assert.match(bloom.text, /Houx/);
  assert.ok(state.seeds - seeds >= 30);
  assert.deepEqual(state.herbier, ['holly']);
  const p = getPlanter(state, day);
  assert.deepEqual([p.stage, p.bloom, p.herbierCount], [3, true, 1]);
  assert.ok(p.attracts.includes('visitor.fieldfare'));
  // watering a plant in bloom: no second page
  day = local(2026, 12, 13, 9);
  tick(state, day);
  assert.ok(!find(act(state, { type: 'water' }, day), 'bloom'));
});

test('herbarium complete (4 plants): 100 seeds + title greenthumb; weekly garden = +2 stages', () => {
  const { state, now } = newGame();
  setLevel(state, 9);
  state.herbier = ['sunflower', 'teasel', 'holly'];
  state.supplies['seed.elder'] = 2;
  act(state, { type: 'sow', seed: 'seed.elder' }, now);
  state.planter.stage = 2;
  const bloom = find(act(state, { type: 'water' }, now), 'bloom');
  assert.equal(bloom.complete, true);
  assert.ok(bloom.completeText.length > 10);
  assert.ok(bloom.rewards.some((r) => r.kind === 'title' && r.id === 'greenthumb'));
  assert.ok(state.titles.includes('greenthumb'));
  // re-sowing replaces the plant
  const s2 = find(act(state, { type: 'sow', seed: 'seed.elder' }, now), 'sown');
  assert.equal(s2.replaced, 'elder');
  assert.equal(state.planter.stage, 0);
  // garden week: stage 0 -> 2 in one watering
  state.weekly = { start: '2026-12-10', period: 0, theme: 'garden', progress: 0, done: false, wins: {}, history: [] };
  const day = local(2026, 12, 11, 9);
  tick(state, day);
  state.weekly.theme = 'garden';
  state.weekly.period = 0;
  assert.equal(find(act(state, { type: 'water' }, day), 'watered').stage, 2);
  assert.equal(state.weekly.progress, 1);
});

test('the plant never wilts and is kept in the save', () => {
  const { state, now } = newGame();
  setLevel(state, 9);
  state.supplies['seed.sunflower'] = 1;
  act(state, { type: 'sow', seed: 'seed.sunflower' }, now);
  act(state, { type: 'water' }, now);
  const later = loadGame(serialize(state), now + 30 * DAY).state;
  assert.deepEqual([later.planter.plant, later.planter.stage], ['sunflower', 1]);
  assert.ok(getPlanter(later, now + 30 * DAY).canWater);
});

test('Grand Concert on day 90: concert before the letter and gifts, replay from the Souvenirs', () => {
  const { state } = newGame();
  setLevel(state, 18);
  state.carnet['visitor.robin'] = { count: 9, firstSeen: 1, lastSeen: 1 };
  state.carnet['visitor.wren'] = { count: 4, firstSeen: 2, lastSeen: 2 };
  assert.equal(find(act(state, { type: 'replayConcert' }, local(2026, 12, 10, 12)), 'refused').reason, 'notReady');
  assert.equal(getSouvenirs(state).concert.available, false);
  state.days.count = 89;
  const day = local(2027, 3, 23, 9);
  const ev = tick(state, day);
  const types = ev.map((e) => e.type);
  const dt = find(ev, 'daysTogether');
  assert.deepEqual([dt.count, dt.concert], [90, true]);
  const concert = find(ev, 'concert');
  assert.deepEqual(concert.cast, ['visitor.robin', 'visitor.wren']);
  assert.equal(concert.replay, false);
  assert.equal(concert.arrivalGapSec, 1.5);
  assert.match(concert.text, /90 jours/);
  assert.ok(types.indexOf('daysTogether') < types.indexOf('concert'));
  assert.ok(types.indexOf('concert') < types.indexOf('letter'));
  assert.equal(find(ev, 'letter').letterKind, 'days90');
  assert.ok(state.owned.acc.includes('acc.neck.locket'));
  assert.ok(find(act(state, { type: 'concertSeen' }, day), 'flagSet'));
  assert.equal(state.flags.concertSeen, true);
  const replay = find(act(state, { type: 'replayConcert' }, day), 'concert');
  assert.equal(replay.replay, true);
  assert.equal(findAll(act(state, { type: 'replayConcert' }, day), 'letter').length, 0);
  assert.deepEqual(getSouvenirs(state, day).concert, { available: true, seen: true });
});

test('tricks v1.1: Petit concert (combo + his song), Salut, Grand final', () => {
  const { state, now } = newGame();
  setLevel(state, 12);
  assert.equal(find(act(state, { type: 'trick', trick: 'concert' }, now), 'refused').level, 13);
  setLevel(state, 19);
  const c = find(act(state, { type: 'trick', trick: 'concert' }, now), 'trick');
  assert.deepEqual(c.combo, ['sing', 'sing', 'happy', 'sing', 'bow']);
  assert.equal(c.anim, 'sing');
  assert.equal(c.song.length, 8);
  assert.deepEqual(c.fx, ['note']);
  const w = find(act(state, { type: 'trick', trick: 'wave' }, now), 'trick');
  assert.deepEqual([w.anim, w.combo], ['wave', null]);
  const f = find(act(state, { type: 'trick', trick: 'finale' }, now), 'trick');
  assert.deepEqual(f.combo, ['dance', 'spin', 'happy', 'bow']);
});

test('photo mode (level 14)', () => {
  const { state, now } = newGame();
  assert.equal(find(act(state, { type: 'photoTaken' }, now), 'refused').level, 14);
  setLevel(state, 14);
  assert.ok(find(act(state, { type: 'photoTaken' }, now), 'photo'));
});
