import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRecognizer, DEFAULT_THRESHOLDS } from '../src/core/gestures.js';

function setup(opts = {}) {
  const events = [];
  const rec = createRecognizer({ emit: (e) => events.push(e), ...opts });
  const types = () => events.map((e) => e.type);
  return { rec, events, types };
}
// bird hit box: 80..100 x 160..190
const onBird = (x, y) => x >= 80 && x <= 100 && y >= 160 && y <= 190;

test('defaults match GDD §8', () => {
  assert.deepEqual({ ...DEFAULT_THRESHOLDS }, { tapMaxMs: 250, tapMaxPx: 6, rubMinPx: 12, longPressMs: 300 });
});

test('tap: short press, small movement, reported at the press point', () => {
  const { rec, events, types } = setup();
  rec.down(50, 50, 1000);
  rec.move(52, 51, 1050);
  rec.up(53, 52, 1200);
  assert.deepEqual(types(), ['press', 'tap', 'release']);
  const tap = events[1];
  assert.equal(tap.x, 50);
  assert.equal(tap.y, 50);
  assert.equal(tap.duration, 200);
  assert.equal(events[2].kind, 'tap');
});

test('no tap when too slow or moved too far (even if back to start)', () => {
  const slow = setup();
  slow.rec.down(50, 50, 0);
  slow.rec.up(50, 50, 260);
  assert.deepEqual(slow.types(), ['press', 'release']);
  assert.equal(slow.events[1].kind, 'press');

  const far = setup();
  far.rec.down(50, 50, 0);
  far.rec.move(57, 50, 50);
  far.rec.move(50, 50, 100);
  far.rec.up(50, 50, 120);
  assert.ok(!far.types().includes('tap'));
});

test('long press fires through update() once, then no tap', () => {
  const { rec, events, types } = setup();
  rec.down(30, 30, 0);
  rec.update(200);
  assert.deepEqual(types(), ['press']);
  rec.update(300);
  rec.update(400);
  assert.deepEqual(types(), ['press', 'longpress']);
  rec.up(30, 30, 500);
  assert.deepEqual(types(), ['press', 'longpress', 'release']);
  assert.equal(events[2].kind, 'longpress');
});

test('no long press after moving beyond tapMaxPx', () => {
  const { rec, types } = setup();
  rec.down(30, 30, 0);
  rec.move(40, 30, 100);
  rec.update(400);
  assert.ok(!types().includes('longpress'));
});

test('rub: pressed on the target, starts after rubMinPx of cumulative path', () => {
  const { rec, events, types } = setup({ rubTarget: onBird });
  rec.down(90, 170, 0);
  rec.move(94, 170, 20); // path 4
  rec.move(90, 170, 40); // path 8 (back and forth: tiny distance)
  assert.deepEqual(types(), ['press']);
  rec.move(95, 170, 60); // path 13 → rubstart
  rec.move(91, 170, 80);
  rec.move(130, 170, 100); // leaves the bird
  rec.up(130, 170, 120);
  assert.deepEqual(types(), ['press', 'rubstart', 'rub', 'rub', 'rubend', 'release']);
  assert.equal(events[2].inside, true);
  assert.equal(events[2].dx, -4);
  assert.equal(events[3].inside, false);
  assert.ok(events[4].path > 50);
  assert.equal(events[5].kind, 'rub');
});

test('drag: movement off the target becomes a drag with deltas', () => {
  const { rec, events, types } = setup({ rubTarget: onBird });
  rec.down(20, 20, 0);
  rec.move(23, 20, 10);
  rec.move(27, 20, 20); // 7 px from the start → dragstart
  rec.move(30, 25, 30);
  rec.up(30, 25, 40);
  assert.deepEqual(types(), ['press', 'dragstart', 'drag', 'dragend', 'release']);
  assert.equal(events[1].dx, 7);
  assert.equal(events[2].dx, 3);
  assert.equal(events[2].dy, 5);
  assert.equal(events[2].x0, 20);
  assert.equal(events[4].kind, 'drag');
});

test('without a rub target, a scrubbing movement is a drag', () => {
  const { rec, types } = setup();
  rec.down(90, 170, 0);
  rec.move(100, 170, 20);
  rec.up(100, 170, 40);
  assert.deepEqual(types(), ['press', 'dragstart', 'dragend', 'release']);
});

test('custom thresholds and setThresholds', () => {
  const { rec, types } = setup({ thresholds: { tapMaxMs: 100 } });
  rec.down(0, 0, 0);
  rec.up(0, 0, 150);
  assert.ok(!types().includes('tap'));
  rec.setThresholds({ tapMaxMs: 400 });
  rec.down(0, 0, 1000);
  rec.up(0, 0, 1150);
  assert.ok(types().includes('tap'));
  assert.equal(rec.thresholds.longPressMs, 300);
});

test('single pointer: a second pointer is ignored; cancel ends the gesture', () => {
  const { rec, events, types } = setup({ rubTarget: onBird });
  assert.equal(rec.down(90, 170, 0, 1), true);
  assert.equal(rec.down(10, 10, 5, 2), false);
  rec.move(50, 50, 10, 2); // other pointer: ignored
  rec.up(10, 10, 20, 2);
  assert.deepEqual(types(), ['press']);
  rec.move(103, 170, 30, 1); // path 13 → rub
  rec.cancel(40);
  assert.deepEqual(types(), ['press', 'rubstart', 'rubend', 'release']);
  assert.equal(events[3].cancelled, true);
  assert.equal(rec.active, false);
});
