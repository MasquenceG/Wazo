import { test } from 'node:test';
import assert from 'node:assert/strict';
import './game-helpers.js';
import { TUNING } from '../src/data/tuning.js';
import { COLORS, ROBES, ZONES } from '../src/data/colors.js';
import { FOODS, TREATS, ACCESSORIES, TREASURES } from '../src/data/items.js';
import { DECORS, PERCHES } from '../src/data/decors.js';
import { VISITORS } from '../src/data/visitors.js';
import { QUEST_TYPES } from '../src/data/quests.js';
import { CALENDAR_EVENTS } from '../src/data/events.js';
import { LEVELS, DAYS_MILESTONES, DAYS_REPEAT } from '../src/data/unlocks.js';
import { SECRETS } from '../src/data/secrets.js';
import { findItem } from '../src/game/catalog.js';

const HEX = /^#[0-9a-f]{6}$/;
const unique = (list) => new Set(list.map((x) => x.id)).size === list.length;

test('colors: 21 swatches (3 tones), 8 at start, 4 robes', () => {
  assert.equal(COLORS.length, 21);
  assert.ok(unique(COLORS));
  for (const c of COLORS) {
    assert.equal(c.ramp.length, 3, c.id);
    for (const h of c.ramp) assert.match(h, HEX, c.id);
  }
  assert.equal(COLORS.filter((c) => c.source === 'start').length, 8);
  assert.equal(ROBES.length, 4);
  const ids = new Set(COLORS.map((c) => c.id));
  for (const r of ROBES) for (const z of ZONES) assert.ok(ids.has(r.palette[z]), `${r.id}.${z}`);
  assert.deepEqual(COLORS.find((c) => c.id === 'night').ramp, ['#7f8fcf', '#46509a', '#262c5e']);
});

test('items: 7 foods (4 treats), 18 accessories (10 head, 8 neck), 12 treasures (4 C, 5 PC, 3 R)', () => {
  assert.equal(FOODS.length, 7);
  assert.deepEqual(TREATS, FOODS.filter((f) => f.treat).map((f) => f.id));
  assert.equal(ACCESSORIES.length, 18);
  assert.ok(unique(ACCESSORIES));
  assert.equal(ACCESSORIES.filter((a) => a.slot === 'head').length, 10);
  assert.equal(ACCESSORIES.filter((a) => a.slot === 'neck').length, 8);
  for (const a of ACCESSORIES) {
    assert.ok(a.id.startsWith(`acc.${a.slot}.`), a.id);
    assert.ok(a.the && a.the.length > 3, a.id);
  }
  assert.equal(TREASURES.length, 12);
  assert.ok(unique(TREASURES));
  assert.deepEqual(['C', 'PC', 'R'].map((r) => TREASURES.filter((x) => x.rarity === r).length), [4, 5, 3]);
  for (const x of TREASURES) assert.ok(x.phrase.length > 10, x.id);
});

test('decors: 4 decors with every scene point inside 180x320, 4 perches', () => {
  assert.deepEqual(DECORS.map((d) => d.id), ['bg.orchard', 'bg.pond', 'bg.woods', 'bg.meadow']);
  const inside = (p, what) => assert.ok(p && p.x >= 0 && p.x <= 180 && p.y >= 20 && p.y <= 292, what);
  for (const d of DECORS) {
    const p = d.points;
    for (const k of ['perch', 'nest', 'bath', 'feeder', 'pumpkin']) inside(p[k], `${d.id}.${k}`);
    assert.equal(p.visitors.length, 4, d.id);
    p.visitors.forEach((v, i) => inside(v, `${d.id}.visitors[${i}]`));
    assert.ok(p.ground.xMin < p.ground.xMax && p.ground.y >= 220 && p.ground.y <= 292, d.id);
    assert.ok(p.bath.y >= 220, `${d.id} bath on the ground`);
    assert.ok(d.thumb.x >= 0 && d.thumb.x + 60 <= 180 && d.thumb.y >= 0 && d.thumb.y + 60 <= 320, d.id);
    assert.ok(typeof d.ambience === 'string');
  }
  const orchard = DECORS[0].points;
  assert.deepEqual(orchard.perch, { x: 104, y: 176 });
  assert.deepEqual(orchard.ground, { y: 276, xMin: 24, xMax: 156 });
  assert.deepEqual(orchard.visitors, [{ x: 30, y: 276 }, { x: 70, y: 170 }, { x: 150, y: 240 }, { x: 120, y: 276 }]);
  assert.deepEqual(DECORS.map((d) => [d.level, d.price]), [[1, 0], [3, 250], [5, 450], [7, 700]]);
  assert.deepEqual(PERCHES.map((p) => p.id), ['perch.branch', 'perch.log', 'perch.ring', 'perch.swing']);
});

test('visitors: 16 species of the GDD, verbatim anecdotes, valid sound signatures', () => {
  assert.deepEqual(VISITORS.map((v) => v.id), [
    'visitor.robin', 'visitor.bluetit', 'visitor.sparrow', 'visitor.blackbird', 'visitor.nuthatch', 'visitor.chaffinch',
    'visitor.wagtail', 'visitor.moorhen', 'visitor.goldfinch', 'visitor.skylark', 'visitor.swallow', 'visitor.jay',
    'visitor.woodpecker', 'visitor.kingfisher', 'visitor.goldcrest', 'visitor.owl',
  ]);
  const decorIds = new Set([...DECORS.map((d) => d.id), '*']);
  for (const v of VISITORS) {
    assert.ok(v.name && v.latin && v.anecdote.length > 40 && v.season, v.id);
    for (const [d, r] of Object.entries(v.decors)) {
      assert.ok(decorIds.has(d), `${v.id} ${d}`);
      assert.ok(['C', 'PC', 'R'].includes(r), v.id);
    }
    assert.ok(v.months.length >= 1 && v.months.every((m) => m >= 1 && m <= 12), v.id);
    const s = v.signature;
    assert.ok(['sine', 'triangle', 'square', 'noise'].includes(s.wave), v.id);
    assert.ok(Array.isArray(s.notes) && s.notes.length >= 1, v.id);
    for (const n of s.notes) {
      assert.equal(n.length, 4, v.id);
      assert.ok(n.every((x) => typeof x === 'number' && x >= 0), v.id);
      assert.ok(n[2] > 0, v.id);
    }
    assert.ok(Number.isInteger(s.repeat) && s.repeat >= 1, v.id);
    assert.ok(typeof s.vibratoHz === 'number' && s.vibratoHz >= 0, v.id);
  }
  const k = VISITORS.find((v) => v.id === 'visitor.kingfisher');
  assert.equal(k.anecdote, "Le bleu éclatant de son dos ne vient pas d'un pigment : c'est la structure microscopique de ses plumes qui joue avec la lumière.");
  const count = (decor) => VISITORS.filter((v) => !v.night && v.decors[decor]).length;
  assert.deepEqual(DECORS.map((d) => count(d.id)), [6, 4, 7, 7]);
  assert.deepEqual(VISITORS.find((v) => v.id === 'visitor.swallow').months, [4, 5, 6, 7, 8, 9]);
  // drumming: 15 knocks / s during 1 s
  const w = VISITORS.find((v) => v.id === 'visitor.woodpecker').signature;
  assert.equal(w.repeat * (w.notes[0][2] + w.notes[0][3]), 1005);
});

test('quests, events, unlocks, tuning: complete and consistent', () => {
  assert.equal(QUEST_TYPES.length, 15);
  assert.deepEqual(CALENDAR_EVENTS.map((e) => e.id), ['winter', 'valentine', 'swallows', 'perseids', 'pumpkins', 'birthday', 'monthly', 'secret']);
  assert.deepEqual(LEVELS.map((l) => l.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const levels = TUNING.friendship.levels;
  assert.deepEqual(levels, [0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900]);
  const specs = [
    ...LEVELS.flatMap((l) => l.gifts),
    ...DAYS_MILESTONES.flatMap((m) => m.rewards),
    ...DAYS_REPEAT.rewards,
    ...CALENDAR_EVENTS.flatMap((e) => e.gift),
    ...TUNING.carnet.milestones.flatMap((m) => m.rewards),
  ];
  for (const s of specs) {
    if (['color', 'acc', 'perch', 'decor', 'food'].includes(s.kind)) assert.ok(findItem(s.id), s.id);
  }
  assert.deepEqual(SECRETS, []);
  assert.equal(TUNING.needs.floor, 20);
  assert.equal(TUNING.visitor.nightChance, 0.08);
});
