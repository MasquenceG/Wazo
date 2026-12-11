import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, H, DAY, newGame, find, findAll, types, ctxOf } from './game-helpers.js';
import { act, tick, loadGame, serialize, getToday, getTreasures } from '../src/game/store.js';
import { daysMilestone, drawNest } from '../src/game/days.js';
import { grant } from '../src/game/rewards.js';
import { TREASURES } from '../src/data/items.js';

test('after onboarding: day 1 together, nest empty until tomorrow, 3 wishes', () => {
  const { state } = newGame({ keepQuests: true });
  assert.equal(state.days.count, 1);
  assert.deepEqual(state.days.played, ['2026-12-10']);
  assert.equal(state.daily.nestClaimed, true);
  assert.equal(state.daily.quests.length, 3);
});

test('new day at 4:00: days together +1, milestone of day 2 (30 seeds), visit bonus, nest refilled', () => {
  const { state } = newGame();
  assert.ok(!find(tick(state, local(2026, 12, 11, 3, 59)), 'newDay'));
  const seeds = state.seeds;
  const ev = tick(state, local(2026, 12, 11, 4, 0));
  const nd = find(ev, 'newDay');
  assert.deepEqual([nd.dayKey, nd.prevDayKey, nd.daysTogether], ['2026-12-11', '2026-12-10', 2]);
  const dt = find(ev, 'daysTogether');
  assert.equal(dt.count, 2);
  assert.deepEqual(dt.rewards, [{ kind: 'seeds', amount: 30 }]);
  assert.equal(state.seeds - seeds, 30);
  assert.ok(findAll(ev, 'friendship').some((e) => e.source === 'visit' && e.amount === 5));
  assert.equal(find(ev, 'quests').quests.length, 3);
  assert.equal(getToday(state, local(2026, 12, 11, 4, 1)).nestFull, true);
  const nest = find(act(state, { type: 'claimNest' }, local(2026, 12, 11, 5)), 'nestFind');
  assert.ok(['seeds', 'treasure', 'food'].includes(nest.kind));
  assert.equal(find(act(state, { type: 'claimNest' }, local(2026, 12, 11, 6)), 'refused').reason, 'nestEmpty');
});

test('days together never reset: skipped days are not counted nor punished', () => {
  const { state } = newGame();
  tick(state, local(2026, 12, 11, 9));
  const ev = tick(state, local(2026, 12, 20, 9));
  assert.equal(state.days.count, 3);
  assert.equal(find(ev, 'daysTogether').rewards[0].id, 'acc.head.bow');
  assert.ok(state.owned.acc.includes('acc.head.bow'));
  assert.deepEqual(state.days.played, ['2026-12-10', '2026-12-11', '2026-12-20']);
  tick(state, local(2026, 12, 20, 23));
  assert.equal(state.days.count, 3);
});

test('days together milestones table (v1.1: one milestone every 4-8 days up to 90)', () => {
  const ids = (n) => daysMilestone(n).map((r) => r.id || `${r.kind}:${r.amount ?? r.rarity ?? ''}`);
  assert.deepEqual(ids(2), ['seeds:30']);
  assert.deepEqual(ids(3), ['acc.head.bow']);
  assert.deepEqual(ids(5), ['lavender']);
  assert.deepEqual(ids(7), ['perch.swing']);
  assert.deepEqual(ids(10), ['seeds:80', 'treasure:']);
  assert.deepEqual(ids(14), ['acc.neck.bell']);
  assert.deepEqual(ids(19), ['peach']);
  assert.deepEqual(ids(21), []);
  assert.deepEqual(ids(24), ['lagoon']);
  assert.deepEqual(ids(30), ['acc.head.daisies', 'item.cake']);
  assert.deepEqual(ids(34), ['seeds:50', 'item.bubbles']);
  assert.deepEqual(ids(40), ['blackberry']);
  assert.deepEqual(ids(46), ['item.feast', 'treasure:']);
  assert.deepEqual(ids(53), ['seeds:100', 'treasure:R']);
  assert.deepEqual(ids(60), ['acc.neck.clover', 'item.cake']);
  assert.deepEqual(ids(67), ['seeds:100', 'treasure:R', 'item.bubbles']);
  assert.deepEqual(ids(75), ['seeds:150', 'item.feast']);
  assert.deepEqual(ids(83), ['treasure.snowglobe']);
  assert.deepEqual(ids(90), ['days90', 'acc.neck.locket', 'seeds:150']);
  assert.deepEqual(ids(100), ['aurora', 'seeds:50', 'treasure:']);
  assert.deepEqual(ids(110), ['seeds:50', 'treasure:']);
  assert.deepEqual(ids(365), ['days365', 'seeds:200']);
  assert.deepEqual(ids(35), []);
  assert.deepEqual(ids(1), []);
  // GDD §3.2: never more than 8 days between two milestones up to day 90
  const days = [1, ...Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => daysMilestone(n).length)];
  for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] <= 8, `${days[i - 1]} -> ${days[i]}`);
});
test('daily find: seeded by day (reload-proof), 50/40/10, seeds 10-25', () => {
  const { state } = newGame();
  assert.deepEqual(drawNest(state, '2027-01-05'), drawNest(state, '2027-01-05'));
  const counts = { seeds: 0, treasure: 0, food: 0 };
  const N = 3000;
  for (let i = 0; i < N; i++) {
    const d = new Date(Date.UTC(2027, 0, 1 + i));
    const key = d.toISOString().slice(0, 10);
    const f = drawNest(state, key);
    counts[f.kind] += 1;
    if (f.kind === 'seeds') assert.ok(f.amount >= 10 && f.amount <= 25);
  }
  assert.ok(Math.abs(counts.seeds / N - 0.5) < 0.04, JSON.stringify(counts));
  assert.ok(Math.abs(counts.treasure / N - 0.4) < 0.04, JSON.stringify(counts));
  assert.ok(Math.abs(counts.food / N - 0.1) < 0.03, JSON.stringify(counts));
});

test('treasure rarity 60/30/10, rare 15 from level 6', async () => {
  const { drawTreasure } = await import('../src/game/rewards.js');
  const { mulberry32 } = await import('../src/game/rng.js');
  const rarity = Object.fromEntries(TREASURES.map((x) => [x.id, x.rarity]));
  const { state } = newGame();
  const share = (s) => {
    const rand = mulberry32(5);
    const c = { C: 0, PC: 0, R: 0 };
    for (let i = 0; i < 20000; i++) c[rarity[drawTreasure(s, rand)]] += 1;
    return c.R / 20000;
  };
  assert.ok(Math.abs(share(state) - 0.1) < 0.015);
  state.friendship = 650; // level 6
  assert.ok(Math.abs(share(state) - 15 / 105) < 0.015);
});

test('duplicates: treasure -> +10 seeds, object -> +50 seeds; full collection -> Nacre', () => {
  const { state, now } = newGame();
  const ctx = ctxOf(state, now);
  state.treasures.push('treasure.pebble');
  const seeds = state.seeds;
  const [t] = grant(ctx, [{ kind: 'treasure', id: 'treasure.pebble' }], 'test');
  assert.deepEqual(t, { kind: 'treasure', id: 'treasure.pebble', duplicate: true, seeds: 10 });
  const [a] = grant(ctx, [{ kind: 'acc', id: 'acc.head.fluff' }], 'test');
  assert.equal(a.seeds, 50);
  assert.equal(state.seeds - seeds, 60);
  state.treasures = TREASURES.slice(0, 11).map((x) => x.id);
  const ctx2 = ctxOf(state, now);
  grant(ctx2, [{ kind: 'treasure', id: TREASURES[11].id }], 'test');
  assert.equal(find(ctx2.events, 'collectionComplete').shelf, 1);
  assert.ok(state.owned.colors.includes('pearl'));
  assert.equal(getTreasures(state).shelves[0].complete, true);
  assert.equal(getTreasures(state).complete, false);
});

test('nest find of a treasure already owned gives 10 seeds', () => {
  const { state } = newGame();
  state.treasures = TREASURES.map((x) => x.id);
  let day = null;
  let find0 = null;
  for (let i = 1; i < 60 && !day; i++) {
    const key = new Date(Date.UTC(2026, 11, 10 + i)).toISOString().slice(0, 10);
    const f = drawNest(state, key);
    if (f.kind === 'treasure') {
      day = i;
      find0 = f;
    }
  }
  const now = local(2026, 12, 10 + day, 9);
  tick(state, now);
  const ev = find(act(state, { type: 'claimNest' }, now), 'nestFind');
  assert.equal(ev.kind, 'treasure');
  assert.equal(ev.duplicate, true);
  assert.equal(ev.seeds, 10);
});

test('reunion after >= 48 h: sulk then party, 30 seeds + 1 treasure; welcome banner', () => {
  const { state, now } = newGame();
  const text = serialize(state);
  const short = loadGame(text, now + 47 * H);
  assert.ok(!find(short.events, 'reunion'));
  assert.ok(find(short.events, 'welcome').text.length > 10);
  const long = loadGame(text, now + 3 * DAY);
  const r = find(long.events, 'reunion');
  assert.ok(r);
  assert.equal(r.rewards[0].amount, 30);
  assert.equal(r.rewards[1].kind, 'treasure');
  assert.equal(find(long.events, 'welcome').reunion, true);
  assert.ok(types(long.events).indexOf('reunion') < types(long.events).indexOf('newDay'));
  assert.equal(long.state.days.count, 2);
});

test('welcome text: back, short absence, ambient text with activities', () => {
  const { state, now } = newGame();
  const text = serialize(state);
  assert.equal(find(loadGame(text, now + 60000).events, 'welcome').text, 'Te revoilà !');
  assert.match(find(loadGame(text, now + 2 * H).events, 'welcome').text, /Pépin/);
  assert.match(find(loadGame(text, now + 20 * H).events, 'welcome').text, /^Pendant ton absence, Pépin .+ et .+\.$/);
});

test('welcome greeting follows the hour: no « Bonsoir » at 4 h in the morning', () => {
  const { state } = newGame({ now: local(2026, 12, 10, 10) });
  const text = serialize(state);
  const hello = (h, d = 11) => find(loadGame(text, local(2026, 12, d, h, 30)).events, 'welcome').hello;
  assert.equal(hello(8), 'Bonjour !');
  assert.equal(hello(15), 'Bonjour !');
  assert.equal(hello(20), 'Bonsoir !');
  assert.equal(hello(23), 'Bonsoir !');
  assert.equal(hello(0), 'Coucou, oiseau de nuit !');
  assert.equal(hello(4), 'Coucou, oiseau de nuit !');
  assert.equal(hello(5), 'Bonjour !');
  assert.equal(hello(6), 'Bonjour !');
  assert.equal(find(loadGame(text, local(2026, 12, 11, 4)).events, 'welcome').period, 'night', 'the period itself is unchanged');
});
