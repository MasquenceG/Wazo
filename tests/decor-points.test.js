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

test('v1.3 decors: nothing overlaps (24x24 visitors, props, nest, bird on its branch)', () => {
  for (const id of ['bg.shore', 'bg.mountain']) {
    const P = DECORS.find((d) => d.id === id).points;
    const boxes = { 'perch.branch': rect('perch.branch', P.perch), bird: rect('bird', P.perch) };
    for (const k of ['nest', 'bath', 'feeder', 'planter', 'pumpkin']) boxes[k] = rect(`prop.${k}`, P[k]);
    P.visitors.forEach((v, i) => { boxes[`visitors[${i}]`] = rect('visitor.robin', v); });
    const names = Object.keys(boxes);
    for (const a of names) {
      const b = boxes[a];
      assert.ok(b[0] >= 0 && b[2] <= 180 && b[1] >= 20 && b[3] <= 294, `${id}.${a} on screen: ${b}`);
      for (const c of names) {
        if (a >= c || (a === 'bird' && c === 'perch.branch')) continue;
        assert.ok(!overlap(b, boxes[c]), `${id}: ${a} over ${c}`);
      }
    }
  }
});

test('v1.3 decors: the decor holds the perch (wood right at the left end of the branch)', () => {
  for (const id of ['bg.shore', 'bg.mountain']) {
    const P = DECORS.find((d) => d.id === id).points.perch;
    const img = paintPlaceholder(SPRITES[id], id);
    for (let y = P.y; y <= P.y + 5; y++) {
      const [r, g, b] = [0, 1, 2].map((k) => img.data[(y * img.width + P.x - 32) * 4 + k]);
      assert.ok(r > g && g > b * 0.9 && r < 225, `${id} (${P.x - 32},${y}): ${pixelAt(img, P.x - 32, y)}`);
    }
  }
});
