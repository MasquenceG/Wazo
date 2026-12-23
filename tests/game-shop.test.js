import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, setLevel, find, local } from './game-helpers.js';
import { createState } from '../src/game/state.js';
import { act, tick, getShop, getStyle, getWalk, getFeeder, getProps, getTreasures, getEligibleVisitors } from '../src/game/store.js';
import { shopPrice } from '../src/game/shop.js';
import { FOOD_BY_ID } from '../src/game/catalog.js';

const priceOf = (shop, id) => shop.tabs.flatMap((t) => t.items).find((i) => i.id === id)?.price;

test('GDD prices and permanent catalogue (3 640 v1.0 + 7 080 v1.1 + birdhouse 2 000)', () => {
  const { state, now } = newGame();
  const shop = getShop(state, now);
  const expected = {
    'item.apple': 5, 'item.sunflower': 6, 'item.raspberry': 8, 'item.suet': 12,
    poppy: 60, sand: 60, ash: 60, sage: 80, cinnamon: 80, plum: 100, charcoal: 100,
    'acc.head.acorn': 120, 'acc.head.straw': 150, 'acc.head.wool': 180, 'acc.head.beret': 220,
    'acc.neck.berries': 100, 'acc.neck.bowtie': 120, 'acc.neck.polka': 160, 'acc.neck.scarf': 180,
    'bg.pond': 250, 'bg.woods': 450, 'bg.meadow': 700, 'perch.log': 150, 'perch.ring': 200,
    // v1.1
    'item.bubbles': 15, 'item.feast': 50, 'seed.sunflower': 40, 'seed.teasel': 50, 'seed.holly': 60, 'seed.elder': 60,
    honey: 150, slate: 150, coral: 180, cocoa: 220, fir: 220, chestnut: 250, bilberry: 250,
    'acc.head.earmuffs': 260, 'acc.head.tophat': 500, 'acc.head.tiara': 600, 'acc.neck.pearls': 320, 'acc.neck.cape': 380,
    'bg.window': 2000, 'perch.teacup': 350, 'perch.cherry': 450, 'special.musicbox': 800, 'special.birdhouse1': 500,
    // v1.3
    'bg.shore': 900, 'bg.mountain': 1500,
  };
  for (const [id, price] of Object.entries(expected)) assert.equal(priceOf(shop, id), price, id);
  for (const id of ['item.seedmix', 'item.cake', 'gold', 'lavender', 'acc.neck.medal', 'acc.head.bow', 'perch.swing', 'bg.orchard', 'frost', 'item.cookie', 'item.crepe', 'special.birdhouse2', 'special.birdhouse3', 'perch.moon', 'acc.head.crown', 'acc.head.catears', 'opal', 'peach']) {
    assert.equal(priceOf(shop, id), undefined, id);
  }
  const permanent = shop.tabs.filter((t) => t.id !== 'treats').flatMap((t) => t.items).reduce((s, i) => s + i.price, 0);
  // 3 520 (v1.0 without the winter swatch) + 7 080 (v1.1) + birdhouse step 1 (the next steps show once the previous one is owned)
  // + the 2 decors of v1.3
  assert.equal(permanent, 3520 + 7080 + 500 + 900 + 1500);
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
  assert.equal(style.colors.length, 42);
  assert.equal(style.colors.filter((c) => c.owned).length, 8);
  assert.equal(style.accessories.length, 30, 'the 2 secret accessories stay hidden until owned');
  assert.equal(getWalk(state).length, 7);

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

test('supplies: bubble bath (qty, +10 fun in the bath), feast in the feeder (rare x2, 30 min)', () => {
  const { state, now } = newGame();
  setLevel(state, 7);
  state.seeds = 1000;
  const b = find(act(state, { type: 'buy', id: 'item.bubbles', qty: 3 }, now), 'bought');
  assert.deepEqual([b.kind, b.qty, b.price], ['supply', 3, 45]);
  assert.equal(state.supplies['item.bubbles'], 3);
  state.needs = { satiety: 50, clean: 20, fun: 50 };
  const bath = find(act(state, { type: 'bath' }, now), 'bath');
  assert.deepEqual([bath.bubbles, bath.bubblesLeft, bath.fun], [true, 2, 10]);
  assert.ok(bath.text.length > 5);
  assert.equal(state.needs.fun, 60);
  // feast
  assert.equal(find(act(state, { type: 'fillFeeder', kind: 'feast' }, now), 'refused').reason, 'noFeast');
  act(state, { type: 'buy', id: 'item.feast', qty: 2 }, now);
  act(state, { type: 'fillFeeder' }, now); // normal fill first
  const feast = find(act(state, { type: 'fillFeeder', kind: 'feast' }, now + 60000), 'feederFilled');
  assert.deepEqual([feast.kind, feast.until, feast.feasts], ['feast', now + 60000 + 30 * 60000, 1]);
  assert.equal(getFeeder(state, now + 120000).kind, 'feast');
  assert.equal(find(act(state, { type: 'fillFeeder' }, now + 120000), 'refused').reason, 'feederFull');
  tick(state, now + 40 * 60000);
  assert.equal(getFeeder(state, now + 40 * 60000).kind, null);
  assert.equal(state.feederKind, 'seed');
});

test('weekly « Semaine des friandises »: treats at -50 % rounded up', () => {
  const { state, now } = newGame();
  setLevel(state, 6);
  state.weekly = { start: '2026-12-10', period: 0, theme: 'treats', progress: 0, done: false, wins: {}, history: [] };
  const apple = FOOD_BY_ID.get('item.apple');
  assert.equal(shopPrice(state, 'food', apple, now), 3); // ceil(5 / 2)
  assert.equal(shopPrice(state, 'food', FOOD_BY_ID.get('item.sunflower'), now), 3);
  const shop = getShop(state, now);
  const entry = shop.tabs[0].items.find((i) => i.id === 'item.suet');
  assert.deepEqual([entry.price, entry.basePrice, entry.discount], [6, 12, true]);
  state.seeds = 100;
  const bought = find(act(state, { type: 'buy', id: 'item.raspberry', qty: 3 }, now), 'bought');
  assert.deepEqual([bought.price, bought.discount], [12, true]);
  // the seed mix stays free, supplies are not treats
  assert.equal(shop.tabs[0].items.find((i) => i.id === 'item.bubbles').price, 15);
  // the next week: full price again
  assert.equal(shopPrice(state, 'food', apple, local(2026, 12, 17, 12)), 5);
});

test('birdhouse in 3 steps (level 15): each step requires the previous one, then tits x2 in the orchard', () => {
  const { state, now } = newGame();
  setLevel(state, 15);
  state.seeds = 5000;
  assert.equal(find(act(state, { type: 'buy', id: 'special.birdhouse2' }, now), 'refused').reason, 'requires');
  const s1 = find(act(state, { type: 'buy', id: 'special.birdhouse1' }, now), 'birdhouse');
  assert.deepEqual([s1.step, s1.done], [1, false]);
  assert.deepEqual(getProps(state).birdhouse, { step: 1, tag: 'planks', pos: { x: 28, y: 206 } });
  const ids = getShop(state, now).tabs[3].items.map((i) => i.id);
  assert.ok(ids.includes('special.birdhouse2') && !ids.includes('special.birdhouse1') && !ids.includes('special.birdhouse3'));
  const weightOf = (id) => getEligibleVisitors(state, local(2027, 1, 10, 12)).find((v) => v.id === id)?.weight;
  const before = weightOf('visitor.greattit');
  act(state, { type: 'buy', id: 'special.birdhouse2' }, now);
  const s3 = find(act(state, { type: 'buy', id: 'special.birdhouse3' }, now), 'birdhouse');
  assert.deepEqual([s3.step, s3.done], [3, true]);
  assert.ok(s3.text.length > 10);
  assert.equal(getProps(state).birdhouse.tag, 'done');
  assert.equal(weightOf('visitor.greattit'), before * 2);
  state.owned.decors.push('bg.woods');
  state.decor = 'bg.woods';
  assert.equal(getProps(state).birdhouse, null, 'only in the orchard');
});

test('treasures shown by the nest (levels 11 and 17), music box prop', () => {
  const { state, now } = newGame();
  state.treasures = ['treasure.pebble', 'treasure.shell', 'treasure.acorn'];
  assert.equal(find(act(state, { type: 'displayTreasure', slot: 1, id: 'treasure.pebble' }, now), 'refused').reason, 'locked');
  setLevel(state, 11);
  assert.equal(find(act(state, { type: 'displayTreasure', slot: 1, id: 'treasure.ammonite' }, now), 'refused').reason, 'notOwned');
  const d = find(act(state, { type: 'displayTreasure', slot: 1, id: 'treasure.pebble' }, now), 'displayChanged');
  assert.deepEqual(d.display, ['treasure.pebble', null]);
  assert.equal(find(act(state, { type: 'displayTreasure', slot: 2, id: 'treasure.shell' }, now), 'refused').level, 17);
  setLevel(state, 17);
  act(state, { type: 'displayTreasure', slot: 2, id: 'treasure.shell' }, now);
  const nest = state.decor === 'bg.orchard' ? { x: 0, y: 0 } : null;
  const props = getProps(state);
  assert.equal(props.display.length, 2);
  assert.equal(props.display[1].pos.x - props.display[0].pos.x, 36);
  assert.ok(nest);
  // moving the treasure of slot 2 into slot 1
  const moved = find(act(state, { type: 'displayTreasure', slot: 1, id: 'treasure.shell' }, now), 'displayChanged');
  assert.deepEqual(moved.display, ['treasure.shell', null]);
  assert.equal(getTreasures(state).items.find((x) => x.id === 'treasure.shell').displayed, true);
  assert.equal(props.musicbox, false);
  state.owned.specials.push('special.musicbox');
  assert.equal(getProps(state).musicbox, true);
});