// Parameters of the mini-games per mode (GDD §4.4 v1.1, §10.1), as the games
// read them from src/game/minigame-rules.js: the games must see exactly these numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { berriesParams, echoParams, hideParams, pairsParams, quizParams, cozyParams, voyageParams, normalizeMode } from '../src/game/minigame-rules.js';

const close = (a, b) => Math.abs(a - b) < 1e-9;

test('modes: host.mode "challenge" (Contract 3) and "hard" → hard, the rest → normal', () => {
  assert.equal(normalizeMode('challenge'), 'hard');
  assert.equal(normalizeMode('hard'), 'hard');
  for (const m of ['normal', undefined, null, '', 'Défi']) assert.equal(normalizeMode(m), 'normal');
  for (const fn of [quizParams, cozyParams, voyageParams]) assert.equal(fn('hard').mode, 'normal'); // v1.3: no Défi
  for (const fn of [berriesParams, echoParams, hideParams, pairsParams]) {
    assert.equal(fn().mode, 'normal');
    assert.equal(fn('challenge').mode, 'hard');
    assert.equal(fn('hard').mode, 'hard');
  }
});

test('berries: the weekly effect « Semaine des baies » doubles the golden seeds, in both modes', () => {
  const effect = { berriesWeightMult: { goldseed: 2 } };
  assert.equal(berriesParams('normal', effect).weights.goldseed, 10);
  assert.equal(berriesParams('challenge', effect).weights.goldseed, 8);
  assert.equal(berriesParams('normal', effect).weights.raspberry, 42);
  // without effect (or an empty one) nothing changes, and TUNING is never mutated
  assert.equal(berriesParams('normal', {}).weights.goldseed, 5);
  assert.equal(berriesParams('normal').weights.goldseed, 5);
});

test('berries Normal: 60 s, fall 50 → 110 px/s ± 10 %, spawn 0.9 → 0.45 s, weights 42/28/5/10/15, stun 1.0 s', () => {
  const B = berriesParams('normal');
  assert.equal(B.durationSec, 60);
  assert.deepEqual(B.weights, { raspberry: 42, blueberry: 28, goldseed: 5, leaf: 10, pinecone: 15 });
  assert.equal(B.fallSpeed.jitter, 0.1);
  assert.ok(close(B.fallSpeedAt(0), 50) && close(B.fallSpeedAt(30), 80) && close(B.fallSpeedAt(60), 110) && close(B.fallSpeedAt(99), 110));
  assert.ok(close(B.spawnIntervalAt(0), 0.9) && close(B.spawnIntervalAt(30), 0.675) && close(B.spawnIntervalAt(60), 0.45));
  assert.equal(B.stunSec, 1.0);
  assert.deepEqual([B.points.fruit, B.points.goldseed, B.points.streakEvery, B.points.streakBonus], [1, 5, 10, 5]);
  assert.deepEqual([B.followLerp, B.maxSpeed, B.birdFeetY, B.spawnY], [12, 240, 290, -12]);
  assert.deepEqual(B.catchBox, { w: 20, h: 12 });
  assert.deepEqual(B.spawnX, { min: 12, max: 168 });
});

test('berries « Averse »: 75 s, fall 60 → 140, spawn 0.8 → 0.35, weights 36/26/cherry 6/4/10/18, cherry +3, stun 1.0 s', () => {
  const B = berriesParams('challenge');
  assert.equal(B.durationSec, 75);
  assert.deepEqual(B.weights, { raspberry: 36, blueberry: 26, cherry: 6, goldseed: 4, leaf: 10, pinecone: 18 });
  assert.ok(close(B.fallSpeedAt(0), 60) && close(B.fallSpeedAt(37.5), 100) && close(B.fallSpeedAt(75), 140));
  assert.ok(close(B.spawnIntervalAt(0), 0.8) && close(B.spawnIntervalAt(75), 0.35) && close(B.spawnIntervalAt(37.5), 0.575));
  assert.equal(B.fallSpeed.jitter, 0.1);
  assert.equal(B.stunSec, 1.0);
  assert.deepEqual([B.points.fruit, B.points.cherry, B.points.goldseed, B.points.streakEvery, B.points.streakBonus], [1, 3, 5, 10, 5]);
  // the controls do not change with the mode
  assert.deepEqual([B.followLerp, B.maxSpeed, B.birdFeetY, B.spawnY], [12, 240, 290, -12]);
  // ≈ 138 objects in 75 s (GDD), against ≈ 92 in 60 s in Normal
  const count = (P) => {
    let n = 0;
    for (let t = 0.3; t < P.durationSec; t += P.spawnIntervalAt(t)) n += 1;
    return n;
  };
  assert.ok(Math.abs(count(B) - 138) <= 4, `Averse: ${count(B)} objects`);
  assert.ok(Math.abs(count(berriesParams('normal')) - 92) <= 4);
});

test('echo Normal: r + 1 notes, max(300, 600 − 25 (r − 1)) ms, 12 rounds, 1 joker', () => {
  const E = echoParams('normal');
  assert.deepEqual([1, 2, 12].map(E.seqLength), [2, 3, 13]);
  assert.deepEqual([1, 5, 12, 13, 20].map(E.noteMsAt), [600, 500, 325, 300, 300]);
  assert.deepEqual([E.maxRounds, E.jokers, E.litRatio], [12, 1, 0.7]);
  assert.deepEqual(E.notesHz, [523, 587, 659, 784]);
});

test('echo « Chœur »: r + 2 notes (3 to start), max(260, 480 − 20 (r − 1)) ms, 14 rounds, still 1 joker', () => {
  const E = echoParams('challenge');
  assert.deepEqual([1, 2, 14].map(E.seqLength), [3, 4, 16]);
  assert.deepEqual([1, 2, 6, 12, 13, 14].map(E.noteMsAt), [480, 460, 380, 260, 260, 260]);
  assert.equal(E.noteMsAt(11), 280);
  assert.deepEqual([E.maxRounds, E.jokers], [14, 1]);
  assert.deepEqual(E.flowers, echoParams('normal').flowers);
  assert.deepEqual(E.notesHz, [523, 587, 659, 784]);
});

test('hide Normal: 8 rounds, pots 3/3/3/4/4/4/5/5, 3 + r swaps, max(220, 450 − 30 r) ms', () => {
  const H = hideParams('normal');
  const r = Array.from({ length: 8 }, (_, i) => i + 1);
  assert.equal(H.rounds, 8);
  assert.deepEqual(r.map(H.potsAt), [3, 3, 3, 4, 4, 4, 5, 5]);
  assert.deepEqual(r.map(H.swapsAt), [4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(r.map(H.swapMsAt), [420, 390, 360, 330, 300, 270, 240, 220]);
  assert.deepEqual([H.potsY, H.potSize, H.jumpInSec], [220, 32, 0.8]);
});

test('hide « Grand cache-cache »: 10 rounds, pots 4,4,4,5×7 (never 6), 4 + r swaps, max(200, 420 − 25 r) ms', () => {
  const H = hideParams('challenge');
  const r = Array.from({ length: 10 }, (_, i) => i + 1);
  assert.equal(H.rounds, 10);
  assert.deepEqual(r.map(H.potsAt), [4, 4, 4, 5, 5, 5, 5, 5, 5, 5]);
  assert.deepEqual(r.map(H.swapsAt), [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.deepEqual(r.map(H.swapMsAt), [395, 370, 345, 320, 295, 270, 245, 220, 200, 200]);
  assert.deepEqual([H.potsY, H.potSize, H.jumpInSec], [220, 32, 0.8]);
});

test('pairs: Normal 6 pairs 4 × 3 (x 9/51/93/135, y 70/120/170) ; « Grand jeu » 8 pairs 4 × 4 (y 60/110/160/210)', () => {
  const N = pairsParams('normal');
  assert.equal(N.pairs, 6);
  assert.deepEqual(N.colsX, [9, 51, 93, 135]);
  assert.deepEqual(N.rowsY, [70, 120, 170]);
  assert.deepEqual(N.card, { w: 36, h: 44 });
  assert.deepEqual([N.mismatchSec, N.birdFeetY], [0.8, 290]);
  assert.equal(N.colsX.length * N.rowsY.length, 2 * N.pairs);
  const C = pairsParams('challenge');
  assert.equal(C.pairs, 8);
  assert.deepEqual(C.colsX, [9, 51, 93, 135]);
  assert.deepEqual(C.rowsY, [60, 110, 160, 210]);
  assert.deepEqual(C.card, { w: 36, h: 44 });
  assert.deepEqual([C.mismatchSec, C.birdFeetY], [0.8, 290]);
  assert.equal(C.colsX.length * C.rowsY.length, 2 * C.pairs);
  // the grid fits in the 180 px wide screen, the last row above the bird's head
  assert.ok(C.colsX[3] + C.card.w <= 180 && C.colsX[0] >= 0);
  assert.ok(C.rowsY[3] + C.card.h < C.birdFeetY - 30);
});
