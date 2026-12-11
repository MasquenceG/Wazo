import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSprite, compareMeta, paintPlaceholder, getSprite, getRecolored, getAnchor, loadAssets } from '../src/core/assets.js';
import { SPRITES } from '../src/data/sprites.js';
import { MARKERS, parseColor, KEY_RAMPS } from '../src/core/pixels.js';
import { pentatonicHz } from '../src/core/audio.js';

const at = (d, w, x, y) => Array.from(d.slice((y * w + x) * 4, (y * w + x) * 4 + 4));

test('real JSON: tags array converted to a map, frames and ms taken from the JSON', () => {
  const w = 4;
  const data = new Uint8ClampedArray(w * 3 * 2 * 4);
  const set = (x, y, c) => data.set(parseColor(c), (y * w * 3 + x) * 4);
  for (let x = 0; x < w * 3; x++) for (let y = 0; y < 2; y++) set(x, y, KEY_RAMPS.body[1]);
  set(1, 0, MARKERS.head);
  set(2, 1, MARKERS.neck);
  const meta = {
    frameW: w, frameH: 2,
    frames: [{ ms: 120 }, { ms: 80 }, { ms: 80 }],
    tags: [{ name: 'idle', from: 0, to: 1, dir: 'pingpong' }, { name: 'hop', from: 2, to: 2 }],
  };
  const s = buildSprite('test', meta, { data, width: w * 3, height: 2 }, { source: 'real', def: { anchors: true } });
  assert.deepEqual(s.tags, { idle: { from: 0, to: 1, dir: 'pingpong' }, hop: { from: 2, to: 2, dir: 'forward' } });
  assert.deepEqual(s.frames.map((f) => f.ms), [120, 80, 80]);
  assert.deepEqual(s.anchors[0], { head: { x: 1, y: 0 }, neck: { x: 2, y: 1 } });
  assert.deepEqual(s.anchors[1], s.anchors[0]); // fallback: previous frame of `idle`
  assert.deepEqual(s.anchors[2], { head: null, neck: null }); // first frame of `hop`
  assert.deepEqual(at(s.data, w * 3, 1, 0), Array.from(parseColor(KEY_RAMPS.body[1]))); // marker erased
  assert.equal(s.source, 'real');
});

test('compareMeta flags size and tag name differences only', () => {
  const def = SPRITES['prop.nest'];
  const ok = { frameW: 32, frameH: 24, frames: [{ ms: 1 }, { ms: 1 }, { ms: 1 }, { ms: 1 }], tags: [{ name: 'empty', from: 0, to: 0 }, { name: 'full', from: 1, to: 3 }] };
  assert.deepEqual(compareMeta(def, ok), []);
  const bad = { ...ok, frameW: 30, tags: [{ name: 'empty', from: 0, to: 0 }, { name: 'shiny', from: 1, to: 1 }] };
  const msgs = compareMeta(def, bad);
  assert.equal(msgs.length, 3);
  assert.equal(compareMeta(undefined, ok).length, 1);
});

test('placeholders go through the same path: anchors extracted, markers erased', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  const res = await loadAssets(SPRITES);
  assert.deepEqual(res, { real: [], failed: [] });
  const bird = getSprite('bird');
  assert.equal(bird.source, 'placeholder');
  assert.equal(bird.anchors.length, 72); // 68 frames in v1.0 + `wave` (4) in v1.1
  assert.ok(getAnchor(bird, bird.tags.wave.from, 'head') && getAnchor(bird, bird.tags.wave.to, 'neck'));
  const idle0 = getAnchor(bird, 0, 'head');
  assert.ok(idle0 && Number.isInteger(idle0.x));
  assert.equal(getAnchor(bird, bird.tags.sleep.from, 'neck'), null);
  const marks = new Set(Object.values(MARKERS));
  for (let i = 0; i < bird.data.length; i += 4) {
    if (!bird.data[i + 3]) continue;
    const c = `#${[0, 1, 2].map((k) => bird.data[i + k].toString(16).padStart(2, '0')).join('')}`;
    assert.ok(!marks.has(c), 'marker left in the bird strip');
  }
  assert.equal(getSprite('bird'), bird); // cached
});

test('getRecolored is cached per ramps combination; unknown id gives a fallback', () => {
  const robe = { body: ['#c4e08a', '#84b04a', '#4f7a2a'] };
  const a = getRecolored('bird', robe);
  const b = getRecolored('bird', { body: ['#C4E08A', '#84b04a', '#4f7a2a'] });
  assert.equal(a, b);
  assert.equal(getRecolored('bird', {}), getSprite('bird'));
  assert.equal(a.anchors, getSprite('bird').anchors);
  const orig = console.warn;
  let warned = 0;
  console.warn = () => warned++;
  try {
    const m = getSprite('nope.nothing');
    assert.equal(m.source, 'missing');
    getSprite('nope.nothing');
  } finally {
    console.warn = orig;
  }
  assert.equal(warned, 1);
});

test('paintPlaceholder passes tag info to the painter', () => {
  const calls = [];
  const def = { frameW: 2, frameH: 2, frames: [{ ms: 1 }, { ms: 1 }, { ms: 1 }], tags: { a: { from: 0, to: 0 }, b: { from: 1, to: 2 } }, paint: (r, info) => calls.push(info) };
  paintPlaceholder(def);
  assert.deepEqual(calls, [{ frame: 0, tag: 'a', i: 0, n: 1 }, { frame: 1, tag: 'b', i: 0, n: 2 }, { frame: 2, tag: 'b', i: 1, n: 2 }]);
});

test('pentatonic degrees', () => {
  assert.equal(pentatonicHz(1000, 0), 1000);
  assert.equal(pentatonicHz(1000, 2), 1250);
  assert.equal(pentatonicHz(1000, 5), 2000);
  assert.equal(pentatonicHz(1000, -5), 500);
});
