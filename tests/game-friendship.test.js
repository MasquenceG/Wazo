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

test('levels 1-20 on cumulated thresholds (v1.1)', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(39), 1);
  assert.equal(levelFor(40), 2);
  assert.equal(levelFor(149.9), 2);
  assert.equal(levelFor(150), 3);
  assert.equal(levelFor(2049), 9);
  assert.equal(levelFor(2050), 10);
  assert.equal(levelFor(2550), 11);
  assert.equal(levelFor(8649), 19);
  assert.equal(levelFor(8650), 20);
  assert.equal(levelFor(1e6), 20);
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
  state.friendship = 149;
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

test('multi-level jump to 10: every level emitted, medal + gold + certificate, weekly starts at 6', () => {
  const { state, now } = newGame();
  const ctx = ctxOf(state, now);
  addFriendshipPoints(ctx, 2010, 'test'); // 40 -> 2050
  assert.deepEqual(findAll(ctx.events, 'levelUp').map((e) => e.level), [3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(state.owned.acc.includes('acc.neck.medal'));
  assert.ok(state.owned.colors.includes('gold'));
  assert.equal(state.certificateAt, now);
  assert.ok(find(ctx.events, 'certificate'));
  assert.equal(findAll(ctx.events, 'letter').length, 0);
  assert.equal(getLevel(state), 10);
  assert.ok(find(ctx.events, 'weeklyStart'), 'weekly challenge starts with level 6');
  assert.equal(state.weekly.start, '2026-12-10');
  // "Nouveautés en boutique": only on levels with a new shop item (not level 2, the shop itself)
  const shopNew = Object.fromEntries(findAll(ctx.events, 'levelUp').map((e) => [e.level, e.shopNew]));
  assert.equal(shopNew[3], true);
  assert.equal(shopNew[4], true); // bubble bath
});

test('levels 11-20: a letter with every level, then a friendship letter every 500 points', () => {
  const { state, now } = newGame();
  setLevel(state, 10);
  state.lettersSent = 3; // v1.0 letters (lettersBase from the migration)
  state.lettersBase = 3;
  const ctx = ctxOf(state, now);
  addFriendshipPoints(ctx, 8650 - 2050, 'test');
  assert.deepEqual(findAll(ctx.events, 'levelUp').map((e) => e.level), [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  const letters = findAll(ctx.events, 'letter');
  assert.deepEqual(letters.map((l) => [l.letterKind, l.level]), Array.from({ length: 10 }, (_, i) => ['level', 11 + i]));
  for (const l of letters) assert.ok(l.title && l.text.length > 40, l.level);
  // the letter comes right after its levelUp
  const order = ctx.events.filter((e) => e.type === 'levelUp' || e.type === 'letter').map((e) => e.type);
  assert.deepEqual(order.slice(0, 4), ['levelUp', 'letter', 'levelUp', 'letter']);
  assert.ok(state.owned.acc.includes('acc.head.crown'));
  assert.ok(state.titles.includes('inseparable'));
  assert.ok(find(ctx.events, 'levelUp') && findAll(ctx.events, 'levelUp').at(-1).labels.length === 1);
  assert.equal(state.lettersSent, 3);

  const ctx2 = ctxOf(state, now);
  addFriendshipPoints(ctx2, 499, 'test');
  assert.equal(findAll(ctx2.events, 'letter').length, 0);
  addFriendshipPoints(ctx2, 1, 'test'); // 9150 = 8650 + 500
  const letter = find(ctx2.events, 'letter');
  assert.equal(letter.letterKind, 'friendship');
  assert.equal(state.lettersSent, 4);
  assert.ok(letter.rewards.some((r) => r.kind === 'seeds' && r.amount === 40));
  assert.ok(letter.rewards.some((r) => r.kind === 'treasure'));
  const ctx3 = ctxOf(state, now);
  addFriendshipPoints(ctx3, 1000, 'test'); // 10150 -> 2 more letters
  assert.equal(findAll(ctx3.events, 'letter').length, 2);
});

test('level progress bar (and progress towards the next letter after level 20)', () => {
  const { state } = newGame();
  state.friendship = 95;
  const p = getLevelProgress(state);
  assert.deepEqual([p.level, p.from, p.to, p.ratio, p.max], [2, 40, 150, 0.5, false]);
  setLevel(state, 20);
  state.friendship = 8900;
  const q = getLevelProgress(state);
  assert.deepEqual([q.level, q.from, q.to, q.ratio, q.max, q.toNext], [20, 8650, 9150, 0.5, true, 250]);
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
