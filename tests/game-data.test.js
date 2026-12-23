import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import './game-helpers.js';
import { TUNING } from '../src/data/tuning.js';
import { COLORS, ROBES, ZONES } from '../src/data/colors.js';
import { FOODS, TREATS, ACCESSORIES, TREASURES, SUPPLIES, PLANTS, SPECIALS } from '../src/data/items.js';
import { DECORS, PERCHES } from '../src/data/decors.js';
import { VISITORS } from '../src/data/visitors.js';
import { QUEST_TYPES, MINIGAMES, TRICKS } from '../src/data/quests.js';
import { CALENDAR_EVENTS } from '../src/data/events.js';
import { LEVELS, DAYS_MILESTONES, DAYS_REPEAT } from '../src/data/unlocks.js';
import { SECRETS } from '../src/data/secrets.js';
import { WEEKLY } from '../src/data/weekly.js';
import { findItem } from '../src/game/catalog.js';

const HEX = /^#[0-9a-f]{6}$/;
const unique = (list) => new Set(list.map((x) => x.id)).size === list.length;
const GDD = (readFileSync('docs/GDD.md', 'utf8') + readFileSync('docs/V1.3.md', 'utf8')).replace(/\*/g, '');

test('colors: 42 swatches (3 tones), 8 at start, 4 robes ; v1.1 sources', () => {
  assert.equal(COLORS.length, 42);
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
  assert.equal(COLORS.find((c) => c.id === 'lagoon').days, 24);
  assert.deepEqual(COLORS.find((c) => c.id === 'opal'), { id: 'opal', name: 'Opale', ramp: ['#f8fffc', '#cfeee8', '#8cbcc4'], source: 'carnet', species: 20 });
  const weeklyIds = new Set(WEEKLY.map((w) => w.id));
  for (const c of COLORS.filter((x) => x.source === 'weekly')) assert.ok(weeklyIds.has(c.weekly), c.id);
  for (const c of COLORS.filter((x) => x.source === 'shop' && x.level)) assert.ok(c.price > 0, c.id);
});

test('items: 8 foods (4 treats), 6 supplies, 4 plants, 4 specials, 32 accessories, 22 treasures on 2 shelves', () => {
  assert.equal(FOODS.length, 8);
  assert.deepEqual(TREATS, FOODS.filter((f) => f.treat).map((f) => f.id));
  assert.deepEqual(FOODS.find((f) => f.id === 'item.crepe'), { id: 'item.crepe', name: 'Crêpe', price: 8, satiety: 40, fun: 10, treat: false, event: 'candlemas' });
  assert.deepEqual(SUPPLIES.map((s) => [s.id, s.price, s.level, s.use]), [
    ['item.bubbles', 15, 4, 'bath'],
    ['item.feast', 50, 7, 'feeder'],
    ['seed.sunflower', 40, 9, 'planter'],
    ['seed.teasel', 50, 9, 'planter'],
    ['seed.holly', 60, 9, 'planter'],
    ['seed.elder', 60, 9, 'planter'],
  ]);
  const visitorIds = new Set(VISITORS.map((v) => v.id));
  for (const p of PLANTS) {
    assert.ok(SUPPLIES.some((s) => s.id === p.seed && s.plant === p.id), p.id);
    for (const [id, mult] of Object.entries(p.attracts)) assert.ok(visitorIds.has(id) && mult >= 3, `${p.id} ${id}`);
    assert.ok(GDD.includes(p.fact), `${p.id}: fact verbatim`);
  }
  assert.deepEqual(SPECIALS.map((s) => [s.id, s.price, s.level, s.requires || null]), [
    ['special.musicbox', 800, 16, null],
    ['special.birdhouse1', 500, 15, null],
    ['special.birdhouse2', 700, 15, 'special.birdhouse1'],
    ['special.birdhouse3', 800, 15, 'special.birdhouse2'],
  ]);
  assert.equal(ACCESSORIES.length, 32);
  assert.ok(unique(ACCESSORIES));
  assert.equal(ACCESSORIES.filter((a) => a.slot === 'head').length, 20);
  assert.equal(ACCESSORIES.filter((a) => a.slot === 'neck').length, 12);
  for (const a of ACCESSORIES) {
    assert.ok(a.id.startsWith(`acc.${a.slot}.`), a.id);
    assert.ok(a.the && a.the.length > 3, a.id);
  }
  assert.deepEqual(ACCESSORIES.filter((a) => a.source === 'secret').map((a) => [a.id, a.date]), [
    ['acc.head.catears', '05-15'],
    ['acc.head.xmasstar', '12-25'],
  ]);
  assert.equal(TREASURES.length, 22);
  assert.ok(unique(TREASURES));
  const shelf = (n) => TREASURES.filter((x) => x.shelf === n);
  assert.deepEqual(['C', 'PC', 'R'].map((r) => shelf(1).filter((x) => x.rarity === r).length), [4, 5, 3]);
  assert.deepEqual(['C', 'PC', 'R'].map((r) => shelf(2).filter((x) => x.rarity === r).length), [2, 3, 5]);
  assert.deepEqual(TREASURES.filter((x) => x.nest === false).map((x) => x.id), ['treasure.compass', 'treasure.owlfeather', 'treasure.snowglobe']);
  for (const x of TREASURES) assert.ok(x.phrase.length > 10, x.id);
});

test('decors: 7 decors with every scene point inside 180x320, planter everywhere, birdhouse in the orchard ; 7 perches', () => {
  assert.deepEqual(DECORS.map((d) => d.id), ['bg.orchard', 'bg.pond', 'bg.woods', 'bg.meadow', 'bg.window', 'bg.shore', 'bg.mountain']);
  const inside = (p, what) => assert.ok(p && p.x >= 0 && p.x <= 180 && p.y >= 20 && p.y <= 292, what);
  for (const d of DECORS) {
    const p = d.points;
    for (const k of ['perch', 'nest', 'bath', 'feeder', 'pumpkin', 'planter']) inside(p[k], `${d.id}.${k}`);
    assert.equal(p.visitors.length, 4, d.id);
    p.visitors.forEach((v, i) => inside(v, `${d.id}.visitors[${i}]`));
    assert.ok(p.ground.xMin < p.ground.xMax && p.ground.y >= 220 && p.ground.y <= 292, d.id);
    assert.ok(p.bath.y >= 220, `${d.id} bath on the ground`);
    assert.ok(d.thumb.x >= 0 && d.thumb.x + 60 <= 180 && d.thumb.y >= 0 && d.thumb.y + 60 <= 320, d.id);
    assert.ok(typeof d.ambience === 'string');
    assert.equal(!!p.birdhouse, d.id === 'bg.orchard', `${d.id} birdhouse point`);
  }
  const orchard = DECORS[0].points;
  assert.deepEqual(orchard.perch, { x: 104, y: 176 });
  assert.deepEqual(orchard.ground, { y: 276, xMin: 24, xMax: 156 });
  assert.deepEqual(orchard.visitors, [{ x: 30, y: 276 }, { x: 64, y: 176 }, { x: 150, y: 240 }, { x: 120, y: 276 }]);
  assert.deepEqual(orchard.planter, { x: 88, y: 290 });
  assert.deepEqual(orchard.birdhouse, { x: 28, y: 206 });
  // the roof point of the tits sits on the birdhouse sprite (24x32 above its base), never elsewhere
  assert.equal(DECORS.filter((d) => d.points.birdhouseRoof).length, 1);
  assert.equal(orchard.birdhouseRoof.x, orchard.birdhouse.x);
  assert.ok(orchard.birdhouseRoof.y < orchard.birdhouse.y && orchard.birdhouseRoof.y > orchard.birdhouse.y - 32);
  assert.deepEqual(DECORS.map((d) => [d.level, d.price]), [[1, 0], [3, 250], [5, 450], [7, 700], [12, 2000], [9, 900], [14, 1500]]);
  assert.equal(DECORS[4].particlesMaxY, 200);
  assert.deepEqual(PERCHES.map((p) => p.id), ['perch.branch', 'perch.log', 'perch.ring', 'perch.swing', 'perch.teacup', 'perch.cherry', 'perch.moon']);
});

test('visitors: 44 species (the 28 of the GDD, 16 of V1.3.md, owl last), verbatim anecdotes, valid sound signatures', () => {
  assert.deepEqual(VISITORS.map((v) => v.id), [
    'visitor.robin', 'visitor.bluetit', 'visitor.sparrow', 'visitor.blackbird', 'visitor.nuthatch', 'visitor.chaffinch',
    'visitor.wagtail', 'visitor.moorhen', 'visitor.goldfinch', 'visitor.skylark', 'visitor.swallow', 'visitor.jay',
    'visitor.woodpecker', 'visitor.kingfisher', 'visitor.goldcrest',
    'visitor.greattit', 'visitor.wren', 'visitor.longtailedtit', 'visitor.bullfinch', 'visitor.starling', 'visitor.brambling',
    'visitor.fieldfare', 'visitor.siskin', 'visitor.grebe', 'visitor.greenwoodpecker', 'visitor.blackcap', 'visitor.redstart',
    'visitor.herringgull', 'visitor.oystercatcher', 'visitor.cormorant', 'visitor.turnstone', 'visitor.egret', 'visitor.heron',
    'visitor.puffin', 'visitor.chough', 'visitor.nutcracker', 'visitor.snowfinch', 'visitor.accentor', 'visitor.ringouzel',
    'visitor.wallcreeper', 'visitor.hoopoe', 'visitor.treecreeper', 'visitor.barnowl',
    'visitor.owl',
  ]);
  const decorIds = new Set([...DECORS.map((d) => d.id), '*']);
  for (const v of VISITORS) {
    assert.ok(v.name && v.latin && v.anecdote.length > 40 && v.season, v.id);
    assert.ok(GDD.includes(v.anecdote), `${v.id}: anecdote verbatim from the GDD`);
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
  assert.deepEqual(DECORS.map((d) => count(d.id)), [18, 9, 14, 13, 11, 9, 9]);
  assert.deepEqual(VISITORS.find((v) => v.id === 'visitor.swallow').months, [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(VISITORS.find((v) => v.id === 'visitor.grebe').signature, { wave: 'sine', notes: [[3200, 3000, 40, 10]], repeat: 12, vibratoHz: 20 });
  // drumming: 15 knocks / s during 1 s
  const w = VISITORS.find((v) => v.id === 'visitor.woodpecker').signature;
  assert.equal(w.repeat * (w.notes[0][2] + w.notes[0][3]), 1005);
});

test('quests, events, unlocks, tuning, weekly: complete and consistent', () => {
  assert.equal(QUEST_TYPES.length, 23);
  assert.deepEqual(MINIGAMES.filter((g) => g.since).map((g) => [g.id, g.since, g.level, g.hard]), [
    ['quiz', '1.3', 4, undefined],
    ['cozy', '1.3', 6, undefined],
    ['voyage', '1.3', 10, undefined],
  ]);
  assert.ok(MINIGAMES.every((g) => g.durationSec > 0 && (!g.hard || g.hard.durationSec >= g.durationSec)));
  assert.deepEqual(MINIGAMES.filter((g) => !g.since).map((g) => [g.id, g.level, g.hard.name, g.hard.level]), [
    ['berries', 1, 'Averse', 11],
    ['echo', 3, 'Chœur', 13],
    ['hide', 5, 'Grand cache-cache', 14],
    ['pairs', 8, 'Grand jeu', 15],
  ]);
  assert.deepEqual(TRICKS.map((tr) => tr.id), ['dance', 'bow', 'spin', 'concert', 'wave', 'finale']);
  assert.deepEqual(CALENDAR_EVENTS.map((e) => e.id), ['winter', 'candlemas', 'valentine', 'spring', 'swallows', 'perseids', 'pumpkins', 'birthday', 'monthly', 'secret']);
  assert.deepEqual(LEVELS.map((l) => l.level), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.deepEqual(TUNING.friendship.levels, [0, 40, 150, 270, 450, 650, 950, 1250, 1650, 2050, 2550, 3050, 3650, 4250, 4950, 5650, 6350, 7050, 7850, 8650]);
  for (const l of LEVELS.filter((x) => x.level >= 11)) assert.ok(l.gifts.some((g) => g.kind === 'letter' && g.level === l.level), `level ${l.level} letter`);
  const specs = [
    ...LEVELS.flatMap((l) => l.gifts),
    ...DAYS_MILESTONES.flatMap((m) => m.rewards),
    ...DAYS_REPEAT.rewards,
    ...CALENDAR_EVENTS.flatMap((e) => e.gift),
    ...TUNING.carnet.milestones.flatMap((m) => m.rewards),
    ...WEEKLY.flatMap((w) => w.reward),
    ...SECRETS.flatMap((s) => s.gifts || []),
    ...Object.values(TUNING.medals.rewards).flat(),
  ];
  for (const s of specs) {
    if (['color', 'acc', 'perch', 'decor', 'food', 'supply', 'special'].includes(s.kind)) assert.ok(findItem(s.id), s.id);
    if (s.kind === 'treasure' && s.id) assert.ok(findItem(s.id), s.id);
  }
  // every unique object has a way to be obtained
  const given = new Set(specs.map((s) => s.id).filter(Boolean));
  for (const a of ACCESSORIES.filter((x) => ['days', 'level', 'weekly'].includes(x.source))) assert.ok(given.has(a.id), a.id);
  for (const c of COLORS.filter((x) => ['days', 'level', 'weekly', 'carnet'].includes(x.source))) assert.ok(given.has(c.id), c.id);
  assert.deepEqual(DAYS_MILESTONES.map((m) => m.days), [2, 3, 5, 7, 10, 14, 19, 24, 30, 34, 40, 46, 53, 60, 67, 75, 83, 90, 100, 365]);
  assert.equal(DAYS_MILESTONES.find((m) => m.days === 90).concert, true);
  assert.deepEqual([DAYS_REPEAT.after, DAYS_REPEAT.every], [100, 10]);
  assert.equal(WEEKLY.length, 12);
  assert.ok(unique(WEEKLY));
  assert.equal(TUNING.needs.floor, 20);
  assert.equal(TUNING.visitor.nightChance, 0.08);
});

test('secret dates: the two GDD entries ; « chatChoux » only in secrets.js', () => {
  assert.deepEqual(SECRETS.map((s) => [s.month, s.day, s.giftAccessory, s.signed]), [
    [5, 15, 'acc.head.catears', true],
    [12, 25, 'acc.head.xmasstar', true],
  ]);
  for (const s of SECRETS) {
    assert.ok(s.hello.includes('chatChoux') && s.title && s.message.includes('\n\n'));
    assert.ok(GDD.includes(s.hello), 'hello verbatim');
  }
  for (const f of readdirSync('src/data')) {
    if (f === 'secrets.js' || !f.endsWith('.js')) continue;
    assert.ok(!readFileSync(`src/data/${f}`, 'utf8').includes('chatChoux'), f);
  }
});
