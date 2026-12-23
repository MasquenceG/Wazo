// The three games of v1.3: L'œil du naturaliste (quiz), Nid douillet (cozy), Le Grand Voyage (voyage).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VISITORS } from '../src/data/visitors.js';
import { DECORS } from '../src/data/decors.js';
import { MINIGAMES } from '../src/minigames/index.js';
import { mulberry32 } from '../src/game/rng.js';
import { quizParams, cozyParams, voyageParams } from '../src/game/minigame-rules.js';
import { buildQuiz, fitsClues, silhouetteIoU, glimpseDiff, glimpseSpots, firstSentence, placesByRarity, createQuizRun, answerQuiz, nextQuestion } from '../src/minigames/quiz-logic.js';
import { cutGrid, createNest, rotateCells, distinctTurns, maskAt, solveNest, helpNest, placePiece, liftPiece, turnPiece, snapPlace, isFull, cellsLeft, sizeOf, cellsOf } from '../src/minigames/cozy-logic.js';
import { createVoyage, stepVoyage, travelCompanions, formation, stageAt } from '../src/minigames/voyage-logic.js';
import { fakeHost, runUntil, stubCtx } from './minigames-helpers.js';

const BY_ID = new Map(VISITORS.map((v) => [v.id, v]));
const DECOR_IDS = DECORS.map((d) => d.id);
const Q = quizParams();
const quiz = (seed, seen, pixels) => buildQuiz({ visitors: VISITORS, seen, decors: DECORS, P: Q, rand: mulberry32(seed), pixels });

// ---------------------------------------------------------------- quiz

test('quiz: 10 questions, 4 different names, never the same bird twice, whatever the number of species met', () => {
  const ids = VISITORS.map((v) => v.id);
  for (const n of [0, 1, 3, 6, 12, 27, ids.length]) {
    for (let seed = 1; seed <= 25; seed++) {
      const seen = ids.slice(0, n);
      const qs = quiz(seed, seen);
      assert.equal(qs.length, 10, `${n} species`);
      assert.equal(new Set(qs.map((q) => q.answer)).size, 10);
      const pictures = qs.filter((q) => q.type !== 'clues');
      assert.equal(pictures.length, Math.min(7, Math.max(6, n)));
      for (const q of qs) {
        assert.equal(new Set(q.options).size, 4);
        assert.ok(q.options.includes(q.answer));
        for (const id of q.options) assert.ok(!BY_ID.get(id).secret || seen.includes(id), 'a secret page not met yet stays secret');
        if (q.type !== 'clues' && n >= 6) assert.ok(seen.includes(q.answer), 'picture of a bird already met');
      }
    }
  }
});

test('quiz clues: exactly one of the four names agrees with the months, places and rarities shown', () => {
  const ids = VISITORS.map((v) => v.id);
  const asked = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    for (const q of quiz(seed, seed % 2 ? ids : ids.slice(0, 5)).filter((x) => x.type === 'clues')) {
      asked.add(q.answer);
      const a = BY_ID.get(q.answer);
      for (const id of q.options) if (id !== q.answer) assert.ok(!fitsClues(a, BY_ID.get(id), DECOR_IDS), `${id} would also fit ${q.answer}`);
      assert.ok(a.latin && a.season && placesByRarity(a, DECORS).length);
    }
  }
  assert.ok(asked.size > VISITORS.length * 0.8, `clues asked on ${asked.size} species`);
  // same months, same places: fits ; and « every decor » (*) is spread
  const x = { months: [1, 2], decors: { 'bg.woods': 'C' } };
  assert.ok(fitsClues(x, { months: [1, 2, 3], decors: { '*': 'C' } }, DECOR_IDS));
  assert.ok(!fitsClues(x, { months: [1, 2, 3], decors: { '*': 'R' } }, DECOR_IDS));
  assert.ok(!fitsClues(x, { months: [2, 3], decors: { 'bg.woods': 'C' } }, DECOR_IDS));
});

/** 24 × 24 picture: body(x, y) → [r, g, b] or null. */
function picture(body) {
  const data = new Uint8ClampedArray(24 * 24 * 4);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const c = body(x, y);
      if (c) data.set([...c, 255], (y * 24 + x) * 4);
    }
  }
  return { w: 24, h: 24, data };
}
const disc = (r, color, dx = 0) => picture((x, y) => ((x - 12 - dx) ** 2 + (y - 12) ** 2 <= r * r ? color(x, y) : null));

test('quiz pictures: twins are never decoys of each other', () => {
  const red = disc(8, () => [200, 60, 40]);
  const redMoved = disc(8, () => [40, 60, 200], 2);
  const tall = picture((x, y) => (Math.abs(x - 12) < 3 && y > 1 ? [40, 60, 200] : null));
  assert.equal(silhouetteIoU(red, red), 1);
  assert.equal(silhouetteIoU(red, redMoved), 1, 'a shift of 2 px does not hide a twin');
  assert.ok(silhouetteIoU(red, tall) < 0.5);
  const spot = { x: 12, y: 12 };
  assert.equal(glimpseDiff(red, red, spot, 5), 0);
  assert.ok(glimpseDiff(red, redMoved, spot, 5) > 0.3);
  assert.ok(glimpseSpots(red, 5).length > 0);
  assert.equal(glimpseSpots(picture(() => null), 5).length, 0);

  // half of the birds are red discs, the others all different
  const ids = VISITORS.map((v) => v.id);
  const twin = (id) => ids.indexOf(id) % 2 === 0;
  const px = new Map(ids.map((id, i) => [id, twin(id) ? red : picture((x, y) => (x > i % 9 && y > i % 7 && x < 14 + (i % 10) && y < 12 + (i % 11) ? [(i * 37) % 255, (i * 91) % 255, (i * 53) % 255] : null))]));
  for (let seed = 1; seed <= 6; seed++) {
    const qs = quiz(seed, ids, (id) => px.get(id));
    assert.equal(qs.length, 10);
    for (const q of qs.filter((x) => x.type !== 'clues' && twin(x.answer))) {
      for (const id of q.options) assert.ok(id === q.answer || !twin(id), `${q.type}: ${id} looks like ${q.answer}`);
    }
  }
});

test('quiz: anecdote cut at its first sentence, run state', () => {
  assert.equal(firstSentence('Il chante. Il dort ! Fin'), 'Il chante.');
  assert.equal(firstSentence('Il pèse 5,5 g env. et mange. Voilà.'), 'Il pèse 5,5 g env. et mange.');
  assert.equal(firstSentence('Sans point'), 'Sans point');
  for (const v of VISITORS) assert.ok(firstSentence(v.anecdote).length >= 20, v.id);
  const run = createQuizRun([{ answer: 'a', options: ['a', 'b'] }, { answer: 'b', options: ['a', 'b'] }]);
  assert.equal(answerQuiz(run, 'zz'), 'ignored');
  assert.equal(answerQuiz(run, 'a'), 'good');
  assert.equal(answerQuiz(run, 'b'), 'ignored', 'one answer per question');
  assert.equal(nextQuestion(run), true);
  assert.equal(answerQuiz(run, 'a'), 'bad');
  assert.equal(nextQuestion(run), false);
  assert.deepEqual([run.found, run.over], [1, true]);
});

test('quiz played to the end: 8 right answers out of 10, then one single end()', () => {
  const { host, log } = fakeHost({ seed: 5 });
  const game = MINIGAMES.quiz.create(host);
  const ctx = stubCtx();
  for (let i = 0; i < 10; i++) {
    runUntil(game, () => game.debug().phase === 'ask' && log.panels.at(-1), { maxMs: 3000 });
    const spec = log.panels.at(-1);
    const q = game.debug().question;
    spec.onPick(q.options[0]); // too early: guard against double taps
    assert.equal(game.debug().phase, 'ask');
    runUntil(game, () => false, { maxMs: 500 });
    game.render(ctx);
    assert.equal(spec.panel.choices.length, 4);
    if (q.type === 'clues') assert.equal(spec.card.lines.length, 3);
    spec.onPick(i < 8 ? q.answer : q.options.find((o) => o !== q.answer));
    assert.equal(game.debug().phase, 'answer');
    const shown = log.panels.at(-1).panel;
    assert.ok(shown.choices.some((c) => c.state === 'good') && shown.note.length > 10 && shown.title);
    runUntil(game, () => false, { maxMs: 500 });
    game.render(ctx);
    log.panels.at(-1).onPick('next');
  }
  runUntil(game, () => log.ends.length > 0, { maxMs: 6000 });
  assert.deepEqual(log.ends, [{ completed: true, score: 8, rounds: 0, found: 8, moves: 0 }]);
  assert.equal(log.panels.at(-1), null);
});

// ---------------------------------------------------------------- cozy

const C = cozyParams();

test('cozy: 600 grids cut into pieces of 2-5 cells, without hole nor overlap, always solvable from the turned pieces', () => {
  for (const { cols, rows } of C.grids) {
    let most = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const cut = cutGrid(cols, rows, C.piece, mulberry32(seed));
      const all = cut.flat().map((c) => c.join(','));
      assert.equal(all.length, cols * rows);
      assert.equal(new Set(all).size, cols * rows);
      for (const p of cut) {
        assert.ok(p.length >= 2 && p.length <= 5);
        const { w, h } = sizeOf(rotateCells(p));
        assert.ok(Math.max(w, h) <= 4, 'fits in its place of the reserve');
      }
      assert.ok(cut.filter((p) => p.length === 2).length <= 1);
      most = Math.max(most, cut.length);
      const nest = createNest({ cols, rows }, C, mulberry32(seed * 7));
      const plan = solveNest(nest);
      assert.ok(plan, `seed ${seed}`);
      for (const s of plan) assert.ok(placePiece(nest, s.i, s.x, s.y, s.rot));
      assert.ok(isFull(nest));
    }
    assert.ok(most <= 8, '8 places in the reserve');
  }
});

test('cozy: turns, placing, magnet, back to the reserve', () => {
  const L = [[0, 0], [0, 1], [0, 2], [1, 2]];
  assert.deepEqual(rotateCells(L, 1), [[0, 0], [1, 0], [2, 0], [0, 1]]);
  assert.deepEqual(rotateCells(L, 4), rotateCells(L, 0));
  assert.equal(distinctTurns(L).length, 4);
  assert.equal(distinctTurns([[0, 0], [1, 0]]).length, 2);
  assert.equal(distinctTurns([[0, 0], [1, 0], [0, 1], [1, 1]]).length, 1);
  assert.equal(maskAt([[0, 0], [1, 0]], 3, 0, 4, 4), 0);
  const nest = { cols: 4, rows: 4, full: 2 ** 16 - 1, order: [], hints: 0, pieces: [{ cells: L, rot: 0, at: null }, { cells: [[0, 0], [1, 0]], rot: 0, at: null }] };
  assert.ok(placePiece(nest, 0, 0, 0));
  assert.equal(cellsLeft(nest), 12);
  assert.ok(!placePiece(nest, 1, 0, 2), 'overlap');
  assert.deepEqual(snapPlace(nest, 1, 1.3, 0.2, 0.85), { x: 1, y: 0 });
  assert.equal(snapPlace(nest, 1, -2, -2, 0.85), null);
  assert.equal(turnPiece(nest, 0), false, 'a piece of the nest does not turn');
  assert.ok(turnPiece(nest, 1));
  liftPiece(nest, 0);
  assert.equal(cellsLeft(nest), 16);
});

test('cozy: helping hands alone fill any nest ; badly placed pieces go back, as few as possible', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const nest = createNest(C.grids[seed % 3], C, mulberry32(seed));
    const r = mulberry32(seed + 500);
    // two pieces put anywhere
    for (const i of [0, 1]) {
      for (let k = 0; k < 40 && !nest.pieces[i].at; k++) placePiece(nest, i, Math.floor(r() * nest.cols), Math.floor(r() * nest.rows), Math.floor(r() * 4));
    }
    const placed = nest.order.length;
    const first = helpNest(nest);
    assert.ok(first && first.removed.length <= placed);
    let guard = 0;
    while (!isFull(nest) && guard++ < 12) assert.equal(helpNest(nest).removed.length, 0, 'solvable once helped');
    assert.ok(isFull(nest));
    assert.equal(helpNest(nest), null);
  }
});

test('cozy played with the finger: slides, a touch turns, a touch sends back, two helping hands ; 3 nests then end()', () => {
  const { host, log } = fakeHost({ seed: 3 });
  const game = MINIGAMES.cozy.create(host);
  const ctx = stubCtx();
  const press = (x, y) => game.pointer({ type: 'press', x, y });
  const slot = (i) => ({ x: 4 + (i % 4) * 43 + 21, y: 159 + Math.floor(i / 4) * 53 + 26 });
  const turn = (i) => {
    const p = slot(i);
    press(p.x, p.y);
    game.pointer({ type: 'tap', ...p });
    game.pointer({ type: 'release', ...p, kind: 'tap', cancelled: false });
  };
  for (let round = 0; round < 3; round++) {
    runUntil(game, () => game.debug().phase === 'play' && game.debug().round === round, { maxMs: 8000 });
    const { nest, board } = game.debug();
    if (round === 0) {
      log.panels.at(-1).onPick('hint');
      log.panels.at(-1).onPick('hint');
      assert.equal(game.debug().hints, 2);
    }
    for (const step of solveNest(nest)) {
      let guard = 0;
      const same = () => JSON.stringify(cellsOf(nest.pieces[step.i])) === JSON.stringify(cellsOf(nest.pieces[step.i], step.rot));
      while (!same() && guard++ < 4) turn(step.i);
      const from = slot(step.i);
      const { w, h } = sizeOf(cellsOf(nest.pieces[step.i]));
      // the piece floats above the finger: aim below its place, 5 px off
      const to = { x: board.x + step.x * C.cell + (w * C.cell) / 2 + 5, y: board.y + (step.y + h) * C.cell + C.liftPx - 5 };
      press(from.x, from.y);
      game.pointer({ type: 'dragstart', x: from.x, y: from.y - 8 });
      game.pointer({ type: 'drag', ...to });
      game.update(16);
      game.render(ctx);
      game.pointer({ type: 'dragend', ...to });
      game.pointer({ type: 'release', ...to, kind: 'drag', cancelled: false });
      assert.deepEqual(nest.pieces[step.i].at, { x: step.x, y: step.y });
      if (round === 1 && nest.order.length === 1) {
        // a touch in the nest: back to the reserve ; then again
        const c = cellsOf(nest.pieces[step.i])[0];
        const at = { x: board.x + (step.x + c[0]) * C.cell + 5, y: board.y + (step.y + c[1]) * C.cell + 5 };
        press(at.x, at.y);
        game.pointer({ type: 'tap', ...at });
        assert.equal(nest.pieces[step.i].at, null);
        assert.ok(placePiece(nest, step.i, step.x, step.y));
      }
    }
  }
  runUntil(game, () => log.ends.length > 0, { maxMs: 8000 });
  assert.deepEqual(log.ends, [{ completed: true, score: 2, rounds: 3, found: 0, moves: 2 }]);
});

test('cozy: a cancelled slide or a pause sends the piece back to the reserve', () => {
  const { host } = fakeHost({ seed: 8 });
  const game = MINIGAMES.cozy.create(host);
  runUntil(game, () => game.debug().phase === 'play', { maxMs: 3000 });
  const { nest } = game.debug();
  const grab = () => {
    game.pointer({ type: 'press', x: 25, y: 185 });
    game.pointer({ type: 'dragstart', x: 30, y: 170 });
    game.pointer({ type: 'drag', x: 90, y: 120 });
    assert.ok(game.debug().held);
  };
  grab();
  game.pointer({ type: 'dragend', x: 90, y: 120, cancelled: true });
  assert.ok(!game.debug().held && !nest.pieces[0].at);
  grab();
  game.pause();
  game.resume();
  assert.ok(!game.debug().held && !nest.pieces[0].at);
});

// ---------------------------------------------------------------- voyage

const V = voyageParams();

function fly(seed, steer) {
  const run = createVoyage(V, mulberry32(seed));
  const events = [];
  let target = 150;
  while (!run.over) {
    target = steer(run, target);
    events.push(...stepVoyage(run, 16, target));
    assert.ok(run.y >= V.minY && run.y <= V.maxY && run.companions >= 0 && run.companions <= V.maxCompanions && run.speed > 20);
  }
  return { run, events };
}
const nearest = (run, target) => {
  const next = run.items.filter((i) => i.x > V.birdX && i.x < V.birdX + 60 && !i.used && !['storm', 'gust'].includes(i.kind)).sort((a, b) => a.x - b.x)[0];
  return next ? next.y : target;
};
const median = (list) => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];

test('voyage: 150 s, five stages, always arrives, even without touching the screen', () => {
  assert.equal(V.durationSec, 150);
  for (let seed = 1; seed <= 20; seed++) {
    const { run, events } = fly(seed, (_, t) => t);
    assert.ok(Math.abs(run.t - 150) < 0.1);
    assert.deepEqual(events.filter((e) => e.type === 'stage').map((e) => e.stage), [1, 2, 3, 4]);
    assert.equal(events.filter((e) => e.type === 'arrived').length, 1);
    assert.deepEqual(stepVoyage(run, 16, 100), [], 'nothing after the arrival');
  }
  assert.deepEqual([0, 29.9, 30, 149, 400].map((t) => stageAt(V, t)), [0, 0, 1, 4, 4]);
});

test('voyage: scores in line with the medals: idle < 100 ≤ simple steering ; gold within reach', () => {
  const idle = median(Array.from({ length: 25 }, (_, i) => fly(i + 1, (_r, t) => t).run.score));
  const good = Array.from({ length: 25 }, (_, i) => fly(i + 1, nearest).run.score);
  assert.ok(idle < 100, `idle ${idle}`);
  assert.ok(median(good) >= 170 && median(good) <= 300, `simple bot ${median(good)}`);
  assert.ok(Math.max(...good) >= 240);
});

test('voyage: a storm sends one companion to shelter and slows down, never more than once in 2.5 s', () => {
  const run = createVoyage(V, mulberry32(1));
  run.nextAt = 1e9;
  run.companions = 2;
  const speed = run.speed;
  run.items = [{ kind: 'storm', x: V.birdX + 2, y: 150, hit: false }, { kind: 'gust', x: V.birdX + 4, y: 150, hit: false, rush: 0 }];
  const ev = stepVoyage(run, 16, 150);
  assert.deepEqual(ev.map((e) => [e.type, e.lost]), [['storm', true]]);
  assert.equal(run.companions, 1);
  for (let i = 0; i < 30; i++) stepVoyage(run, 16, 150);
  assert.ok(run.speed < speed);
  assert.equal(run.companions, 1);
  assert.equal(run.score, 0, 'points are never taken back');
  for (let i = 0; i < 300; i++) stepVoyage(run, 16, 150);
  assert.ok(run.speed >= V.speed * 0.99, 'full speed again');
});

test('voyage: rising air gives breath, breath gives speed ; companions are passing birds already met', () => {
  const run = createVoyage(V, mulberry32(1));
  run.nextAt = 1e9;
  run.breath = 0;
  run.items = [{ kind: 'thermal', x: V.birdX + 15, y: 150, used: false }];
  let points = 0;
  for (let i = 0; i < 40; i++) for (const e of stepVoyage(run, 16, 150)) points += e.points;
  assert.equal(points, V.points.thermal, 'counted once');
  assert.ok(run.breath > 20 && run.speed > V.speed);

  assert.deepEqual(travelCompanions(VISITORS, []), ['visitor.swallow']);
  const all = travelCompanions(VISITORS, VISITORS.map((v) => v.id));
  assert.ok(all.length > 5 && all.every((id) => BY_ID.get(id).months.length < 12 && !BY_ID.get(id).night));
  const places = Array.from({ length: V.maxCompanions }, (_, n) => formation(n));
  assert.ok(places.every((p) => p.dx < 0 && V.birdX + p.dx > 12));
  assert.equal(new Set(places.map((p) => `${p.dx},${p.dy}`)).size, V.maxCompanions);
});

test('voyage played to the end by following the seeds: one end() with its score', () => {
  const { host, log } = fakeHost({ seed: 4 });
  const game = MINIGAMES.voyage.create(host);
  const ctx = stubCtx();
  runUntil(game, () => log.ends.length > 0, {
    maxMs: 170000,
    each: (t) => {
      const d = game.debug();
      if (d.phase === 'fly' && t % 80 === 0) game.pointer({ type: 'drag', x: 60, y: nearest(d, d.y) });
      if (t % 400 === 0) game.render(ctx);
    },
  });
  assert.equal(log.ends.length, 1);
  const r = log.ends[0];
  assert.ok(r.completed && r.score >= 120, `score ${r.score}`);
  assert.ok(log.birdDraws > 0);
});
