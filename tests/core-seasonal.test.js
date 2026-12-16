// v1.2 « saisons réelles »: seasonal placeholders, real-art composition and snow caps (TECH.md § Variantes saisonnières).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local } from './game-helpers.js';
import { SPRITES } from '../src/data/sprites.js';
import { DECORS } from '../src/data/decors.js';
import { SEASON_KEY_COLORS, SEASON_LAYERS, SEASON_LAYER_ORDER } from '../src/data/seasons.js';
import { seasonState } from '../src/game/seasons.js';
import { paintPlaceholder } from '../src/core/assets.js';
import { composeSeasonal, layerCoverage, pixelGroups, seasonRegions, seasonKey } from '../src/core/seasonal.js';
import { snowCapPixels, SNOW } from '../src/core/placeholders/season-kit.js';

const DATES = ['12-11', '01-20', '03-10', '04-15', '06-15', '08-20', '10-15', '11-25'];
const nature = (mmdd) => seasonState(local(2026, 6, 1), { date: mmdd });
const OUTDOOR = ['orchard', 'pond', 'woods', 'meadow'];
const rgb = (d, i) => `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const luma = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];

const cache = new Map();
function paint(id, mmdd) {
  const k = `${id}@${mmdd}`;
  if (!cache.has(k)) cache.set(k, paintPlaceholder(SPRITES[id], id, mmdd ? nature(mmdd) : null));
  return cache.get(k);
}

test('seasonal placeholders: every decor and foreground paints on the 8 reference dates, full frame, no partial alpha', () => {
  for (const d of [...OUTDOOR, 'window']) {
    for (const id of [`bg.${d}`, `fg.${d}`]) {
      const s = SPRITES[id];
      for (const mmdd of DATES) {
        const { data, width, height } = paint(id, mmdd);
        assert.deepEqual([width, height], [s.frameW, s.frameH], `${id} ${mmdd}`);
        let opaque = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] === 255) opaque++;
          else assert.equal(data[i], 0, `${id} ${mmdd} partial alpha`);
        }
        if (id.startsWith('bg.')) assert.equal(opaque, width * height, `${id} ${mmdd} opaque background`);
        else assert.ok(opaque > 0, `${id} ${mmdd}`);
      }
    }
  }
});

test('reference look (season null) = the same painter as before: deterministic, summer-like', () => {
  for (const d of [...OUTDOOR, 'window']) {
    const a = paintPlaceholder(SPRITES[`bg.${d}`], `bg.${d}`, null);
    const b = paintPlaceholder(SPRITES[`bg.${d}`], `bg.${d}`, null);
    assert.deepEqual(a.data, b.data, d);
  }
});

test('the year changes the decors: 11/12 differs from 15/06, the snow whitens the ground', () => {
  for (const d of [...OUTDOOR, 'window']) {
    const id = `bg.${d}`;
    const w = paint(id, '12-11').data;
    const s = paint(id, '06-15').data;
    let diff = 0;
    for (let i = 0; i < w.length; i += 4) if (w[i] !== s[i] || w[i + 1] !== s[i + 1] || w[i + 2] !== s[i + 2]) diff++;
    assert.ok(diff > 2000, `${id}: ${diff} px change between summer and winter`);
  }
  // deep winter: the lower half of the outdoor decors is mostly snow-bright
  for (const d of OUTDOOR) {
    const { data, width } = paint(`bg.${d}`, '01-20');
    let bright = 0;
    let n = 0;
    for (let y = 280; y < 320; y++) {
      for (let x = 0; x < width; x++, n++) if (luma(data, (y * width + x) * 4) > 190) bright++;
    }
    assert.ok(bright / n > 0.5, `${d} 20/01: ${Math.round((100 * bright) / n)} % bright at the bottom`);
  }
});

test('rule 7: the bottom row (repeated on tall phones) is uniform white from snow 0.5, uniform elsewhere for the fg band', () => {
  for (const d of OUTDOOR) {
    for (const mmdd of DATES) {
      const p = nature(mmdd).p;
      const { data, width, height } = paint(`bg.${d}`, mmdd);
      const row = new Set();
      for (let x = 0; x < width; x++) row.add(rgb(data, ((height - 1) * width + x) * 4));
      if (p.snow >= 0.5) assert.deepEqual([...row], [SNOW.base], `bg.${d} ${mmdd} row 319`);
      const fg = paint(`fg.${d}`, mmdd);
      if (p.snow >= 0.5) {
        const frow = new Set();
        for (let x = 0; x < fg.width; x++) {
          const i = ((fg.height - 1) * fg.width + x) * 4;
          if (fg.data[i + 3]) frow.add(rgb(fg.data, i));
        }
        assert.ok([...frow].every((c) => c === SNOW.base), `fg.${d} ${mmdd} bottom row: ${[...frow]}`);
      }
    }
  }
});

test('painters stay fast enough (≤ 400 ms in the test container, 120 ms budget on a phone)', () => {
  for (const d of [...OUTDOOR, 'window']) {
    const t0 = performance.now();
    paintPlaceholder(SPRITES[`bg.${d}`], `bg.${d}`, nature('02-02'));
    const ms = performance.now() - t0;
    assert.ok(ms < 400, `bg.${d}: ${ms.toFixed(0)} ms`);
  }
});

test('snowCapPixels: level 0 untouched, level 1 every other column, level 3 two rows; per frame', () => {
  const W = 16;
  const H = 6;
  const data = new Uint8ClampedArray(W * H * 4);
  for (let f = 0; f < 2; f++) {
    for (let y = 3; y < 6; y++) {
      for (let x = 1; x < 7; x++) {
        const i = (y * W + f * 8 + x) * 4;
        data.set([90, 60, 40, 255], i);
      }
    }
  }
  assert.equal(snowCapPixels(data, W, H, 8, 0), data);
  const top = (out, row) => Array.from({ length: W }, (_, x) => rgb(out, (row * W + x) * 4));
  const l1 = snowCapPixels(data, W, H, 8, 1);
  const r1 = top(l1, 3);
  assert.deepEqual([r1[2], r1[3], r1[4]], [SNOW.light, '#5a3c28', SNOW.light]);
  assert.equal(r1[10], SNOW.light, 'second frame capped too');
  assert.equal(top(l1, 4)[2], '#5a3c28');
  const l3 = snowCapPixels(data, W, H, 8, 3);
  for (let x = 1; x < 7; x++) {
    assert.equal(top(l3, 3)[x], SNOW.light, `l3 top ${x}`);
    assert.equal(top(l3, 4)[x], SNOW.base, `l3 second ${x}`);
  }
  assert.equal(l3[(2 * W + 3) * 4 + 3], 0, 'nothing above the sprite');
});

test('layerCoverage: clamp((v − from) / (full − from)), times and invert', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  near(layerCoverage({ param: 'snow', from: 0.1, full: 0.5 }, { snow: 0.3 }), 0.5);
  assert.equal(layerCoverage({ param: 'snow', from: 0.1, full: 0.5 }, { snow: 0.05 }), 0);
  assert.equal(layerCoverage({ param: 'snow', from: 0.1, full: 0.5 }, { snow: 0.9 }), 1);
  near(layerCoverage({ param: 'fruit', times: 'ripe', from: 0, full: 0.5 }, { fruit: 0.5, ripe: 0.5 }), 0.5);
  near(layerCoverage({ param: 'foliage', invert: true, from: 0.1, full: 0.5 }, { foliage: 0.7 }), 0.5);
  assert.equal(layerCoverage(null, { snow: 1 }), 0);
});

test('pixelGroups: 8-connected groups', () => {
  const W = 6;
  const data = new Uint8ClampedArray(W * 3 * 4);
  for (const [x, y] of [[0, 0], [1, 1], [4, 0], [4, 1], [5, 2]]) data[(y * W + x) * 4 + 3] = 255;
  const g = pixelGroups(data, W, 3);
  assert.equal(g.length, 2);
  assert.deepEqual(g.map((x) => x.pts.length).sort(), [2, 3]);
});

/** Synthetic real base: sky key colours on top, grass below, a water pond. */
function fakeBase() {
  const w = 40;
  const h = 40;
  const data = new Uint8ClampedArray(w * h * 4);
  const put = (x, y, hex) => data.set([1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).concat(255), (y * w + x) * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y < 16) put(x, y, SEASON_KEY_COLORS.sky[Math.min(4, y >> 2)]);
      else if (y >= 26 && y < 34 && x >= 8 && x < 32) put(x, y, SEASON_KEY_COLORS.water[(x + y) % 3]);
      else put(x, y, SEASON_KEY_COLORS.grass[(x * 7 + y) % 3]);
    }
  }
  return { data, width: w, height: h };
}
const opts = (present = {}) => ({ id: 'bg.test', keyColors: SEASON_KEY_COLORS, layers: SEASON_LAYERS, layerOrder: SEASON_LAYER_ORDER, regions: {}, present });

test('composeSeasonal: summer = the base; winter fallbacks = generated snow and ice', () => {
  const base = fakeBase();
  const summer = composeSeasonal(base, nature('07-15'), opts());
  let same = 0;
  for (let i = 0; i < base.data.length; i += 4) if (summer.data[i] === base.data[i] && summer.data[i + 1] === base.data[i + 1] && summer.data[i + 2] === base.data[i + 2]) same++;
  assert.ok(same / (base.data.length / 4) > 0.95, `summer keeps the base (${same})`);
  const winter = composeSeasonal(base, nature('01-20'), opts());
  let snowy = 0;
  let grass = 0;
  for (let y = 16; y < 26; y++) {
    for (let x = 0; x < 40; x++, grass++) if (luma(winter.data, (y * 40 + x) * 4) > 190) snowy++;
  }
  assert.ok(snowy / grass > 0.6, `snow fallback on the grass: ${snowy}/${grass}`);
  let iced = 0;
  for (let y = 27; y < 33; y++) for (let x = 9; x < 31; x++) if (rgb(winter.data, (y * 40 + x) * 4) !== rgb(base.data, (y * 40 + x) * 4)) iced++;
  assert.ok(iced > 60, `ice fallback on the water: ${iced}`);
  for (let i = 3; i < winter.data.length; i += 4) assert.equal(winter.data[i], 255);
});

test('composeSeasonal: a present surface layer is drawn by coverage, and replaces its fallback', () => {
  const base = fakeBase();
  const red = new Uint8ClampedArray(base.data.length);
  for (let i = 0; i < red.length; i += 4) red.set([200, 0, 0, 255], i);
  const frame = { data: red, width: 40, height: 40 };
  const full = composeSeasonal(base, nature('01-20'), opts({ snow: { light: frame, deep: frame } }));
  let reds = 0;
  for (let i = 0; i < full.data.length; i += 4) if (full.data[i] === 200 && full.data[i + 1] === 0) reds++;
  assert.equal(reds, 40 * 40, 'snow 1: the layer covers everything');
  const none = composeSeasonal(base, nature('07-15'), opts({ snow: { light: frame, deep: frame } }));
  for (let i = 0; i < none.data.length; i += 4) assert.ok(!(none.data[i] === 200 && none.data[i + 1] === 0), 'summer: no snow layer');
});

test('regions of the decors: open water of the pond, frosted panes of the Rebord keep clear of the visitors', () => {
  const reg = seasonRegions(DECORS);
  assert.ok(reg['bg.pond'].openWater);
  assert.equal(reg['bg.window'].glass.length, 4);
  const win = DECORS.find((d) => d.id === 'bg.window');
  assert.equal(reg['bg.window'].frostAvoid.length, 1 + win.points.visitors.length);
  assert.equal(seasonKey(null), 'ref');
  assert.equal(seasonKey(nature('12-11')), '12-11!');
});
