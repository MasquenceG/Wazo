import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, H, DAY, newGame, find, findAll, setNeeds } from './game-helpers.js';
import { act, loadGame, serialize, SaveError, getQuests } from '../src/game/store.js';
import { MIGRATIONS, migrate, parseSave } from '../src/game/save.js';
import { SAVE_VERSION } from '../src/game/state.js';

test('round trip: serialize -> loadGame gives the same state', () => {
  const { state, now } = newGame({ keepQuests: true });
  act(state, { type: 'pet' }, now);
  act(state, { type: 'buy', id: 'item.apple', qty: 2 }, now);
  act(state, { type: 'observe', species: 'visitor.robin' }, now);
  const text = serialize(state);
  const data = JSON.parse(text);
  assert.equal(data.version, 3);
  assert.equal(data.game, 'wazo');
  assert.ok(!('pendingMigration' in data));
  const { state: loaded, events } = loadGame(text, now);
  assert.deepEqual(JSON.parse(serialize(loaded)), data);
  assert.ok(find(events, 'welcome'));
  assert.deepEqual(getQuests(loaded), getQuests(state));
});

test('invalid imports throw a clear SaveError and never touch the current game', () => {
  const { state, now } = newGame();
  const before = serialize(state);
  const cases = [
    ['', 'empty'],
    ['   ', 'empty'],
    ['{oops', 'json'],
    ['[]', 'notWazo'],
    ['{"version":1,"seed":1}', 'notWazo'],
    [JSON.stringify({ ...JSON.parse(before), version: 99 }), 'tooNew'],
    [JSON.stringify({ ...JSON.parse(before), version: 0 }), 'notWazo'],
    [JSON.stringify({ ...JSON.parse(before), seed: 'abc' }), 'invalid'],
    [JSON.stringify({ ...JSON.parse(before), needs: { satiety: 50 } }), 'invalid'],
    [JSON.stringify({ ...JSON.parse(before), phase: 'flying' }), 'invalid'],
  ];
  for (const [text, code] of cases) {
    assert.throws(
      () => loadGame(text, now),
      (err) => err instanceof SaveError && err.code === code && typeof err.message === 'string' && err.message.length > 10,
      code,
    );
  }
  assert.throws(() => loadGame(null, now), SaveError);
  assert.match(new SaveError('invalid', 'needs.fun').message, /\(needs\.fun\)/);
  assert.equal(serialize(state), before);
});

test('migrations: chain v1 -> v2, applied in order, missing step = error', () => {
  assert.equal(MIGRATIONS.length, SAVE_VERSION - 1);
  const steps = [
    (s) => ({ ...s, a: 1 }),
    (s) => {
      s.b = s.a + 1;
      return s;
    },
  ];
  const out = migrate({ version: 1 }, steps, 3);
  assert.deepEqual(out, { version: 3, a: 1, b: 2 });
  assert.throws(() => migrate({ version: 1 }, [], 2), SaveError);
});

test('missing fields of an older save are filled with defaults', () => {
  const { state, now } = newGame();
  const data = JSON.parse(serialize(state));
  delete data.records;
  delete data.settings;
  delete data.flags;
  delete data.daily.caps;
  const loaded = parseSave(JSON.stringify(data));
  assert.deepEqual(loaded.records, { berries: 0, echo: 0, hide: 0, berriesHard: 0, echoHard: 0, hideHard: 0, pairs: 0, pairsHard: 0, quiz: 0, cozy: 0, voyage: 0 });
  assert.deepEqual(loaded.settings, { sfx: 0.7, ambience: 0.3, music: 0.25, vibrate: true });
  assert.equal(loaded.flags.v11Intro, true);
  assert.deepEqual(loaded.daily.caps, {});
  assert.equal(loaded.daily.dayKey, state.daily.dayKey);
  assert.ok(now > 0);
});

test('loadGame on a new day: offline needs, new wishes, days together, nest, events', () => {
  const { state, now } = newGame({ now: local(2026, 12, 14, 20) });
  setNeeds(state, 100, 100, 100);
  const text = serialize(state);
  const { state: s, events } = loadGame(text, local(2026, 12, 15, 9));
  assert.ok(s.needs.satiety < 100);
  assert.ok(find(events, 'newDay'));
  assert.equal(s.days.count, 2);
  assert.equal(s.daily.quests.length, 3);
  assert.equal(s.daily.nestClaimed, false);
  assert.equal(find(events, 'eventStart').id, 'winter');
  // reloading the same day: same wishes, no second new day, no second popup
  const again = loadGame(serialize(s), local(2026, 12, 15, 10));
  assert.deepEqual(again.state.daily.quests, s.daily.quests);
  assert.ok(!find(again.events, 'newDay'));
  assert.ok(!find(again.events, 'eventStart'));
  assert.equal(again.state.days.count, 2);
});

test('a clock set back a day does not start a new day nor give rewards twice', () => {
  const { state } = newGame({ now: local(2026, 12, 11, 10) });
  const text = serialize(state);
  const { state: s, events } = loadGame(text, local(2026, 12, 10, 10));
  assert.ok(find(events, 'clockBack'));
  assert.ok(!find(events, 'newDay'));
  assert.equal(s.daily.dayKey, '2026-12-11');
  assert.equal(s.days.count, 1);
  const back = loadGame(serialize(s), local(2026, 12, 11, 12));
  assert.ok(!find(back.events, 'newDay'));
  assert.ok(back.state.lastTick === local(2026, 12, 11, 12));
  assert.ok(2 * H < DAY);
});

/** A v1.0 save as written by Wazo 1.0 (shape of src/game/state.js at v1.0), 25 days together, level 10 + 3 letters. */
function v1Save(over = {}) {
  const at = local(2027, 1, 20, 21);
  return {
    game: 'wazo',
    version: 1,
    seed: 4242,
    rngState: 123456789,
    createdAt: local(2026, 12, 20, 18),
    hatchedAt: local(2026, 12, 20, 18),
    phase: 'play',
    bird: {
      name: 'Noisette',
      pronoun: 'elle',
      robe: 'tit',
      palette: { body: 'moss', wing: 'forgetmenot', belly: 'buttercup', accent: 'lavender' },
      equip: { head: 'acc.head.bow', neck: 'acc.neck.bell' },
      favoriteFood: 'item.apple',
      favoriteKnown: true,
      molted: true,
    },
    needs: { satiety: 70, clean: 60, fun: 80 },
    lastTick: at,
    friendship: 2700,
    lettersSent: 3,
    seeds: 640,
    foods: { 'item.seedmix': 5, 'item.apple': 2 },
    owned: {
      colors: ['hazel', 'apricot', 'buttercup', 'moss', 'forgetmenot', 'night', 'snow', 'candy', 'lavender', 'lagoon', 'gold', 'poppy'],
      acc: ['acc.head.fluff', 'acc.head.bow', 'acc.neck.bell', 'acc.neck.medal', 'acc.head.acorn'],
      decors: ['bg.orchard', 'bg.pond', 'bg.woods'],
      perches: ['perch.branch', 'perch.swing', 'perch.log'],
      feeder: true,
    },
    decor: 'bg.pond',
    perch: 'perch.swing',
    carnet: { 'visitor.robin': { count: 5, firstSeen: local(2026, 12, 21), lastSeen: local(2027, 1, 19) } },
    treasures: ['treasure.pebble', 'treasure.acorn', 'treasure.shell'],
    days: { count: 25, lastDayKey: '2027-01-20', played: ['2027-01-20'] },
    daily: { dayKey: '2027-01-20', quests: [], questBonus: 'claimed', caps: { pet: 15 }, fullGames: 2, nestClaimed: true },
    records: { berries: 88, echo: 9, hide: 7 },
    feederUntil: 0,
    events: {},
    eventsSeen: {},
    milestones: ['species5', 'species10', 'daySpecies'],
    letters: [0, 1, 2].map((index) => ({ kind: 'friendship', index, at })),
    titles: ['ornithologist'],
    certificateAt: local(2027, 1, 12),
    feather: { catches: 0 },
    flags: { notFavoriteHint: true, reconciled: false, swallowGuarantee: null },
    settings: { sfx: 0.5, ambience: 0.3, vibrate: false },
    ...over,
  };
}

test('migration v1 -> v2 of a real v1.0 save: never lower a level, letters kept, days catch-up, daySpecies -> species15', () => {
  const s = parseSave(JSON.stringify(v1Save()));
  assert.equal(s.version, 3);
  assert.equal(s.friendship, 2700); // v1 level 10 (1900) -> v1.1 level 11 (2550)
  assert.equal(s.lettersBase, 3);
  assert.equal(s.lettersSent, 3);
  assert.ok(s.owned.colors.includes('peach'), 'day 19 swatch caught up');
  assert.ok(!s.owned.colors.includes('blackberry'), 'day 40 not reached');
  assert.deepEqual(s.pendingMigration, { from: 1, oldLevel: 10, newLevel: 11, caughtUp: [{ kind: 'color', id: 'peach', duplicate: false }] });
  assert.deepEqual(s.milestones, ['species5', 'species10', 'species15']);
  assert.equal(s.flags.v11Intro, false);
  assert.deepEqual(s.records, { berries: 88, echo: 9, hide: 7, berriesHard: 0, echoHard: 0, hideHard: 0, pairs: 0, pairsHard: 0, quiz: 0, cozy: 0, voyage: 0 });
  assert.deepEqual(s.settings, { sfx: 0.5, ambience: 0.3, music: 0.25, vibrate: false });
  assert.deepEqual(s.planter, { plant: null, stage: 0, wateredOn: null });
  assert.deepEqual(s.display, [null, null]);
  // bird book: per-decor tracking caught up with the owned decors where the species lives
  assert.deepEqual(s.carnet['visitor.robin'].decors, ['bg.orchard', 'bg.woods']);
  assert.equal(s.carnet['visitor.robin'].count, 5);
  // a low level is raised to the new threshold, never lowered
  const low = parseSave(JSON.stringify(v1Save({ friendship: 130 })));
  assert.equal(low.friendship, 150);
  assert.deepEqual([low.pendingMigration.oldLevel, low.pendingMigration.newLevel], [3, 3]);
  const mid = parseSave(JSON.stringify(v1Save({ friendship: 1600 }))); // v1 level 9 (1500) -> v1.1 1650 = level 9
  assert.equal(mid.friendship, 1650);
});

test('loadGame of a v1.0 save: "Du nouveau !" first, level popups replayed, weekly started, then saved as v2', () => {
  const now = local(2027, 1, 21, 9);
  const { state, events } = loadGame(JSON.stringify(v1Save()), now);
  const typesOf = events.map((e) => e.type);
  assert.equal(typesOf[0], 'v11Intro');
  const intro = events[0];
  assert.ok(intro.title && intro.text.length > 20);
  assert.deepEqual(intro.rewards, [{ kind: 'color', id: 'peach', duplicate: false }]);
  const lvl = find(events, 'levelUp');
  assert.equal(lvl.level, 11);
  assert.ok(typesOf.indexOf('levelUp') < typesOf.indexOf('welcome'));
  const letter = find(events, 'letter');
  assert.deepEqual([letter.letterKind, letter.level], ['level', 11]);
  assert.equal(state.weekly.start, '2027-01-21');
  assert.ok(find(events, 'weeklyStart'));
  assert.equal(state.flags.v11Intro, true);
  assert.ok(!('pendingMigration' in state));
  assert.ok(state.owned.colors.includes('peach'));
  assert.equal(state.bird.name, 'Noisette');
  // the next friendship letter comes after level 20, not right away
  assert.equal(findAll(events, 'letter').filter((l) => l.letterKind === 'friendship').length, 0);
  const saved = JSON.parse(serialize(state));
  assert.equal(saved.version, 3);
  const again = loadGame(serialize(state), now + H);
  assert.ok(!find(again.events, 'v11Intro'));
  assert.ok(!find(again.events, 'levelUp'));
});

test('a v1.0 save still in the onboarding is migrated silently', () => {
  const { state, events } = loadGame(JSON.stringify(v1Save({ phase: 'name', friendship: 0, days: { count: 0, lastDayKey: null, played: [] } })), local(2027, 1, 21, 9));
  assert.ok(!find(events, 'v11Intro'));
  assert.ok(!find(events, 'levelUp'));
  assert.equal(state.flags.v11Intro, true);
});