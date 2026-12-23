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
  ['wave', 4, 140, 'forward'], // v1.1
];
const VISITORS_V10 = ['robin', 'bluetit', 'sparrow', 'blackbird', 'nuthatch', 'chaffinch', 'wagtail', 'moorhen', 'goldfinch', 'skylark', 'swallow', 'jay', 'woodpecker', 'kingfisher', 'goldcrest', 'owl'];
const VISITORS_V11_P2 = ['greattit', 'wren', 'longtailedtit', 'bullfinch', 'starling', 'brambling', 'fieldfare', 'siskin'];
const VISITORS_V11_P3 = ['grebe', 'greenwoodpecker', 'blackcap', 'redstart'];
const VISITORS_V13 = ['herringgull', 'oystercatcher', 'cormorant', 'turnstone', 'egret', 'puffin', 'chough', 'nutcracker', 'snowfinch', 'accentor', 'ringouzel', 'wallcreeper', 'heron', 'hoopoe', 'treecreeper', 'barnowl'];
const VISITORS = [...VISITORS_V10, ...VISITORS_V11_P2, ...VISITORS_V11_P3, ...VISITORS_V13];
const ACC_HEAD_V11 = ['earmuffs', 'tophat', 'tiara', 'note', 'lilypad', 'mushroom', 'poppy', 'catears', 'xmasstar', 'crown'];
const ACC_NECK_V11 = ['pearls', 'cape', 'clover', 'locket'];
const TREASURES_V11 = ['hazelnut', 'leaf', 'bead', 'bottlecap', 'eggshell', 'ammonite', 'amber', 'compass', 'owlfeather', 'snowglobe'];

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
  // v1.1 (GDD §6 "Nouveaux sprites v1.1")
  'prop.planter': [24, 32, { empty: [1], seeded: [1], sprout: [1], bud: [1], sunflower: [1], teasel: [1], holly: [1], elder: [1] }],
  'prop.birdhouse': [24, 32, { planks: [1], roof: [1], done: [1] }],
  'mg.cherry': [12, 12, 1],
  'mg.card': [36, 44, { back: [1], flip: [2, 60], front: [1] }],
  'fx.bubble': [6, 6, 1],
};
for (const v of VISITORS) OTHERS[`visitor.${v}`] = [24, 24, { idle: [2, 400, 'pingpong'], hop: [2, 100], fly: [2, 90] }];
for (const d of ['orchard', 'pond', 'woods', 'meadow', 'window', 'shore', 'mountain']) {
  OTHERS[`bg.${d}`] = [180, 320, 1];
  OTHERS[`fg.${d}`] = [180, 64, 1];
}
for (const p of ['branch', 'log', 'ring', 'swing', 'teacup', 'cherry', 'moon']) OTHERS[`perch.${p}`] = [64, 32, 1];
for (const i of ['seedmix', 'apple', 'sunflower', 'raspberry', 'suet', 'cookie', 'cake', 'feast', 'bubbles', 'crepe']) OTHERS[`item.${i}`] = [16, 16, 1];
for (const i of ['sunflower', 'teasel', 'holly', 'elder']) OTHERS[`seed.${i}`] = [16, 16, 1];
for (const m of ['raspberry', 'blueberry', 'goldseed', 'leaf', 'pinecone', 'snowflake']) OTHERS[`mg.${m}`] = [12, 12, 1];
for (const f of ['heart', 'note', 'zzz', 'petal']) OTHERS[`fx.${f}`] = [8, 8, 1];
OTHERS['fx.leaf'] = [8, 8, { golden: [1], russet: [1] }]; // v1.2
for (const f of ['drop', 'snow', 'firefly']) OTHERS[`fx.${f}`] = [4, 4, 1];

// GDD §6 « Variantes et calques saisonniers (v1.2) »: [id, tags, prio]
const SEASON_LAYERS_V12 = [
  ['bg.orchard.snow', ['light', 'deep'], 'P1'], ['bg.orchard.bare', ['thin', 'bare'], 'P1'],
  ['bg.window.snow', ['light', 'deep'], 'P2'], ['bg.window.bare', ['thin', 'bare'], 'P2'],
  ['bg.pond.snow', ['light', 'deep'], 'P2'], ['bg.pond.bare', ['thin', 'bare'], 'P2'],
  ['bg.woods.snow', ['light', 'deep'], 'P2'], ['bg.woods.bare', ['thin', 'bare'], 'P2'], ['bg.meadow.snow', ['light', 'deep'], 'P2'],
  ['bg.pond.ice', ['rim', 'sheet'], 'P2'], ['bg.orchard.flowers', ['bulbs', 'spring', 'summer'], 'P2'],
  ['bg.orchard.fruit', ['blossom', 'green', 'red', 'windfall'], 'P2'],
  ['bg.window.frost', ['frost'], 'P3'], ['bg.pond.flowers', null, 'P3'], ['bg.woods.flowers', null, 'P3'], ['bg.meadow.flowers', null, 'P3'],
  ['bg.window.flowers', null, 'P3'], ['bg.window.fruit', ['blossom'], 'P3'],
  ['bg.orchard.autumn', null, 'P3'], ['bg.pond.autumn', null, 'P3'], ['bg.woods.autumn', null, 'P3'], ['bg.window.autumn', null, 'P3'],
  ['bg.orchard.frost', ['frost'], 'P3'], ['bg.pond.frost', ['frost'], 'P3'], ['bg.woods.frost', ['frost'], 'P3'], ['bg.meadow.frost', ['frost'], 'P3'],
  ['fg.orchard.snow', ['light', 'deep'], 'P3'], ['fg.pond.snow', ['light', 'deep'], 'P3'], ['fg.woods.snow', ['light', 'deep'], 'P3'], ['fg.meadow.snow', ['light', 'deep'], 'P3'],
];
const isLayer = (id) => !!(SPRITES[id] && SPRITES[id].layerOf);

// GDD §6 v1.1 priorities (release before 25/12: the two secret-date accessories are P1)
const PRIO_V11 = {
  'bg.window': 'P2', 'fg.window': 'P3', 'perch.moon': 'P2', 'perch.teacup': 'P3', 'perch.cherry': 'P3',
  'prop.planter': 'P2', 'prop.birdhouse': 'P3', 'acc.head.catears': 'P1', 'acc.head.xmasstar': 'P1',
  'acc.head.crown': 'P2', 'acc.neck.locket': 'P2', 'acc.head.earmuffs': 'P2', 'acc.head.tophat': 'P2', 'acc.head.tiara': 'P2',
  'acc.neck.pearls': 'P2', 'acc.neck.cape': 'P2', 'acc.head.note': 'P3', 'acc.head.lilypad': 'P3', 'acc.head.mushroom': 'P3',
  'acc.head.poppy': 'P3', 'acc.neck.clover': 'P3', 'item.feast': 'P3', 'item.bubbles': 'P3', 'item.crepe': 'P3',
  'mg.cherry': 'P2', 'mg.card': 'P2', 'fx.bubble': 'P3',
};
for (const v of VISITORS_V11_P2) PRIO_V11[`visitor.${v}`] = 'P2';
for (const v of VISITORS_V11_P3) PRIO_V11[`visitor.${v}`] = 'P3';
for (const t of TREASURES_V11) PRIO_V11[`treasure.${t}`] = 'P3';
for (const s of ['sunflower', 'teasel', 'holly', 'elder']) PRIO_V11[`seed.${s}`] = 'P3';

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
    // v1.2: seasonal layers have no placeholder painter (TECH.md), every other sprite has one
    if (s.layerOf) assert.equal(s.paint, undefined, `${id} layer without painter`);
    else assert.equal(typeof s.paint, 'function', `${id} paint`);
    assert.ok(SPRITE_GROUPS.includes(s.group), `${id} group ${s.group}`);
    assert.match(s.prio, /^P[123]$/, `${id} prio`);
    for (const [name, t] of Object.entries(s.tags)) {
      assert.ok(t.from >= 0 && t.to < s.frames.length && t.from <= t.to, `${id}:${name} bounds`);
      assert.ok(['forward', 'reverse', 'pingpong'].includes(t.dir), `${id}:${name} dir`);
    }
  }
});

test('bird matches the GDD table: 48x48, 19 tags (wave in v1.1), 72 frames, durations, directions', () => {
  const b = SPRITES.bird;
  assert.equal(b.frameW, 48);
  assert.equal(b.frameH, 48);
  assert.equal(b.frames.length, 72);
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
  assert.equal(accs.filter((id) => id.startsWith('acc.head.')).length, 20);
  assert.equal(accs.filter((id) => id.startsWith('acc.neck.')).length, 12);
  for (const a of ACC_HEAD_V11) assert.equal(SPRITES[`acc.head.${a}`]?.slot, 'head', a);
  for (const a of ACC_NECK_V11) assert.equal(SPRITES[`acc.neck.${a}`]?.slot, 'neck', a);
  const treasures = ids.filter((id) => id.startsWith('treasure.'));
  assert.equal(treasures.length, 22);
  for (const t of TREASURES_V11) assert.ok(SPRITES[`treasure.${t}`], t);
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
  assert.equal(ids.length, Object.keys(OTHERS).length + accs.length + treasures.length + SEASON_LAYERS_V12.length);
});

test('v1.2: seasonal decors and the 32 ids of the seasons (2 P1, 11 P2, 19 P3)', () => {
  for (const d of ['orchard', 'pond', 'woods', 'meadow', 'window', 'shore', 'mountain']) {
    assert.equal(SPRITES[`bg.${d}`].seasonal, true, `bg.${d}`);
    assert.equal(SPRITES[`fg.${d}`].seasonal, true, `fg.${d}`);
  }
  assert.equal(SPRITES['mg.snowflake'].prio, 'P2');
  assert.equal(SPRITES['fx.leaf'].prio, 'P3');
  const count = { P1: 0, P2: 1, P3: 1 }; // + mg.snowflake and fx.leaf
  for (const [id, tags, prio] of SEASON_LAYERS_V12) {
    const s = SPRITES[id];
    assert.ok(s, `${id} missing`);
    assert.equal(s.layerOf, id.split('.').slice(0, 2).join('.'), `${id} layerOf`);
    assert.equal(s.layer, id.split('.')[2], `${id} layer`);
    assert.equal(s.group, 'seasons');
    assert.equal(s.prio, prio, `${id} prio`);
    assert.deepEqual([s.frameW, s.frameH], [180, id.startsWith('fg.') ? 64 : 320], `${id} size`);
    if (tags) assert.deepEqual(Object.keys(s.tags), tags, `${id} tags`);
    assert.equal(s.frames.length, Object.keys(s.tags).length, `${id}: one frame per tag`);
    count[prio]++;
  }
  assert.equal(SEASON_LAYERS_V12.length + 2, 32);
  assert.deepEqual(count, { P1: 2, P2: 11, P3: 19 });
  assert.equal(Object.keys(SPRITES).filter(isLayer).length, SEASON_LAYERS_V12.length);
});

test('v1.1: the 53 new ids are registered with the GDD priorities (2 P1, 20 P2, 31 P3)', () => {
  const ids = Object.keys(PRIO_V11);
  assert.equal(ids.length, 53);
  const count = { P1: 0, P2: 0, P3: 0 };
  for (const id of ids) {
    assert.ok(SPRITES[id], `${id} missing`);
    assert.equal(SPRITES[id].prio, PRIO_V11[id], `${id} prio`);
    count[PRIO_V11[id]]++;
  }
  assert.deepEqual(count, { P1: 2, P2: 20, P3: 31 });
  assert.equal(SPRITES['bg.window'].group, 'decors');
  assert.equal(SPRITES['mg.card'].group, 'minigames');
  for (const s of ['sunflower', 'teasel', 'holly', 'elder']) assert.equal(SPRITES[`seed.${s}`].group, 'items');
});

test('v1.1 origins: planter and birdhouse (12,31), perches feet point at x <= 32 inside the sprite', () => {
  assert.deepEqual(SPRITES['prop.planter'].origin, { x: 12, y: 31 });
  assert.deepEqual(SPRITES['prop.birdhouse'].origin, { x: 12, y: 31 });
  for (const id of Object.keys(SPRITES).filter((k) => k.startsWith('perch.'))) {
    const { origin: o } = SPRITES[id];
    assert.ok(o && o.x <= 32 && o.x >= 0 && o.y >= 0 && o.y < 32, `${id} origin`);
    // the feet point sits on (or right above) an opaque pixel of the perch
    const { data, width } = paint(id);
    const solid = [o.y, o.y + 1, o.y - 1].some((y) => y >= 0 && y < 32 && data[(y * width + o.x) * 4 + 3] === 255);
    assert.ok(solid, `${id} feet point on the perch`);
  }
  // the 3 build stages of the birdhouse and the 8 planter stages all differ
  for (const id of ['prop.planter', 'prop.birdhouse']) {
    const s = SPRITES[id];
    const { data, width } = paint(id);
    const frames = s.frames.map((_, f) => {
      const rows = [];
      for (let y = 0; y < s.frameH; y++) rows.push(Array.from(data.subarray((y * width + f * s.frameW) * 4, (y * width + (f + 1) * s.frameW) * 4)).join(','));
      return rows.join('|');
    });
    assert.equal(new Set(frames).size, frames.length, `${id} stages differ`);
  }
});

test('bird wave: 4 different frames, one head and one neck marker each, head above neck', () => {
  const b = SPRITES.bird;
  const t = b.tags.wave;
  assert.deepEqual([t.to - t.from + 1, t.dir, b.frames[t.from].ms], [4, 'forward', 140]);
  const { data, width, height } = paint('bird');
  const markers = findMarkers(data, width, height, 48, 48, b.frames.length);
  const seen = new Set();
  for (let f = t.from; f <= t.to; f++) {
    const m = markers[f];
    assert.ok(m.head && m.neck, `wave frame ${f - t.from} markers`);
    assert.equal(m.extras.length, 0);
    assert.ok(m.head.y < m.neck.y, `wave frame ${f - t.from} head above neck`);
    let sig = '';
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) sig += data[(y * width + f * 48 + x) * 4 + 3] ? '1' : '0';
    seen.add(sig);
  }
  assert.equal(seen.size, 4, 'wave frames differ');
});

test('mg.card: the front leaves a blank centre (24x32: a visitor frame fits); flip frames are narrower', () => {
  const s = SPRITES['mg.card'];
  const { data, width } = paint('mg.card');
  const px = (f, x, y) => { const i = (y * width + f * 36 + x) * 4; return `${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`; };
  const front = s.tags.front.from;
  const c = px(front, 18, 22);
  assert.ok(c.endsWith(',255'), 'opaque paper');
  for (let y = 6; y <= 37; y++) for (let x = 6; x <= 29; x++) assert.equal(px(front, x, y), c, `front centre ${x},${y}`);
  const width0 = (f) => { let n = 0; for (let x = 0; x < 36; x++) if (data[(22 * width + f * 36 + x) * 4 + 3]) n++; return n; };
  assert.equal(width0(s.tags.back.from), 36);
  for (let f = s.tags.flip.from; f <= s.tags.flip.to; f++) assert.ok(width0(f) <= 18, `flip frame ${f} width`);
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
      if (s.layerOf) assert.equal(opaque, 0, `${id}: a layer has no placeholder`);
      else assert.ok(opaque > 0, `${id} frame ${f} is empty`);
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
