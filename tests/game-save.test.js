import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, H, DAY, newGame, find, setNeeds } from './game-helpers.js';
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
  assert.equal(data.version, 1);
  assert.equal(data.game, 'wazo');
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

test('migrations: chain ready (none yet), applied in order, missing step = error', () => {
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
  assert.deepEqual(loaded.records, { berries: 0, echo: 0, hide: 0 });
  assert.deepEqual(loaded.settings, { sfx: 0.7, ambience: 0.3, vibrate: true });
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
