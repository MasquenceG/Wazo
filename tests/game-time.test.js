import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, MIN } from './game-helpers.js';
import { dayKey, getPeriod, getSeason, inDateRange, daysBetween, addDays, daysInMonth, inHourWindow, parseDayKey } from '../src/game/time.js';
import { mulberry32, hashString, seededRandom, stateRandom, pickWeighted, pickWeightedKey, shuffle, randInt } from '../src/game/rng.js';

test('dayKey rolls over at 4 h local', () => {
  assert.equal(dayKey(local(2026, 12, 10, 3, 59)), '2026-12-09');
  assert.equal(dayKey(local(2026, 12, 10, 4, 0)), '2026-12-10');
  assert.equal(dayKey(local(2026, 12, 10, 23, 59)), '2026-12-10');
  assert.equal(dayKey(local(2027, 1, 1, 2, 0)), '2026-12-31');
  assert.equal(dayKey(local(2027, 3, 1, 1, 0)), '2027-02-28');
});

test('dayKey on DST days (Europe/Paris): exactly one change per day, at 4:00 wall clock', () => {
  // Spring forward: 2026-03-29 02:00 -> 03:00. A naive (now - 4 h) would still say 03-28 at 4:30.
  assert.equal(dayKey(local(2026, 3, 29, 3, 30)), '2026-03-28');
  assert.equal(dayKey(local(2026, 3, 29, 4, 30)), '2026-03-29');
  // Fall back: 2026-10-25 03:00 -> 02:00.
  assert.equal(dayKey(local(2026, 10, 25, 2, 30)), '2026-10-24');
  assert.equal(dayKey(local(2026, 10, 25, 4, 0)), '2026-10-25');
  for (const [start, end] of [
    [local(2026, 3, 28, 12), local(2026, 3, 30, 12)],
    [local(2026, 10, 24, 12), local(2026, 10, 26, 12)],
  ]) {
    const changes = [];
    let prev = dayKey(start);
    for (let t = start; t <= end; t += 10 * MIN) {
      const k = dayKey(t);
      if (k !== prev) changes.push(new Date(t).getHours() + ':' + String(new Date(t).getMinutes()).padStart(2, '0'));
      prev = k;
    }
    assert.deepEqual(changes, ['4:00', '4:00']);
  }
});

test('periods: dawn 7-9, day 9-19, dusk 19-22, night 22-7', () => {
  const at = (h, m = 0) => getPeriod(local(2026, 6, 1, h, m));
  assert.equal(at(6, 59), 'night');
  assert.equal(at(7), 'dawn');
  assert.equal(at(8, 59), 'dawn');
  assert.equal(at(9), 'day');
  assert.equal(at(18, 59), 'day');
  assert.equal(at(19), 'dusk');
  assert.equal(at(21, 59), 'dusk');
  assert.equal(at(22), 'night');
  assert.equal(at(0), 'night');
});

test('seasons on fixed dates (v1.2: meteorological calendar, GDD §4.9)', () => {
  const s = (y, m, d) => getSeason(local(y, m, d, 12));
  assert.equal(s(2026, 12, 1), 'winter');
  assert.equal(s(2026, 12, 11), 'winter'); // the PO's acceptance date
  assert.equal(s(2027, 1, 15), 'winter');
  assert.equal(s(2027, 2, 28), 'winter');
  assert.equal(s(2028, 2, 29), 'winter');
  assert.equal(s(2027, 3, 1), 'spring');
  assert.equal(s(2027, 5, 31), 'spring');
  assert.equal(s(2027, 6, 1), 'summer');
  assert.equal(s(2027, 8, 31), 'summer');
  assert.equal(s(2027, 9, 1), 'autumn');
  assert.equal(s(2026, 11, 30), 'autumn');
  // game day: 01/03 at 3:59 is still 28/02 (winter); it switches at 4 h
  assert.equal(getSeason(local(2027, 3, 1, 3, 59)), 'winter');
  assert.equal(getSeason(local(2027, 3, 1, 4, 0)), 'spring');
});

test('date ranges spanning New Year, day arithmetic, hour windows', () => {
  const winter = [{ month: 12, day: 15 }, { month: 1, day: 2 }];
  assert.ok(inDateRange(12, 15, ...winter));
  assert.ok(inDateRange(12, 31, ...winter));
  assert.ok(inDateRange(1, 2, ...winter));
  assert.ok(!inDateRange(1, 3, ...winter));
  assert.ok(!inDateRange(12, 14, ...winter));
  assert.ok(inDateRange(2, 13, { month: 2, day: 12 }, { month: 2, day: 14 }));
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(daysInMonth(2027, 2), 28);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.deepEqual(parseDayKey('2026-12-10'), { year: 2026, month: 12, day: 10 });
  assert.ok(inHourWindow(local(2026, 8, 10, 23), 21, 2));
  assert.ok(inHourWindow(local(2026, 8, 11, 1), 21, 2));
  assert.ok(!inHourWindow(local(2026, 8, 11, 2), 21, 2));
});

test('rng: deterministic, uniform-ish, weighted picks', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
  assert.equal(hashString('Pépin'), hashString('Pépin'));
  assert.notEqual(hashString('Pépin'), hashString('Pepin'));
  assert.equal(seededRandom(1, '2026-12-10')(), seededRandom(1, '2026-12-10')());
  const holder = { rngState: 7 };
  const r1 = stateRandom(holder)();
  assert.notEqual(holder.rngState, 7);
  const holder2 = { rngState: 7 };
  assert.equal(stateRandom(holder2)(), r1);
  const rand = mulberry32(1);
  const counts = { a: 0, b: 0, c: 0 };
  for (let i = 0; i < 30000; i++) counts[pickWeightedKey({ a: 60, b: 30, c: 10 }, rand)] += 1;
  assert.ok(Math.abs(counts.a / 30000 - 0.6) < 0.02);
  assert.ok(Math.abs(counts.c / 30000 - 0.1) < 0.02);
  assert.equal(pickWeighted([{ weight: 0 }], rand), null);
  assert.deepEqual(shuffle([1, 2, 3, 4], mulberry32(3)).sort(), [1, 2, 3, 4]);
  for (let i = 0; i < 200; i++) {
    const n = randInt(rand, 10, 25);
    assert.ok(n >= 10 && n <= 25 && Number.isInteger(n));
  }
});
