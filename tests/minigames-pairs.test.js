import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES } from '../src/data/sprites.js';
import { VISITORS } from '../src/data/visitors.js';
import { mulberry32 } from '../src/game/rng.js';
import { fakeHost, lastHud, runUntil, stubCtx, COLLECTION, fakeSignature } from './minigames-helpers.js';
import pairs from '../src/minigames/pairs.js';
import { pairsParams } from '../src/game/minigame-rules.js';
import { makeText } from '../src/minigames/common.js';
import {
  pickFaces, dealDeck, cardSlots, cardAt, createPairsRun, flipCard, hideOpen, fullId, faceKind, shuffle,
} from '../src/minigames/pairs-logic.js';

const N = pairsParams('normal');
const C = pairsParams('challenge');
const has = (id) => !!SPRITES[id];
const ids = (faces) => faces.map((f) => f.id);

// ---------------------------------------------------------------------------
// Faces
// ---------------------------------------------------------------------------

test('faces: observed species first, then owned treasures, then foods; never twice the same', () => {
  const six = pickFaces(COLLECTION, 6, mulberry32(1), { has });
  assert.equal(six.length, 6);
  assert.deepEqual(six.slice(0, 5).map((f) => f.kind), ['species', 'species', 'species', 'species', 'species']);
  assert.deepEqual(new Set(ids(six.slice(0, 5))), new Set(COLLECTION.species));
  assert.equal(six[5].kind, 'treasure');
  assert.ok(COLLECTION.treasures.includes(six[5].id));
  const eight = pickFaces(COLLECTION, 8, mulberry32(1), { has });
  assert.deepEqual(eight.map((f) => f.kind), [...Array(5).fill('species'), 'treasure', 'treasure', 'treasure']);
  const ten = pickFaces(COLLECTION, 10, mulberry32(1), { has });
  assert.deepEqual(ten.slice(8).map((f) => f.kind), ['food', 'food']);
  assert.ok(ten.slice(8).every((f) => COLLECTION.foods.includes(f.id)));
  for (const list of [six, eight, ten]) assert.equal(new Set(ids(list)).size, list.length);
});

test('faces: enough species → only species, a seeded random subset', () => {
  const species = VISITORS.slice(0, 12).map((v) => v.id);
  const a = pickFaces({ species, treasures: ['treasure.key'], foods: ['item.apple'] }, 6, mulberry32(5), { has });
  assert.ok(a.every((f) => f.kind === 'species' && species.includes(f.id)));
  assert.deepEqual(ids(pickFaces({ species }, 6, mulberry32(5), { has })), ids(a)); // same seed, same faces
  const seen = new Set();
  for (let s = 0; s < 20; s++) for (const f of pickFaces({ species }, 6, mulberry32(s), { has })) seen.add(f.id);
  assert.ok(seen.size >= 10, 'different games show different birds');
});

test('faces: short ids, duplicates, unknown sprites and a missing collection are handled', () => {
  assert.equal(fullId('robin', 'visitor.'), 'visitor.robin');
  assert.equal(fullId('visitor.robin', 'visitor.'), 'visitor.robin');
  assert.deepEqual(['visitor.jay', 'treasure.key', 'item.cake'].map(faceKind), ['species', 'treasure', 'food']);
  const f = pickFaces({ species: ['robin', 'visitor.robin', 'visitor.dodo', null], treasures: ['key'], foods: [] }, 2, mulberry32(2), { has });
  assert.deepEqual(f, [{ id: 'visitor.robin', kind: 'species' }, { id: 'treasure.key', kind: 'treasure' }]);
  // too short: the extra ids complete the deal, still without duplicates
  const extra = ['item.apple', 'visitor.robin', 'item.cake'];
  const g = pickFaces({ species: ['visitor.robin'] }, 3, mulberry32(3), { has, extra });
  assert.equal(g[0].id, 'visitor.robin');
  assert.deepEqual(new Set(ids(g.slice(1))), new Set(['item.apple', 'item.cake']));
  assert.equal(pickFaces(null, 4, mulberry32(4), { has, extra: ['item.apple', 'item.cookie', 'item.suet', 'item.cake', 'item.raspberry'] }).length, 4);
});

// ---------------------------------------------------------------------------
// Deal, layout, flips
// ---------------------------------------------------------------------------

test('deal: every face exactly twice, shuffled, reproducible from the seed', () => {
  for (const n of [6, 8]) {
    const deck = dealDeck(n, mulberry32(9));
    assert.equal(deck.length, 2 * n);
    for (let f = 0; f < n; f++) assert.equal(deck.filter((x) => x === f).length, 2);
    assert.deepEqual(dealDeck(n, mulberry32(9)), deck);
  }
  let moved = 0;
  for (let s = 0; s < 10; s++) if (dealDeck(6, mulberry32(s)).join() !== '0,0,1,1,2,2,3,3,4,4,5,5') moved += 1;
  assert.equal(moved, 10);
  assert.deepEqual(shuffle([1, 2, 3], () => 0.999999), [1, 2, 3]);
});

test('layout: Normal 4 × 3 at x 9/51/93/135, y 70/120/170 ; « Grand jeu » 4 × 4 at y 60/110/160/210', () => {
  const n = cardSlots(N);
  assert.equal(n.length, 12);
  assert.deepEqual(n.slice(0, 4), [{ x: 9, y: 70 }, { x: 51, y: 70 }, { x: 93, y: 70 }, { x: 135, y: 70 }]);
  assert.deepEqual(n[11], { x: 135, y: 170 });
  const c = cardSlots(C);
  assert.equal(c.length, 16);
  assert.deepEqual(c.map((s) => s.y).filter((y, i, a) => a.indexOf(y) === i), [60, 110, 160, 210]);
  assert.deepEqual(c[12], { x: 9, y: 210 });
});

test('tap zones: the 36 × 44 card plus 2 px, nothing in the middle of the gaps', () => {
  const slots = cardSlots(N);
  assert.equal(cardAt(9, 70, slots, N.card), 0);
  assert.equal(cardAt(44, 113, slots, N.card), 0);
  assert.equal(cardAt(7, 68, slots, N.card), 0);
  assert.equal(cardAt(48, 90, slots, N.card), -1); // gap between columns (45..50)
  assert.equal(cardAt(20, 117, slots, N.card), -1); // gap between rows (114..119)
  assert.equal(cardAt(52, 121, slots, N.card), 5);
  assert.equal(cardAt(170, 213, slots, N.card), 11);
  assert.equal(cardAt(90, 260, slots, N.card), -1);
  assert.equal(cardAt(20, 230, cardSlots(C), C.card), 12);
});

test('flips: a move = two cards; pair stays up; not a pair waits for hideOpen; taps ignored meanwhile; last pair wins', () => {
  const run = createPairsRun([0, 1, 0, 1]);
  assert.equal(run.total, 2);
  assert.equal(flipCard(run, 0), 'first');
  assert.equal(flipCard(run, 0), 'ignored'); // already up
  assert.equal(run.moves, 0);
  assert.equal(flipCard(run, 1), 'mismatch');
  assert.equal(run.moves, 1);
  assert.equal(flipCard(run, 2), 'ignored'); // two cards still shown
  assert.deepEqual(hideOpen(run), [0, 1]);
  assert.deepEqual(run.cards.map((c) => c.up), [false, false, false, false]);
  assert.deepEqual(hideOpen(run), []);
  assert.equal(flipCard(run, 2), 'first');
  assert.equal(flipCard(run, 0), 'match');
  assert.deepEqual([run.moves, run.found, run.over], [2, 1, false]);
  assert.equal(flipCard(run, 0), 'ignored'); // matched
  assert.equal(flipCard(run, 3), 'first');
  assert.equal(flipCard(run, 1), 'win');
  assert.deepEqual([run.moves, run.found, run.over], [3, 2, true]);
  assert.ok(run.cards.every((c) => c.up && c.matched));
  assert.equal(flipCard(run, 9), 'ignored');
});

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

function tapCard(game, i) {
  const c = game.debug().cards[i];
  game.pointer({ type: 'press', x: c.x + 18, y: c.y + 22 });
}

/** Pairs of card indices by face. */
function pairsByFace(game) {
  const by = new Map();
  game.debug().cards.forEach((c, i) => by.set(c.face, [...(by.get(c.face) || []), i]));
  return [...by.values()];
}

/** Plays every pair in a row (optionally after `before(game)`), then waits for the end. */
function perfectPlay(game, { before = null, each = null } = {}) {
  runUntil(game, () => game.debug().phase === 'play');
  if (before) before(game);
  for (const [a, b] of pairsByFace(game)) {
    tapCard(game, a);
    runUntil(game, () => false, { maxMs: 50, each });
    tapCard(game, b);
    runUntil(game, () => false, { maxMs: 50, each });
  }
  return runUntil(game, () => game.debug().ended, { maxMs: 20000, each });
}

test('a perfect Normal game: 12 cards dealt, 6 pairs in 6 moves, end() once with { completed, score, rounds, found, moves }', () => {
  const { host, log } = fakeHost({ seed: 31 });
  const game = pairs.create(host);
  const ctx = stubCtx();
  assert.equal(game.debug().phase, 'deal');
  assert.equal(lastHud(log, 'left'), '0 / 6');
  assert.equal(lastHud(log, 'right'), '0 coup');
  runUntil(game, () => game.debug().phase === 'play');
  const d = game.debug();
  assert.equal(d.cards.length, 12);
  assert.ok(d.cards.every((c) => c.shown && !c.up));
  assert.deepEqual(d.cards.map((c) => [c.x, c.y]), cardSlots(N).map((s) => [s.x, s.y]));
  assert.equal(d.faces.length, 6);
  perfectPlay(game, { each: (t) => { if (t % 32 === 0) game.render(ctx); } });
  assert.equal(log.ends.length, 1);
  assert.deepEqual(log.ends[0], { completed: true, score: 6, rounds: 0, found: 6, moves: 6 });
  assert.equal(lastHud(log, 'left'), '6 / 6');
  assert.equal(lastHud(log, 'right'), '6 coups');
  assert.equal(lastHud(log, 'message'), 'Toutes les paires en 6 coups !');
  for (const f of d.faces) assert.ok(log.sprites.has(f.id), `face ${f.id} drawn from the registry`);
  for (let i = 0; i < 300; i++) game.update(100);
  assert.equal(log.ends.length, 1);
});

test('not a pair: both faces stay 0.8 s once turned, the bird tilts its head, then they turn back; the move counts', () => {
  const { host, log } = fakeHost({ seed: 32 });
  const game = pairs.create(host);
  let checked = false;
  perfectPlay(game, {
    before: (g) => {
      const [[a], [b]] = pairsByFace(g);
      tapCard(g, a);
      tapCard(g, b);
      assert.equal(g.debug().phase, 'wait');
      assert.equal(g.debug().moves, 1);
      assert.equal(lastHud(log, 'right'), '1 coup');
      const [c] = pairsByFace(g)[2];
      tapCard(g, c); // ignored while two cards are shown
      assert.equal(g.debug().cards[c].up, false);
      runUntil(g, () => false, { maxMs: 120 + 790 });
      assert.deepEqual(g.debug().open, [a, b]);
      assert.equal(g.debug().cards[a].faceUp, true);
      runUntil(g, () => g.debug().phase === 'play', { maxMs: 40 });
      assert.deepEqual(g.debug().open, []);
      runUntil(g, () => false, { maxMs: 200 });
      assert.equal(g.debug().cards[a].faceUp, false);
      assert.equal(g.debug().cards[b].faceUp, false);
      checked = true;
    },
  });
  assert.ok(checked);
  assert.ok(log.audio.some((x) => x[0] === 'note' && x[1] === 392));
  assert.deepEqual(log.ends, [{ completed: true, score: 7, rounds: 0, found: 6, moves: 7 }]);
});

test('a species pair plays its call (host.signature), a treasure pair the « treasure » click; the name shows in the HUD', () => {
  const { host, log } = fakeHost({ seed: 33 });
  const game = pairs.create(host);
  perfectPlay(game);
  const faces = game.debug().faces;
  const calls = log.audio.filter((x) => x[0] === 'visitorCall').map((x) => x[1].id);
  assert.deepEqual(new Set(calls), new Set(faces.filter((f) => f.kind === 'species').map((f) => f.id)));
  assert.equal(calls.length, 5);
  assert.ok(log.audio.some((x) => x[0] === 'note' && x[1] === 1319)); // the treasure chime
  const robin = VISITORS.find((v) => v.id === 'visitor.robin');
  assert.ok(log.hud.some((h) => h.message === robin.name));
});

test('without host.signature, the call comes from src/data/visitors.js', () => {
  const { host, log } = fakeHost({ seed: 34, signature: null, collection: { species: ['visitor.robin', 'visitor.jay'], treasures: [], foods: ['item.apple', 'item.cake', 'item.suet', 'item.cookie'] } });
  host.signature = undefined;
  const game = pairs.create(host);
  perfectPlay(game);
  const sigs = log.audio.filter((x) => x[0] === 'visitorCall').map((x) => x[1]);
  assert.equal(sigs.length, 2);
  assert.ok(sigs.includes(VISITORS.find((v) => v.id === 'visitor.jay').signature));
  assert.equal(log.ends[0].moves, 6);
});

test('a perfect « Grand jeu »: 16 cards in 4 × 4, 8 pairs (5 species + 3 treasures), 8 moves', () => {
  const { host, log } = fakeHost({ seed: 35, mode: 'challenge' });
  const game = pairs.create(host);
  runUntil(game, () => game.debug().phase === 'play');
  const d = game.debug();
  assert.equal(d.mode, 'hard');
  assert.equal(d.cards.length, 16);
  assert.deepEqual(d.cards.map((c) => [c.x, c.y]), cardSlots(C).map((s) => [s.x, s.y]));
  assert.deepEqual(d.faces.map((f) => f.kind), [...Array(5).fill('species'), 'treasure', 'treasure', 'treasure']);
  assert.equal(lastHud(log, 'left'), '0 / 8');
  perfectPlay(game);
  assert.deepEqual(log.ends, [{ completed: true, score: 8, rounds: 0, found: 8, moves: 8 }]);
  assert.equal(lastHud(log, 'message'), 'Toutes les paires en 8 coups !');
});

test('no timer, no failure: ten minutes without a tap change nothing', () => {
  const { host, log } = fakeHost({ seed: 36 });
  const game = pairs.create(host);
  runUntil(game, () => game.debug().phase === 'play');
  for (let i = 0; i < 6000; i++) game.update(100);
  const d = game.debug();
  assert.equal(d.phase, 'play');
  assert.deepEqual([d.moves, d.found, log.ends.length], [0, 0, 0]);
  // even many mistakes never end the game
  const [[a, a2], [b, b2]] = pairsByFace(game);
  for (let k = 0; k < 20; k++) {
    tapCard(game, a);
    tapCard(game, b);
    runUntil(game, () => game.debug().phase === 'play', { maxMs: 3000 });
    runUntil(game, () => false, { maxMs: 200 });
  }
  assert.equal(game.debug().moves, 20);
  assert.equal(log.ends.length, 0);
  assert.ok([a2, b2].every((i) => !game.debug().cards[i].up));
});

test('taps: ignored during the deal, outside the cards, on taps other than press, and after the end', () => {
  const { host } = fakeHost({ seed: 37 });
  const game = pairs.create(host);
  tapCard(game, 0);
  assert.equal(game.debug().open.length, 0);
  runUntil(game, () => game.debug().phase === 'play');
  game.pointer({ type: 'press', x: 90, y: 280 });
  game.pointer({ type: 'tap', x: 27, y: 92 });
  game.pointer({ type: 'release', kind: 'press', x: 27, y: 92 });
  assert.equal(game.debug().open.length, 0);
  game.pointer({ type: 'press', x: 27, y: 92 });
  assert.deepEqual(game.debug().open, [0]);
});

test('seeded deal: the same host.rand gives the same faces and cards', () => {
  const a = pairs.create(fakeHost({ seed: 40 }).host).debug();
  const b = pairs.create(fakeHost({ seed: 40 }).host).debug();
  assert.equal(a.seed, b.seed);
  assert.deepEqual(a.faces, b.faces);
  assert.deepEqual(a.cards.map((c) => c.face), b.cards.map((c) => c.face));
  const c = pairs.create(fakeHost({ seed: 41 }).host).debug();
  assert.notDeepEqual(c.cards.map((x) => x.face), a.cards.map((x) => x.face));
});

test('empty collection (or none): foods then species complete the deal, always 6 distinct faces', () => {
  for (const collection of [null, { species: [], treasures: [], foods: [] }]) {
    const { host, log } = fakeHost({ seed: 42, collection });
    const game = pairs.create(host);
    const faces = game.debug().faces;
    assert.equal(faces.length, 6);
    assert.equal(new Set(faces.map((f) => f.id)).size, 6);
    perfectPlay(game);
    assert.equal(log.ends[0].moves, 6);
  }
});

test('texts: HUD plural of « coup », end message', () => {
  const txt = makeText({ bird: { name: 'Plume' } });
  assert.equal(txt('pairs.hudRight', { moves: 0 }), '0 coup');
  assert.equal(txt('pairs.hudRight', { moves: 1 }), '1 coup');
  assert.equal(txt('pairs.hudRight', { moves: 2 }), '2 coups');
  assert.equal(txt('pairs.hudLeft', { found: 3, total: 8 }), '3 / 8');
  assert.equal(txt('pairs.end', { moves: 9 }), 'Toutes les paires en 9 coups !');
  assert.equal(fakeSignature('item.apple'), null);
});
