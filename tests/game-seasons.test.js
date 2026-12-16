// v1.2 « saisons réelles » (GDD §4.9, ARCHITECTURE.md § Saisons): the nature calendar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local } from './game-helpers.js';
import { SEASON_KEYS, SEASON_STAGES, SEASON_RAMPS, SEASON_MATERIALS, SEASON_KEY_COLORS, SEASON_LAYERS, SEASON_LAYER_ORDER } from '../src/data/seasons.js';
import { seasonState, seasonStateOf, paramAt, stageAt, mmddToDoy, doyToMmdd, doyOf, parseSeasonDate, stageWeight, YEAR_DAYS } from '../src/game/seasons.js';
import { REFERENCE_RAMPS } from '../src/core/placeholders/season-kit.js';
import { getAmbience, isSnowDay, snowCapLevel, windowWarmAlpha, leafStage } from '../src/game/ambience.js';
import { newGame } from './game-helpers.js';

const at = (y, m, d, h = 12) => seasonState(local(y, m, d, h));
const near = (a, b, eps = 0.006) => Math.abs(a - b) <= eps;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

test('milestones: sorted, existing MM-DD, values in [0, 1], known stages and ramps', () => {
  const valid = (mmdd) => {
    const [m, d] = mmdd.split('-').map(Number);
    return /^\d\d-\d\d$/.test(mmdd) && m >= 1 && m <= 12 && d >= 1 && d <= MONTH_DAYS[m - 1];
  };
  for (const [k, list] of Object.entries(SEASON_KEYS)) {
    assert.ok(list.length >= 2, k);
    let prev = -1;
    for (const [d, v] of list) {
      assert.ok(valid(d), `${k} ${d}`);
      assert.ok(mmddToDoy(d) > prev, `${k} sorted at ${d}`);
      prev = mmddToDoy(d);
      assert.ok(v >= 0 && v <= 1, `${k} ${d} = ${v}`);
    }
  }
  assert.equal(Object.keys(SEASON_KEYS).length, 19);
  for (const [k, list] of Object.entries(SEASON_STAGES)) {
    let prev = -1;
    for (const [d, st] of list) {
      assert.ok(valid(d), `${k} ${d}`);
      assert.ok(mmddToDoy(d) > prev, `${k} sorted at ${d}`);
      prev = mmddToDoy(d);
      for (const [mat, track] of Object.entries(SEASON_MATERIALS)) if (track === k) assert.ok(SEASON_RAMPS[mat][st], `${mat}.${st}`);
    }
  }
  for (const [mat, stages] of Object.entries(SEASON_RAMPS)) {
    const lens = new Set(Object.values(stages).map((r) => r.length));
    assert.equal(lens.size, 1, `${mat}: ramps of the same length`);
    for (const r of Object.values(stages)) for (const c of r) assert.match(c, /^#[0-9a-f]{6}$/);
  }
});

test('key colours = summer / clear ramps, and the painters reference look uses them', () => {
  for (const [mat, keys] of Object.entries(SEASON_KEY_COLORS)) {
    assert.deepEqual(keys, SEASON_RAMPS[mat][mat === 'water' ? 'clear' : 'summer'], mat);
    assert.deepEqual(REFERENCE_RAMPS[mat], keys, `season-kit reference ${mat}`);
  }
});

test('layers: coverage rules and composition order (TECH.md)', () => {
  const tags = new Set();
  for (const [name, def] of Object.entries(SEASON_LAYERS)) {
    assert.ok(['surface', 'elements'].includes(def.kind), name);
    for (const [tag, r] of Object.entries(def.tags)) {
      assert.ok(SEASON_KEYS[r.param], `${name}.${tag} param`);
      assert.ok(r.full > r.from, `${name}.${tag} from < full`);
      tags.add(`${name}.${tag}`);
    }
  }
  assert.deepEqual([...SEASON_LAYER_ORDER].sort(), [...tags].sort());
  assert.ok(SEASON_LAYER_ORDER.indexOf('snow.deep') < SEASON_LAYER_ORDER.indexOf('flowers.bulbs'), 'bulbs on the snow');
  assert.ok(SEASON_LAYER_ORDER.indexOf('snow.deep') < SEASON_LAYER_ORDER.indexOf('fruit.windfall'), 'windfall apples on the snow');
  assert.equal(SEASON_LAYER_ORDER[SEASON_LAYER_ORDER.length - 1], 'frost.frost');
});

test('day of the year: reference year, 29/02 = 58.5, round trip', () => {
  assert.equal(doyOf(1, 1), 0);
  assert.equal(doyOf(3, 1), 59);
  assert.equal(doyOf(12, 31), 364);
  assert.equal(doyOf(2, 29), 58.5);
  for (let d = 0; d < YEAR_DAYS; d++) assert.equal(mmddToDoy(doyToMmdd(d)), d);
  assert.equal(doyToMmdd(365), '01-01');
});

test('continuity: no parameter moves more than 0.08 a day (documented exceptions only)', () => {
  for (const [k, list] of Object.entries(SEASON_KEYS)) {
    for (let d = 0; d < YEAR_DAYS; d++) {
      const a = paramAt(list, d);
      const b = paramAt(list, (d + 1) % YEAR_DAYS);
      if (k === 'ripe' && doyToMmdd(d) === '05-31') {
        // ripe drops 1 → 0 the day nothing is on the tree nor on the ground
        assert.equal(paramAt(SEASON_KEYS.fruit, d + 1), 0);
        assert.equal(paramAt(SEASON_KEYS.windfall, d + 1), 0);
        continue;
      }
      assert.ok(Math.abs(b - a) <= 0.08 + 1e-9, `${k} ${doyToMmdd(d)} → +1: ${a.toFixed(3)} → ${b.toFixed(3)}`);
    }
  }
});

test('continuity of the colour stages: the fade moves at most 0.08 a day (leaf 24/03: foliage = 0)', () => {
  for (const [k, list] of Object.entries(SEASON_STAGES)) {
    const names = [...new Set(list.map(([, s]) => s))];
    for (let d = 0; d < YEAR_DAYS; d++) {
      const a = stageAt(list, d);
      const b = stageAt(list, (d + 1) % YEAR_DAYS);
      const delta = names.reduce((s, n) => s + Math.abs(stageWeight(a, n) - stageWeight(b, n)), 0) / 2;
      if (k === 'leaf' && doyToMmdd(d) === '03-24') {
        assert.equal(paramAt(SEASON_KEYS.foliage, d + 1), 0);
        continue;
      }
      assert.ok(delta <= 0.08 + 1e-9, `${k} ${doyToMmdd(d)}: ${delta.toFixed(3)}`);
    }
  }
});

test('11/12 (PO acceptance): winter, half-white ground, bare trees, frost everywhere', () => {
  const s = at(2026, 12, 11);
  assert.equal(s.key, '12-11');
  assert.equal(s.date, '2026-12-11');
  assert.equal(s.season, 'winter');
  assert.equal(s.forced, false);
  const p = s.p;
  assert.ok(p.snow >= 0.4 && p.snow <= 0.5, `snow ${p.snow}`);
  assert.equal(p.foliage, 0);
  assert.ok(p.frost >= 0.8, `frost ${p.frost}`);
  const want = { cold: 0.8, snow: 0.44, snowfall: 0.38, frost: 0.83, ice: 0.12, windfall: 0.71, fallen: 0.73, berries: 0.94 };
  for (const [k, v] of Object.entries(want)) assert.ok(near(p[k], v), `${k} ${p[k]} ≈ ${v}`);
  assert.deepEqual([s.stages.sky.from, s.stages.sky.to], ['winter', 'winter']);
  assert.deepEqual([s.stages.grass.from, s.stages.grass.to], ['winter', 'winter']);
  assert.equal(s.stages.water.from, 'clear');
  assert.equal(s.stages.water.to, 'cold');
  assert.ok(near(s.stages.water.t, 0.7, 0.01), `water t ${s.stages.water.t}`);
  assert.deepEqual(s.ramps.sky.to, SEASON_RAMPS.sky.winter);
  assert.ok(Object.isFrozen(s) && Object.isFrozen(s.p) && Object.isFrozen(s.ramps.sky));
});

test('reference dates of the year', () => {
  assert.equal(at(2027, 1, 15).p.snow, 1);
  assert.equal(at(2027, 1, 15).p.cold, 1);
  assert.equal(at(2027, 4, 15).p.blossom, 1);
  assert.equal(at(2027, 4, 15).season, 'spring');
  assert.equal(at(2027, 6, 15).p.summerFlowers, 1);
  assert.equal(at(2027, 6, 15).p.snow, 0);
  const g = at(2027, 8, 25).stages.grass;
  assert.equal(g.from, 'golden');
  assert.equal(g.to, 'golden');
  assert.equal(at(2027, 9, 15).p.fruit, 1);
  assert.equal(at(2027, 9, 15).p.ripe, 1);
  assert.equal(at(2026, 11, 28).p.foliage, 0);
  assert.equal(at(2027, 7, 15).p.foliage, 1);
  assert.equal(at(2027, 7, 15).p.cold, 0);
});

test('same MM-DD of different years → same state; game day rolls over at 4 h', () => {
  const a = at(2026, 12, 11);
  const b = at(2031, 12, 11);
  assert.deepEqual(a.p, b.p);
  assert.deepEqual(a.stages, b.stages);
  assert.equal(a.key, b.key);
  assert.notEqual(a.date, b.date);
  assert.equal(seasonState(local(2026, 12, 12, 3, 59)).key, '12-11');
  assert.equal(seasonState(local(2026, 12, 12, 4, 0)).key, '12-12');
  assert.equal(at(2026, 12, 11), at(2026, 12, 11, 20), 'memoised: same object');
});

test('29/02 lies between 28/02 and 01/03', () => {
  const a = at(2027, 2, 28).p;
  const m = at(2028, 2, 29).p;
  const b = at(2027, 3, 1).p;
  assert.equal(at(2028, 2, 29).doy, 58.5);
  for (const k of Object.keys(a)) {
    const lo = Math.min(a[k], b[k]) - 1e-4;
    const hi = Math.max(a[k], b[k]) + 1e-4;
    assert.ok(m[k] >= lo && m[k] <= hi, `${k}: ${a[k]} ≤ ${m[k]} ≤ ${b[k]}`);
  }
});

test('debug date option: season name, MM-DD, YYYY-MM-DD; invalid → real date', () => {
  const now = local(2026, 12, 11, 12);
  assert.equal(seasonState(now, { date: 'winter' }).key, '01-15');
  assert.equal(seasonState(now, { date: 'spring' }).key, '04-15');
  assert.equal(seasonState(now, { date: 'summer' }).key, '07-15');
  assert.equal(seasonState(now, { date: 'autumn' }).key, '10-15');
  const f = seasonState(now, { date: '04-15' });
  assert.equal(f.forced, true);
  assert.equal(f.date, '2026-04-15');
  assert.equal(seasonState(now, { date: '2027-01-15' }).date, '2027-01-15');
  for (const bad of ['13-01', '02-30', 'hiver', '2027-02-29', 'x', '']) {
    const s = seasonState(now, { date: bad });
    assert.equal(s.key, '12-11', bad);
    assert.equal(s.forced, false, bad);
  }
  assert.ok(parseSeasonDate('02-29'));
  assert.equal(parseSeasonDate('2027-02-29'), null);
  assert.notEqual(seasonStateOf(2026, 12, 11, true), seasonStateOf(2026, 12, 11, false));
});

// --- ambience of the day (GDD §4.9 « Ce qui change à l'écran ») ---

test('snow days: never from 10/03 to 25/11, every day of the Fêtes d’hiver, about snowfall otherwise', () => {
  for (const seed of [1, 1234, 98765]) {
    const { state } = newGame({ seed });
    for (let t = local(2027, 3, 10, 12); t <= local(2027, 11, 25, 12); t += 24 * 3600 * 1000) {
      assert.equal(isSnowDay(state, t), false, new Date(t).toISOString());
    }
    for (let d = 15; d <= 31; d++) assert.equal(isSnowDay(state, local(2026, 12, d, 12)), true, `12-${d}`);
    for (let d = 1; d <= 2; d++) assert.equal(isSnowDay(state, local(2027, 1, d, 12)), true, `01-${d}`);
  }
  // January: snowfall ≈ 0.6 → between a third and nine tenths of the days over many seeds
  let snowy = 0;
  let n = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const { state } = newGame({ seed });
    for (let d = 5; d <= 31; d++, n++) if (isSnowDay(state, local(2027, 1, d, 12))) snowy++;
  }
  const want = seasonState(local(2027, 1, 18)).p.snowfall;
  assert.ok(Math.abs(snowy / n - want) < 0.12, `${snowy}/${n} vs ${want}`);
});

test('ambience on reference dates: particles, caps, breath, steam, leaf colour', () => {
  const { state } = newGame();
  state.decor = 'bg.orchard';
  const a = (m, d, h = 10, y = m >= 11 ? 2026 : 2027) => getAmbience(state, local(y, m, d, h));
  // 11/12 at 10 h (PO): winter, caps level 1, breath, puff, steam
  const w = a(12, 11);
  assert.equal(w.season, 'winter');
  assert.equal(w.nature.key, '12-11');
  assert.equal(w.snowCap, 1);
  assert.equal(w.breath, true);
  assert.equal(w.puff, true);
  assert.equal(w.steam, true);
  assert.equal(w.windowWarm, 0);
  assert.equal(a(12, 11, 15).breath, false, 'cold 0.8 < 0.85: breath only in the morning');
  assert.equal(a(1, 15, 15).breath, true, 'cold 1: all day');
  assert.equal(a(1, 15, 23).breath, false, 'not at night');
  assert.equal(a(1, 15).snowCap, 3);
  // spring blossom: petals, faster at the peak
  const s = a(4, 15);
  assert.equal(s.particles, 'petals');
  assert.equal(s.particleEverySec, 0.8);
  assert.equal(s.breath, false);
  assert.equal(s.snowCap, 0);
  // autumn: golden leaves then russet ones
  assert.equal(a(10, 1).particles, 'leaves');
  assert.equal(a(10, 1).leafStage, 'golden');
  assert.equal(a(11, 5).leafStage, 'russet');
  // summer night: fireflies, up to 7
  const f = a(7, 10, 20);
  assert.equal(f.particles, 'fireflies');
  assert.equal(f.fireflyMax, 7);
  assert.equal(a(6, 1, 20).fireflyMax < 7, true);
  assert.equal(a(7, 10).steam, false);
});

test('Rebord de fenêtre: indoors, no breath nor puff, warm veil when cold', () => {
  const { state } = newGame();
  state.decor = 'bg.window';
  for (const [m, d, y] of [[12, 11, 2026], [1, 15, 2027], [2, 10, 2027]]) {
    for (const h of [8, 10, 15, 20]) {
      const a = getAmbience(state, local(y, m, d, h));
      assert.equal(a.indoor, true);
      assert.equal(a.breath, false, `${d}/${m} ${h} h`);
      assert.equal(a.puff, false, `${d}/${m} ${h} h`);
    }
  }
  assert.equal(getAmbience(state, local(2027, 1, 15)).windowWarm, 0.06);
  assert.equal(getAmbience(state, local(2026, 12, 11)).windowWarm, 0.048);
  assert.equal(getAmbience(state, local(2027, 7, 15)).windowWarm, 0);
});

test('helpers: snow cap levels, warm veil threshold, leaf stage', () => {
  assert.deepEqual([0, 0.14, 0.15, 0.44, 0.45, 0.74, 0.75, 1].map(snowCapLevel), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(windowWarmAlpha({ p: { cold: 0.39 } }), 0);
  assert.equal(windowWarmAlpha({ p: { cold: 0.5 } }), 0.03);
  assert.equal(leafStage(null), 'golden');
  assert.equal(leafStage({ stages: { leaf: { from: 'golden', to: 'russet', t: 0.6 } } }), 'russet');
  assert.equal(leafStage({ stages: { leaf: { from: 'golden', to: 'russet', t: 0.4 } } }), 'golden');
});

test('forced season date (debug): only the rendering, not the day', () => {
  const { state } = newGame();
  const now = local(2026, 12, 11, 10);
  const a = getAmbience(state, now, { seasonDate: '07-15' });
  assert.equal(a.season, 'summer');
  assert.equal(a.nature.forced, true);
  assert.equal(a.snowCap, 0);
  assert.equal(a.breath, false);
});
