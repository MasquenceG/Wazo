// Non-regression (QA): the scene points of src/data/decors.js match what the
// placeholder decors draw — the feeder never overlaps the perch, and nothing
// stands on the water or in the sky.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECORS, PERCHES } from '../src/data/decors.js';
import { SPRITES } from '../src/data/sprites.js';
import { paintPlaceholder } from '../src/core/assets.js';

const WATER = new Set(['#4a95d1', '#a6e0f0', '#2c5f99']);
const SKY = new Set(['#6fb6e4', '#86c8ec', '#a2d8f0', '#c7ecf7', '#e2f3ec']);

/** Frame rectangle [x0, y0, x1, y1) of a sprite whose origin is put on (x, y). */
function rect(id, p) {
  const s = SPRITES[id];
  const o = s.origin || { x: Math.floor(s.frameW / 2), y: s.frameH - 1 };
  return [p.x - o.x, p.y - o.y, p.x - o.x + s.frameW, p.y - o.y + s.frameH];
}

const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

function pixelAt(img, x, y) {
  const i = (y * img.width + x) * 4;
  return `#${[0, 1, 2].map((k) => img.data[i + k].toString(16).padStart(2, '0')).join('')}`;
}

test('decors: the feeder never overlaps the perch (any perch)', () => {
  for (const d of DECORS) {
    const feeder = rect('prop.feeder', d.points.feeder);
    for (const p of PERCHES) {
      assert.ok(!overlap(feeder, rect(p.id, d.points.perch)), `${d.id}: feeder over ${p.id}`);
    }
  }
});

test('decors: visitors and the feeder stand on something (not on the water, not in the sky)', () => {
  for (const d of DECORS) {
    const img = paintPlaceholder(SPRITES[d.id], d.id);
    const spots = [...d.points.visitors.map((v, i) => [`visitors[${i}]`, v]), ['feeder', d.points.feeder]];
    for (const [what, p] of spots) {
      const c = pixelAt(img, p.x, p.y);
      assert.ok(!WATER.has(c), `${d.id}.${what} (${p.x},${p.y}) on the water`);
      if (d.id !== 'bg.woods') assert.ok(!SKY.has(c), `${d.id}.${what} (${p.x},${p.y}) in the sky`);
    }
  }
});
