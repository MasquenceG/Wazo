import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, DAY, newGame, setNeeds, setLevel, find, findAll, ctxOf } from './game-helpers.js';
import { act, tick, getLevel, getLevelProgress, isUnlocked } from '../src/game/store.js';
import { levelFor, addFriendshipPoints } from '../src/game/friendship.js';

const gainOf = (state, now, action, times = 1) => {
  const before = state.friendship;
  for (let i = 0; i < times; i++) act(state, action, now);
  return Math.round((state.friendship - before) * 10) / 10;
};

test('levels 1-10 on cumulated thresholds', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(39), 1);
  assert.equal(levelFor(40), 2);
  assert.equal(levelFor(119.9), 2);
  assert.equal(levelFor(120), 3);
  assert.equal(levelFor(1899), 9);
  assert.equal(levelFor(1900), 10);
  assert.equal(levelFor(1e6), 10);
});

test('daily caps: pets 15, meals 3, bath 1, whistle 5, feather 2', () => {
  const { state, now } = newGame();
  setNeeds(state, 50, 50, 20); // never Radiant during the test
  const petEvents = [];
  const before = state.friendship;
  for (let i = 0; i < 16; i++) petEvents.push(...act(state, { type: 'pet' }, now));
  assert.equal(Math.round((state.friendship - before) * 10) / 10, 15);
  assert.equal(findAll(petEvents, 'capReached').length, 1);

  setNeeds(state, 20, 50, 50);
  assert.equal(gainOf(state, now, { type: 'feed', food: 'item.seedmix' }, 4), 9);
  setNeeds(state, 50, 20, 50);
  assert.equal(gainOf(state, now, { type: 'bath' }, 2), 8);
  setNeeds(state, 50, 50, 20);
  assert.equal(gainOf(state, now, { type: 'whistle' }, 6), 10);
  setNeeds(state, 50, 50, 20);
  let feather = 0;
  for (let i = 0; i < 3; i++) {
    act(state, { type: 'featherCatch' }, now);
    feather += gainOf(state, now, { type: 'featherEnd' });
  }
  assert.equal(feather, 6);
});

test('caps reset on the next game day (first visit +5)', () => {
  const { state, now } = newGame();
  setNeeds(state, 50, 50, 20);
  for (let i = 0; i < 15; i++) act(state, { type: 'pet' }, now);
  assert.equal(gainOf(state, now, { type: 'pet' }), 0);
  const next = local(2026, 12, 11, 9);
  const ev = tick(state, next);
  const visit = findAll(ev, 'friendship').find((e) => e.source === 'visit');
  assert.equal(visit.amount, 5);
  setNeeds(state, 50, 50, 20);
  assert.equal(gainOf(state, next, { type: 'pet' }), 1);
});

test('Radiant x1.2 on care, favorite food x2 (friendship and fun)', () => {
  const { state, now } = newGame();
  setNeeds(state, 80, 90, 90);
  assert.equal(gainOf(state, now, { type: 'feed', food: 'item.seedmix' }), 3.6);
  const fav = state.bird.favoriteFood;
  state.foods[fav] = 1;
  setNeeds(state, 50, 50, 50); // content
  const ev = act(state, { type: 'feed', food: fav }, now);
  const feed = find(ev, 'feed');
  assert.equal(feed.favorite, true);
  assert.equal(feed.friendship, 6);
  assert.ok(find(ev, 'favoriteFood').discovered);
  assert.equal(state.bird.favoriteKnown, true);
});

test('level up: unlocks, molt at level 3 (fluff flies away, kept as souvenir), feeder', () => {
  const { state, now } = newGame();
  assert.equal(state.bird.equip.head, 'acc.head.fluff');
  state.friendship = 119;
  const ctx = ctxOf(state, now);
  addFriendshipPoints(ctx, 1, 'test');
  const lvl = find(ctx.events, 'levelUp');
  assert.equal(lvl.level, 3);
  assert.deepEqual(lvl.unlocks, ['molt', 'minigame.echo', 'decor.bg.pond', 'feeder']);
  assert.equal(lvl.labels.length, 4);
  assert.ok(lvl.rewards.some((r) => r.kind === 'feeder'));
  const molt = find(ctx.events, 'molt');
  assert.equal(molt.fluffFlew, true);
  assert.equal(state.bird.equip.head, null);
  assert.equal(state.bird.molted, true);
  assert.ok(state.owned.acc.includes('acc.head.fluff'));
  assert.equal(state.owned.feeder, true);
  assert.ok(isUnlocked(state, 'minigame.echo'));
  assert.ok(!isUnlocked(state, 'minigame.hide'));
  assert.ok(!isUnlocked(state, 'nope'));
});

test('multi-level jump to 10: every level emitted, medal + gold + certificate, then letters every 250', () => {
  const { state, now } = newGame();
  const ctx = ctxOf(state, now);
  addFriendshipPoints(ctx, 2000, 'test'); // 40 -> 2040
  assert.deepEqual(findAll(ctx.events, 'levelUp').map((e) => e.level), [3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(state.owned.acc.includes('acc.neck.medal'));
  assert.ok(state.owned.colors.includes('gold'));
  assert.equal(state.certificateAt, now);
  assert.ok(find(ctx.events, 'certificate'));
  assert.equal(findAll(ctx.events, 'letter').length, 0);
  assert.equal(getLevel(state), 10);

  const seeds = state.seeds;
  const ctx2 = ctxOf(state, now);
  addFriendshipPoints(ctx2, 110, 'test'); // 2150 = 1900 + 250
  const letter = find(ctx2.events, 'letter');
  assert.ok(letter && letter.text.length > 20);
  assert.equal(letter.index, 0);
  assert.equal(state.lettersSent, 1);
  assert.ok(letter.rewards.some((r) => r.kind === 'seeds' && r.amount === 40));
  assert.ok(letter.rewards.some((r) => r.kind === 'treasure'));
  assert.ok(state.seeds >= seeds + 40);
  const ctx3 = ctxOf(state, now);
  addFriendshipPoints(ctx3, 500, 'test'); // 2650 -> letters 2 and 3
  assert.deepEqual(findAll(ctx3.events, 'letter').map((e) => e.index), [1, 2]);
});

test('level progress bar (and progress towards the next letter after level 10)', () => {
  const { state } = newGame();
  state.friendship = 80;
  const p = getLevelProgress(state);
  assert.deepEqual([p.level, p.from, p.to, p.ratio, p.max], [2, 40, 120, 0.5, false]);
  setLevel(state, 10);
  state.friendship = 2025;
  const q = getLevelProgress(state);
  assert.deepEqual([q.level, q.from, q.to, q.ratio, q.max, q.toNext], [10, 1900, 2150, 0.5, true, 125]);
});

test('unlock-gated actions: tricks and cuddle', () => {
  const { state, now } = newGame();
  assert.equal(find(act(state, { type: 'trick', trick: 'dance' }, now), 'refused').level, 4);
  setLevel(state, 4);
  assert.ok(find(act(state, { type: 'trick', trick: 'dance' }, now), 'trick'));
  assert.equal(find(act(state, { type: 'trick', trick: 'spin' }, now), 'refused').reason, 'locked');
  assert.equal(find(act(state, { type: 'cuddle', seconds: 5 }, now), 'refused').level, 9);
  setLevel(state, 9);
  setNeeds(state, 50, 50, 50);
  assert.equal(find(act(state, { type: 'cuddle', seconds: 25 }, now), 'cuddle').fun, 10);
});

test('daily friendship of a regular player stays around the GDD budget (~103 + Radiant)', () => {
  const { state, now } = newGame();
  const day = local(2026, 12, 11, 9);
  tick(state, day);
  const start = state.friendship;
  setNeeds(state, 30, 30, 30);
  for (let i = 0; i < 20; i++) act(state, { type: 'pet' }, day);
  for (let i = 0; i < 4; i++) act(state, { type: 'feed', food: 'item.seedmix' }, day);
  act(state, { type: 'bath' }, day);
  for (let i = 0; i < 6; i++) act(state, { type: 'whistle' }, day);
  for (let i = 0; i < 3; i++) act(state, { type: 'featherEnd' }, day);
  for (let i = 0; i < 6; i++) act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 40 } }, day);
  const gained = state.friendship - start;
  assert.ok(gained >= 5 + 15 + 9 + 8 + 10 + 6 + 20 && gained <= 103 + 15, `gained ${gained}`);
  assert.ok(day - now < 2 * DAY);
});
