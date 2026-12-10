import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, setLevel, find, local } from './game-helpers.js';
import { createState } from '../src/game/state.js';
import { act, tick, getShop, getStyle, getWalk, getFeeder } from '../src/game/store.js';

const priceOf = (shop, id) => shop.tabs.flatMap((t) => t.items).find((i) => i.id === id)?.price;

test('GDD prices and permanent catalogue (~3 500 seeds)', () => {
  const { state, now } = newGame();
  const shop = getShop(state, now);
  const expected = {
    'item.apple': 5, 'item.sunflower': 6, 'item.raspberry': 8, 'item.suet': 12,
    poppy: 60, sand: 60, ash: 60, sage: 80, cinnamon: 80, plum: 100, charcoal: 100,
    'acc.head.acorn': 120, 'acc.head.straw': 150, 'acc.head.wool': 180, 'acc.head.beret': 220,
    'acc.neck.berries': 100, 'acc.neck.bowtie': 120, 'acc.neck.polka': 160, 'acc.neck.scarf': 180,
    'bg.pond': 250, 'bg.woods': 450, 'bg.meadow': 700, 'perch.log': 150, 'perch.ring': 200,
  };
  for (const [id, price] of Object.entries(expected)) assert.equal(priceOf(shop, id), price, id);
  for (const id of ['item.seedmix', 'item.cake', 'gold', 'lavender', 'acc.neck.medal', 'acc.head.bow', 'perch.swing', 'bg.orchard', 'frost', 'item.cookie']) {
    assert.equal(priceOf(shop, id), undefined, id);
  }
  const permanent = shop.tabs.filter((t) => t.id !== 'treats').flatMap((t) => t.items).reduce((s, i) => s + i.price, 0);
  assert.equal(permanent, 3520);
  assert.deepEqual(shop.tabs.map((t) => t.id), ['treats', 'colors', 'accessories', 'decors']);
});

test('the shop opens at level 2; level locks are visible and enforced', () => {
  const s = createState({ now: local(2026, 12, 10, 10), seed: 1 });
  s.phase = 'play';
  s.seeds = 1000;
  const now = local(2026, 12, 10, 10);
  assert.equal(getShop(s, now).open, false);
  assert.deepEqual(find(act(s, { type: 'buy', id: 'item.apple' }, now), 'refused'), { type: 'refused', action: 'buy', reason: 'locked', id: 'item.apple', level: 2 });
  setLevel(s, 2);
  const shop = getShop(s, now);
  const wool = shop.tabs[2].items.find((i) => i.id === 'acc.head.wool');
  assert.deepEqual([wool.locked, wool.level, wool.canBuy], [true, 4, false]);
  assert.equal(find(act(s, { type: 'buy', id: 'acc.head.wool' }, now), 'refused').level, 4);
  assert.equal(find(act(s, { type: 'buy', id: 'bg.pond' }, now), 'refused').level, 3);
  setLevel(s, 3);
  assert.ok(find(act(s, { type: 'buy', id: 'bg.pond' }, now), 'bought'));
  assert.ok(find(act(s, { type: 'setDecor', decor: 'bg.pond' }, now), 'decorChanged'));
  assert.equal(s.decor, 'bg.pond');
});

test('buying: seeds spent, quantities for treats, not enough seeds, already owned', () => {
  const { state, now } = newGame(); // 50 seeds
  const b = find(act(state, { type: 'buy', id: 'item.apple', qty: 3 }, now), 'bought');
  assert.deepEqual([b.qty, b.price, b.seeds], [3, 15, 35]);
  assert.equal(state.foods['item.apple'], 3);
  const r = find(act(state, { type: 'buy', id: 'acc.head.acorn' }, now), 'refused');
  assert.deepEqual([r.reason, r.missing, r.price], ['seeds', 85, 120]);
  state.seeds = 500;
  assert.ok(find(act(state, { type: 'buy', id: 'acc.head.acorn' }, now), 'bought'));
  assert.equal(find(act(state, { type: 'buy', id: 'acc.head.acorn' }, now), 'refused').reason, 'owned');
  assert.equal(find(act(state, { type: 'buy', id: 'item.seedmix' }, now), 'refused').reason, 'notForSale');
  assert.equal(find(act(state, { type: 'buy', id: 'nothing' }, now), 'refused').reason, 'notForSale');
  assert.equal(state.seeds, 380);
});

test('feeding: free seed mix always available, treats consumed, refused when full', () => {
  const { state, now } = newGame();
  state.needs.satiety = 30;
  assert.ok(find(act(state, { type: 'feed', food: 'item.seedmix' }, now), 'feed'));
  assert.equal(state.foods['item.raspberry'], 2);
  act(state, { type: 'feed', food: 'item.raspberry' }, now);
  assert.equal(state.foods['item.raspberry'], 1);
  assert.equal(find(act(state, { type: 'feed', food: 'item.apple' }, now), 'refused').reason, 'noFood');
  state.needs.satiety = 95;
  const r = find(act(state, { type: 'feed', food: 'item.raspberry' }, now), 'refused');
  assert.equal(r.reason, 'full');
  assert.equal(state.foods['item.raspberry'], 1); // given back
});

test('suet gives more fun from December to February; cake gives friendship outside caps', () => {
  const { state, now } = newGame();
  state.bird.favoriteFood = 'item.apple';
  state.foods['item.suet'] = 2;
  state.needs = { satiety: 20, clean: 50, fun: 20 };
  assert.equal(find(act(state, { type: 'feed', food: 'item.suet' }, now), 'feed').fun, 10);
  const june = local(2027, 6, 1, 12);
  tick(state, june);
  state.daily.quests = [];
  state.needs = { satiety: 20, clean: 50, fun: 20 };
  assert.equal(find(act(state, { type: 'feed', food: 'item.suet' }, june), 'feed').fun, 4);
  state.foods['item.cake'] = 1;
  state.needs.satiety = 20;
  state.daily.caps.meal = 3;
  const f0 = state.friendship;
  const cake = find(act(state, { type: 'feed', food: 'item.cake' }, june), 'feed');
  assert.equal(cake.friendship, 20);
  assert.equal(state.friendship - f0, 20);
});

test('favorite food: "il rêve d\'autre chose" once for another treat, then discovery', () => {
  const { state, now } = newGame();
  state.bird.favoriteFood = 'item.suet';
  state.foods = { 'item.apple': 2, 'item.suet': 1 };
  state.needs.satiety = 20;
  const e1 = act(state, { type: 'feed', food: 'item.apple' }, now);
  assert.equal(find(e1, 'notFavorite').text, "Il aime bien… mais il rêve d'autre chose.");
  assert.ok(!find(act(state, { type: 'feed', food: 'item.apple' }, now), 'notFavorite'));
  state.needs.satiety = 20;
  const e3 = act(state, { type: 'feed', food: 'item.suet' }, now);
  assert.match(find(e3, 'favoriteFood').text, /Boule de graisse/);
});

test('style: colors (workshop level 2), accessories, perches', () => {
  const { state, now } = newGame();
  assert.ok(find(act(state, { type: 'setColor', zone: 'body', color: 'night' }, now), 'colorChanged'));
  assert.equal(state.bird.palette.body, 'night');
  assert.equal(find(act(state, { type: 'setColor', zone: 'body', color: 'gold' }, now), 'refused').reason, 'notOwned');
  assert.equal(find(act(state, { type: 'setColor', zone: 'tail', color: 'night' }, now), 'refused').reason, 'unknown');
  const off = find(act(state, { type: 'equip', slot: 'head', id: null }, now), 'equipped');
  assert.deepEqual([off.slot, off.id, off.prev], ['head', null, 'acc.head.fluff']);
  assert.equal(find(act(state, { type: 'equip', id: 'acc.neck.scarf' }, now), 'refused').reason, 'notOwned');
  assert.ok(find(act(state, { type: 'equip', id: 'acc.head.fluff' }, now), 'equipped'));
  assert.equal(find(act(state, { type: 'setPerch', perch: 'perch.log' }, now), 'refused').reason, 'notOwned');
  state.owned.perches.push('perch.log');
  assert.ok(find(act(state, { type: 'setPerch', perch: 'perch.log' }, now), 'perchChanged'));
  const style = getStyle(state);
  assert.equal(style.colors.length, 21);
  assert.equal(style.colors.filter((c) => c.owned).length, 8);
  assert.equal(style.accessories.length, 18);
  assert.equal(getWalk(state).length, 4);

  const s = createState({ now, seed: 2 });
  s.phase = 'play';
  assert.equal(find(act(s, { type: 'setColor', zone: 'body', color: 'night' }, now), 'refused').level, 2);
});

test('feeder: level 3, 20 seeds, 30 min, refused while full, empties by itself', () => {
  const { state, now } = newGame();
  assert.equal(find(act(state, { type: 'fillFeeder' }, now), 'refused').reason, 'locked');
  setLevel(state, 3);
  const f = find(act(state, { type: 'fillFeeder' }, now), 'feederFilled');
  assert.equal(f.until, now + 30 * 60000);
  assert.equal(state.seeds, 30);
  assert.equal(getFeeder(state, now + 60000).remainingMin, 29);
  assert.equal(find(act(state, { type: 'fillFeeder' }, now + 60000), 'refused').reason, 'feederFull');
  assert.ok(find(tick(state, now + 31 * 60000), 'feederEmpty'));
  assert.equal(getFeeder(state, now + 31 * 60000).active, false);
  state.seeds = 5;
  assert.equal(find(act(state, { type: 'fillFeeder' }, now + 32 * 60000), 'refused').reason, 'seeds');
});
