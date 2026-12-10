import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, H, DAY, newGame, setNeeds, find, types } from './game-helpers.js';
import { createState } from '../src/game/state.js';
import { applyElapsed, getNeedBubble } from '../src/game/needs.js';
import { getMood, moodOf } from '../src/game/mood.js';
import { act, tick, loadGame, serialize } from '../src/game/store.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('day decay per hour, night factor x0.25', () => {
  const s = createState({ now: 0, seed: 1 });
  setNeeds(s, 100, 100, 100);
  applyElapsed(s, local(2026, 12, 10, 10), local(2026, 12, 10, 11)); // day
  close(s.needs.satiety, 97);
  close(s.needs.clean, 98);
  close(s.needs.fun, 96.5);
  setNeeds(s, 100, 100, 100);
  applyElapsed(s, local(2026, 12, 10, 23), local(2026, 12, 11, 0)); // night
  close(s.needs.satiety, 99.25);
  close(s.needs.clean, 99.5);
  close(s.needs.fun, 99.125);
});

test('24 h of absence (15 h day + 9 h night) from full gauges: 48 / 65 / 40 (GDD §4.1)', () => {
  const s = createState({ now: 0, seed: 1 });
  setNeeds(s, 100, 100, 100);
  const from = local(2026, 12, 10, 7);
  applyElapsed(s, from, from + DAY);
  close(s.needs.satiety, 48.25);
  close(s.needs.clean, 65.5);
  close(s.needs.fun, 39.625);
});

test('DST night (spring forward): the night lasts 8 real hours, decay follows real time', () => {
  const s = createState({ now: 0, seed: 1 });
  setNeeds(s, 100, 100, 100);
  const from = local(2026, 3, 28, 7);
  const to = local(2026, 3, 29, 7);
  assert.equal(to - from, 23 * H);
  applyElapsed(s, from, to);
  close(s.needs.satiety, 100 - 3 * 15 - 0.75 * 8);
  close(s.needs.clean, 100 - 2 * 15 - 0.5 * 8);
});

test('floor 20: no gauge goes lower, even after months; simulation capped at 14 days', () => {
  const s = createState({ now: 0, seed: 1 });
  setNeeds(s, 100, 100, 100);
  const simulated = applyElapsed(s, local(2026, 1, 1), local(2026, 6, 1));
  assert.equal(simulated, 14 * DAY);
  assert.deepEqual(s.needs, { satiety: 20, clean: 20, fun: 20 });
});

test('in-game ticks every 10 s give the same result as the offline simulation', () => {
  const { state, now } = newGame({ now: local(2026, 12, 10, 21) });
  setNeeds(state, 90, 90, 90);
  const ref = createState({ now: 0, seed: 1 });
  setNeeds(ref, 90, 90, 90);
  const end = now + 3 * H; // crosses 22 h (night)
  for (let t = now + 10000; t <= end; t += 10000) tick(state, t);
  applyElapsed(ref, now, end);
  for (const k of ['satiety', 'clean', 'fun']) close(state.needs[k], ref.needs[k], 1e-6);
});

test('offline on load: 24 h, 14 days, clock set back', () => {
  const { state, now } = newGame({ now: local(2026, 12, 10, 7) });
  setNeeds(state, 100, 100, 100);
  const text = serialize(state);

  const a = loadGame(text, now + DAY).state;
  close(a.needs.satiety, 48.25);
  close(a.needs.fun, 39.625);

  const b = loadGame(text, now + 60 * DAY).state;
  assert.deepEqual(b.needs, { satiety: 20, clean: 20, fun: 20 });

  const back = loadGame(text, now - 5 * H);
  assert.deepEqual(back.state.needs, { satiety: 100, clean: 100, fun: 100 });
  assert.equal(back.state.lastTick, now - 5 * H);
  assert.ok(find(back.events, 'clockBack'));
  assert.ok(!find(back.events, 'reunion'));
});

test('tick with a clock set back: no decay, lastTick = now', () => {
  const { state, now } = newGame();
  const before = { ...state.needs };
  const ev = tick(state, now - H);
  assert.deepEqual(state.needs, before);
  assert.equal(state.lastTick, now - H);
  assert.ok(types(ev).includes('clockBack'));
});

test('gauges are clamped to 100 and 20', () => {
  const { state, now } = newGame();
  setNeeds(state, 90, 50, 98);
  act(state, { type: 'feed', food: 'item.seedmix' }, now);
  assert.equal(state.needs.satiety, 100);
  act(state, { type: 'whistle' }, now);
  assert.equal(state.needs.fun, 100);
  setNeeds(state, 22, 50, 50);
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 30 } }, now);
  assert.equal(state.needs.satiety, 20);
});

test('need bubble: lowest gauge under 40, every 25 s (15 s if grumpy or sulky)', () => {
  const s = createState({ now: 0, seed: 1 });
  setNeeds(s, 30, 90, 35);
  assert.equal(getNeedBubble(s, getMood(s).id).need, 'satiety');
  assert.equal(getNeedBubble(s, 'content').everySec, 25);
  assert.equal(getNeedBubble(s, 'grumpy').everySec, 15);
  setNeeds(s, 60, 60, 60);
  assert.equal(getNeedBubble(s, 'content'), null);
});

test('mood thresholds and Radiant friendship bonus', () => {
  assert.equal(moodOf(75), 'radiant');
  assert.equal(moodOf(74.9), 'content');
  assert.equal(moodOf(50), 'content');
  assert.equal(moodOf(49.9), 'grumpy');
  assert.equal(moodOf(30), 'grumpy');
  assert.equal(moodOf(29.9), 'sulky');

  const { state, now } = newGame();
  setNeeds(state, 90, 90, 90);
  const f0 = state.friendship;
  act(state, { type: 'pet' }, now);
  close(state.friendship - f0, 1.2);
  setNeeds(state, 60, 60, 60);
  const f1 = state.friendship;
  act(state, { type: 'pet' }, now);
  close(state.friendship - f1, 1);
});

test('Sulky: interactions still work, the first one reconciles, once per sulk', () => {
  const { state, now } = newGame();
  setNeeds(state, 25, 25, 25);
  const e1 = act(state, { type: 'pet' }, now);
  assert.ok(find(e1, 'reconcile'));
  assert.ok(find(e1, 'pet'));
  assert.ok(find(e1, 'friendship'));
  const e2 = act(state, { type: 'pet' }, now);
  assert.ok(!find(e2, 'reconcile'));
  setNeeds(state, 60, 60, 60);
  tick(state, now + 1000);
  setNeeds(state, 25, 25, 25);
  assert.ok(find(act(state, { type: 'whistle' }, now + 2000), 'reconcile'));
});

test('moodChanged event on a category change', () => {
  const { state, now } = newGame();
  setNeeds(state, 74, 75, 75); // avg 74.67 content
  const ev = act(state, { type: 'pet' }, now); // fun 77 -> avg 75.33
  const mc = find(ev, 'moodChanged');
  assert.deepEqual({ from: mc.from, to: mc.to }, { from: 'content', to: 'radiant' });
});
