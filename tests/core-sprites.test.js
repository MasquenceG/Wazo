import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES, SPRITE_GROUPS } from '../src/data/sprites.js';
import { KEY_RAMPS, MARKERS, parseColor, findMarkers } from '../src/core/pixels.js';
import { paintPlaceholder } from '../src/core/assets.js';

// docs/GDD.md §6, bird table: [tag, frames, ms, dir]
const BIRD = [
  ['idle', 4, 220, 'pingpong'], ['blink', 2, 90, 'forward'], ['hop', 4, 70, 'forward'], ['fly', 4, 70, 'forward'],
  ['eat', 4, 110, 'forward'], ['pet', 4, 150, 'pingpong'], ['happy', 4, 90, 'forward'], ['sing', 3, 140, 'pingpong'],
  ['sleep', 2, 700, 'pingpong'], ['sulk', 2, 450, 'pingpong'], ['bathe', 4, 90, 'forward'], ['shake', 4, 60, 'forward'],
  ['preen', 4, 140, 'forward'], ['yawn', 3, 180, 'forward'], ['dizzy', 4, 100, 'forward'], ['dance', 6, 110, 'forward'],
  ['bow', 4, 160, 'forward'], ['spin', 6, 70, 'forward'],
];
const VISITORS = ['robin', 'bluetit', 'sparrow', 'blackbird', 'nuthatch', 'chaffinch', 'wagtail', 'moorhen', 'goldfinch', 'skylark', 'swallow', 'jay', 'woodpecker', 'kingfisher', 'goldcrest', 'owl'];

// docs/GDD.md §6, other sprites: id → [w, h, {tag: [frames, ms?, dir?]} | frameCount]
const OTHERS = {
  egg: [24, 24, { idle: [1], wobble: [4, 90], crack: [2, 250], hatch: [5, 110] }],
  'prop.nest': [32, 24, { empty: [1], full: [2, 300] }],
  'prop.bath': [40, 24, { idle: [2, 400] }],
  'prop.feeder': [24, 32, { empty: [1], full: [1] }],
  'prop.feather': [16, 16, 1],
  'prop.pumpkin': [24, 24, 1],
  'mg.flower': [32, 32, { off: [1], on: [1] }],
  'mg.pot': [32, 32, { closed: [1], lifted: [1] }],
  'fx.sparkle': [8, 8, { idle: [3, 80] }],
  'fx.star': [16, 8, 1],
  'fx.garland': [180, 24, { idle: [2, 600] }],
  'ui.seed': [12, 12, 1],
  'ui.heart': [12, 12, 1],
  'ui.bubble': [16, 16, 1],
  'ui.mood': [12, 12, { radiant: [1], content: [1], grumpy: [1], sulky: [1] }],
  'ui.icons': [16, 16, { care: [1], play: [1], walk: [1], style: [1], shop: [1], book: [1] }],
};
for (const v of VISITORS) OTHERS[`visitor.${v}`] = [24, 24, { idle: [2, 400, 'pingpong'], hop: [2, 100], fly: [2, 90] }];
for (const d of ['orchard', 'pond', 'woods', 'meadow']) {
  OTHERS[`bg.${d}`] = [180, 320, 1];
  OTHERS[`fg.${d}`] = [180, 64, 1];
}
for (const p of ['branch', 'log', 'ring', 'swing']) OTHERS[`perch.${p}`] = [64, 32, 1];
for (const i of ['seedmix', 'apple', 'sunflower', 'raspberry', 'suet', 'cookie', 'cake']) OTHERS[`item.${i}`] = [16, 16, 1];
for (const m of ['raspberry', 'blueberry', 'goldseed', 'leaf', 'pinecone']) OTHERS[`mg.${m}`] = [12, 12, 1];
for (const f of ['heart', 'note', 'zzz', 'leaf', 'petal']) OTHERS[`fx.${f}`] = [8, 8, 1];
for (const f of ['drop', 'snow', 'firefly']) OTHERS[`fx.${f}`] = [4, 4, 1];

const keyColors = new Set(Object.values(KEY_RAMPS).flat().map((c) => c.toLowerCase()));
const markerColors = new Set(Object.values(MARKERS).map((c) => c.toLowerCase()));
const hex = (d, i) => `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

const painted = new Map();
function paint(id) {
  if (!painted.has(id)) painted.set(id, paintPlaceholder(SPRITES[id], id));
  return painted.get(id);
}

test('ids are lowercase and every entry is well formed', () => {
  for (const [id, s] of Object.entries(SPRITES)) {
    assert.equal(id, id.toLowerCase(), id);
    assert.ok(Number.isInteger(s.frameW) && s.frameW > 0, `${id} frameW`);
    assert.ok(Number.isInteger(s.frameH) && s.frameH > 0, `${id} frameH`);
    assert.ok(s.frames.length >= 1, `${id} frames`);
    for (const f of s.frames) assert.ok(f.ms > 0, `${id} ms`);
    assert.equal(typeof s.paint, 'function', `${id} paint`);
    assert.ok(SPRITE_GROUPS.includes(s.group), `${id} group ${s.group}`);
    assert.match(s.prio, /^P[123]$/, `${id} prio`);
    for (const [name, t] of Object.entries(s.tags)) {
      assert.ok(t.from >= 0 && t.to < s.frames.length && t.from <= t.to, `${id}:${name} bounds`);
      assert.ok(['forward', 'reverse', 'pingpong'].includes(t.dir), `${id}:${name} dir`);
    }
  }
});

test('bird matches the GDD table: 48x48, 18 tags, 68 frames, durations, directions', () => {
  const b = SPRITES.bird;
  assert.equal(b.frameW, 48);
  assert.equal(b.frameH, 48);
  assert.equal(b.frames.length, 68);
  assert.deepEqual(Object.keys(b.tags), BIRD.map((t) => t[0]));
  for (const [name, n, ms, dir] of BIRD) {
    const t = b.tags[name];
    assert.equal(t.to - t.from + 1, n, `${name} frames`);
    assert.equal(t.dir, dir, `${name} dir`);
    for (let f = t.from; f <= t.to; f++) assert.equal(b.frames[f].ms, ms, `${name} ms`);
  }
  assert.ok(b.recolor && b.anchors);
  assert.deepEqual(b.origin, { x: 24, y: 46 });
});

test('other sprites match the GDD table (sizes, tags, frames, ms)', () => {
  const ids = Object.keys(SPRITES).filter((id) => id !== 'bird');
  const accs = ids.filter((id) => id.startsWith('acc.'));
  assert.equal(accs.filter((id) => id.startsWith('acc.head.')).length, 10);
  assert.equal(accs.filter((id) => id.startsWith('acc.neck.')).length, 8);
  const treasures = ids.filter((id) => id.startsWith('treasure.'));
  assert.equal(treasures.length, 12);
  for (const id of [...accs, ...treasures]) {
    assert.deepEqual([SPRITES[id].frameW, SPRITES[id].frameH, SPRITES[id].frames.length], [16, 16, 1], id);
  }
  for (const id of accs) assert.deepEqual(SPRITES[id].origin, { x: 8, y: 15 }, id);
  for (const [id, [w, h, spec]] of Object.entries(OTHERS)) {
    const s = SPRITES[id];
    assert.ok(s, `${id} missing`);
    assert.deepEqual([s.frameW, s.frameH], [w, h], `${id} size`);
    if (typeof spec === 'number') {
      assert.equal(s.frames.length, spec, `${id} frames`);
      continue;
    }
    assert.deepEqual(Object.keys(s.tags), Object.keys(spec), `${id} tags`);
    for (const [name, [n, ms, dir = 'forward']] of Object.entries(spec)) {
      const t = s.tags[name];
      assert.equal(t.to - t.from + 1, n, `${id}:${name} frames`);
      assert.equal(t.dir, dir, `${id}:${name} dir`);
      if (ms) assert.equal(s.frames[t.from].ms, ms, `${id}:${name} ms`);
    }
  }
  assert.equal(ids.length, Object.keys(OTHERS).length + accs.length + treasures.length);
});

test('every placeholder paints without error, inside its frame, with no partial alpha (except shadows)', () => {
  const warns = [];
  const orig = console.warn;
  console.warn = (m) => warns.push(m);
  try {
    for (const id of Object.keys(SPRITES)) paint(id);
  } finally {
    console.warn = orig;
  }
  assert.deepEqual(warns, []);
  for (const id of Object.keys(SPRITES)) {
    const s = SPRITES[id];
    const { data, width, height } = paint(id);
    assert.equal(width, s.frameW * s.frames.length);
    assert.equal(height, s.frameH);
    for (let f = 0; f < s.frames.length; f++) {
      let opaque = 0;
      for (let y = 0; y < s.frameH; y++) {
        for (let x = 0; x < s.frameW; x++) {
          const i = (y * width + f * s.frameW + x) * 4;
          const a = data[i + 3];
          if (a === 255) opaque++;
          else if (a !== 0) assert.ok(a === 0x40 && data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0, `${id} f${f} partial alpha at ${x},${y}`);
        }
      }
      assert.ok(opaque > 0, `${id} frame ${f} is empty`);
    }
  }
});

test('bird: exactly one head and one neck marker per frame, none in sleep; feet on row 46', () => {
  const b = SPRITES.bird;
  const { data, width, height } = paint('bird');
  const markers = findMarkers(data, width, height, 48, 48, b.frames.length);
  const sleep = b.tags.sleep;
  markers.forEach((m, f) => {
    assert.equal(m.extras.length, 0, `frame ${f} duplicate markers`);
    if (f >= sleep.from && f <= sleep.to) {
      assert.equal(m.head, null, `sleep frame ${f}`);
      assert.equal(m.neck, null, `sleep frame ${f}`);
    } else {
      assert.ok(m.head && m.neck, `frame ${f} markers`);
      assert.ok(m.head.y < m.neck.y, `frame ${f} head above neck`);
    }
  });
  // idle frame 0: the lowest opaque pixel is the feet row (46) and nothing below
  let bottom = -1;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (data[(y * width + x) * 4 + 3]) bottom = y;
  assert.equal(bottom, 46);
});

test('key colours only in recolourable sprites; marker colours only in the bird', () => {
  for (const id of Object.keys(SPRITES)) {
    const s = SPRITES[id];
    const { data } = paint(id);
    let keys = 0;
    let marks = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const c = hex(data, i);
      if (keyColors.has(c)) keys++;
      if (markerColors.has(c)) marks++;
    }
    if (s.recolor) assert.ok(keys > 0, `${id} should use key colours`);
    else assert.equal(keys, 0, `${id} uses key colours`);
    if (!s.anchors) assert.equal(marks, 0, `${id} uses marker colours`);
  }
  assert.ok(parseColor(MARKERS.head));
});
