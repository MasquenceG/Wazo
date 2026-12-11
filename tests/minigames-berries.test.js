import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHost, lastHud, runUntil, stubCtx, sequence } from './minigames-helpers.js';
import berries from '../src/minigames/berries.js';
import { berriesParams } from '../src/game/minigame-rules.js';
import {
  followStep, pickKind, spawnItem, collides, catchBox, hits, createScore, applyCatch, applyMiss, secondsLeft,
  isFruit, CATCH_DX, CATCH_TOP, BIRD_MIN_X, BIRD_MAX_X,
} from '../src/minigames/berries-logic.js';

const B = berriesParams('normal');
const P = B.points;
const BH = berriesParams('challenge');
const PH = BH.points;

test('follow: x += (target - x) × min(1, 12·dt), capped at 240 px/s, never overshoots', () => {
  // small gap: pure lerp
  assert.ok(Math.abs(followStep(100, 110, 1 / 60, B) - (100 + 10 * (12 / 60))) < 1e-9);
  // big gap: capped at 240 px/s
  assert.equal(followStep(20, 160, 0.05, B), 20 + 240 * 0.05);
  assert.equal(followStep(160, 20, 0.05, B), 160 - 240 * 0.05);
  // dt >= 1/12 s: lerp factor saturates at 1 (target reached if within the cap)
  assert.equal(followStep(100, 105, 0.1, B), 105);
  assert.equal(followStep(100, 100, 0.016, B), 100);
});

test('Normal kinds follow the weights 42 / 28 / 5 / 10 / 15', () => {
  const at = (r) => pickKind(() => r, B.weights);
  assert.equal(at(0), 'raspberry');
  assert.equal(at(0.419), 'raspberry');
  assert.equal(at(0.42), 'blueberry');
  assert.equal(at(0.699), 'blueberry');
  assert.equal(at(0.7), 'goldseed');
  assert.equal(at(0.749), 'goldseed');
  assert.equal(at(0.75), 'leaf');
  assert.equal(at(0.849), 'leaf');
  assert.equal(at(0.85), 'pinecone');
  assert.equal(at(0.9999), 'pinecone');
});

test('Averse kinds follow the weights 36 / 26 / cherry 6 / 4 / 10 / 18', () => {
  const at = (r) => pickKind(() => r, BH.weights);
  assert.equal(at(0.359), 'raspberry');
  assert.equal(at(0.36), 'blueberry');
  assert.equal(at(0.619), 'blueberry');
  assert.equal(at(0.62), 'cherry');
  assert.equal(at(0.679), 'cherry');
  assert.equal(at(0.68), 'goldseed');
  assert.equal(at(0.719), 'goldseed');
  assert.equal(at(0.72), 'leaf');
  assert.equal(at(0.819), 'leaf');
  assert.equal(at(0.82), 'pinecone');
  assert.equal(at(0.9999), 'pinecone');
  // never a cherry in Normal
  for (let r = 0; r < 1; r += 0.001) assert.notEqual(pickKind(() => r, B.weights), 'cherry');
});

test('spawn: y = -12, x in [12, 168], speed = 50 + 60·t/60 (Averse 60 + 80·t/75) ± 10 %', () => {
  const lo = spawnItem(0, sequence(0, 0, 0, 0), B);
  assert.equal(lo.y, -12);
  assert.equal(lo.x, 12);
  assert.ok(Math.abs(lo.vy - 50 * 0.9) < 1e-9);
  const hi = spawnItem(60, sequence(0, 0.999999, 0.999999, 0), B);
  assert.ok(hi.x <= 168 && hi.x > 167.9);
  assert.ok(Math.abs(hi.vy - 110 * 1.1) < 1e-3);
  const mid = spawnItem(30, sequence(0.5, 0.5, 0.5, 0), B);
  assert.equal(mid.x, 90);
  assert.equal(mid.vy, 80);
  const hlo = spawnItem(0, sequence(0, 0, 0, 0), BH);
  assert.ok(Math.abs(hlo.vy - 60 * 0.9) < 1e-9);
  const hhi = spawnItem(75, sequence(0, 0.5, 0.999999, 0), BH);
  assert.ok(Math.abs(hhi.vy - 140 * 1.1) < 1e-3);
  assert.equal(spawnItem(37.5, sequence(0.65, 0.5, 0.5, 0), BH).kind, 'cherry');
});

test('catch box: 20×12 on the upper body, a little ahead on the beak side; leaves never collide', () => {
  const box = catchBox(90, 290, false, B);
  assert.deepEqual(box, { x: 90 + CATCH_DX - 10, y: 290 - CATCH_TOP, w: 20, h: 12 });
  const flipped = catchBox(90, 290, true, B);
  assert.equal(flipped.x, 90 - CATCH_DX - 10);
  assert.ok(hits({ x: 93, y: 266 }, box));
  assert.ok(hits({ x: 80, y: 262 }, box)); // edge overlap of the 8 px core
  assert.ok(!hits({ x: 70, y: 266 }, box));
  assert.ok(!hits({ x: 93, y: 290 }, box)); // at the feet: too low
  assert.ok(!hits({ x: 93, y: 250 }, box)); // above the head
  assert.equal(collides('leaf'), false);
  for (const k of ['raspberry', 'blueberry', 'cherry', 'goldseed', 'pinecone']) assert.equal(collides(k), true);
  // every spawn column is reachable from the clamped bird positions
  assert.ok(hits({ x: B.spawnX.min, y: 266 }, catchBox(BIRD_MIN_X, 290, true, B)));
  assert.ok(hits({ x: B.spawnX.max, y: 266 }, catchBox(BIRD_MAX_X, 290, false, B)));
});

test('score: fruit +1, golden seed +5, +5 every 10 fruits in a row, pine cone stuns without any loss', () => {
  const s = createScore();
  assert.deepEqual(applyCatch(s, 'raspberry', P), { points: 1, bonus: 0, stun: false });
  for (let i = 0; i < 8; i++) applyCatch(s, i % 2 ? 'raspberry' : 'blueberry', P);
  assert.equal(s.score, 9);
  assert.deepEqual(applyCatch(s, 'blueberry', P), { points: 1, bonus: 5, stun: false }); // 10th
  assert.equal(s.score, 15);
  assert.deepEqual(applyCatch(s, 'goldseed', P), { points: 5, bonus: 0, stun: false });
  assert.equal(s.streak, 10); // the golden seed is not a fruit
  assert.deepEqual(applyCatch(s, 'pinecone', P), { points: 0, bonus: 0, stun: true });
  assert.equal(s.score, 20);
  assert.equal(s.streak, 10); // no loss at all
  for (let i = 0; i < 10; i++) applyCatch(s, 'raspberry', P);
  assert.equal(s.score, 35); // 20th fruit in a row: +5 again
  assert.equal(s.bestStreak, 20);
});

test('Averse: a cherry is worth +3 and counts as a fruit for the streak (caught or missed)', () => {
  assert.ok(isFruit('cherry'));
  const s = createScore();
  assert.deepEqual(applyCatch(s, 'cherry', PH), { points: 3, bonus: 0, stun: false });
  for (let i = 0; i < 8; i++) applyCatch(s, 'raspberry', PH);
  assert.equal(s.streak, 9);
  assert.deepEqual(applyCatch(s, 'cherry', PH), { points: 3, bonus: 5, stun: false }); // 10th fruit in a row is a cherry
  assert.equal(s.score, 3 + 8 + 3 + 5);
  assert.equal(applyMiss(s, 'cherry'), true); // a missed cherry resets the streak
  assert.equal(s.streak, 0);
  assert.equal(s.score, 19);
});

test('only a missed fruit resets the streak (nothing else)', () => {
  const s = createScore();
  for (let i = 0; i < 7; i++) applyCatch(s, 'raspberry', P);
  assert.equal(applyMiss(s, 'leaf'), false);
  assert.equal(applyMiss(s, 'pinecone'), false);
  assert.equal(applyMiss(s, 'goldseed'), false);
  assert.equal(s.streak, 7);
  assert.equal(applyMiss(s, 'blueberry'), true);
  assert.equal(s.streak, 0);
  assert.equal(s.score, 7);
  for (let i = 0; i < 10; i++) applyCatch(s, 'raspberry', P);
  assert.equal(s.score, 22);
});

test('HUD seconds: ceil of the remaining time', () => {
  assert.equal(secondsLeft(0, 60), 60);
  assert.equal(secondsLeft(0.01, 60), 60);
  assert.equal(secondsLeft(1, 60), 59);
  assert.equal(secondsLeft(59.5, 60), 1);
  assert.equal(secondsLeft(60, 60), 0);
  assert.equal(secondsLeft(70, 60), 0);
  assert.equal(secondsLeft(0, 75), 75);
});

/** Plays a whole game sweeping the finger; returns the logs. */
function playFull(mode, seed) {
  const { host, log } = fakeHost({ seed, mode });
  const game = berries.create(host);
  const ctx = stubCtx();
  const kinds = new Set();
  let x = 20;
  runUntil(game, () => log.ends.length > 0, {
    maxMs: 90000,
    each: (t) => {
      if (t % 400 === 0) {
        x = x > 150 ? 20 : x + 23;
        game.pointer({ type: 'drag', x, y: 200 });
      }
      if (t % 160 === 0) game.render(ctx);
      for (const it of game.debug().items) kinds.add(it.kind);
    },
  });
  return { game, log, kinds };
}

test('a full Normal game: countdown, 60 s, gentle end, end() once with the raw result', () => {
  const { game, log, kinds } = playFull('normal', 7);
  assert.equal(log.hud[0].right, '60 s');
  assert.ok(log.hud.some((h) => h.message === '3…'));
  assert.equal(log.ends.length, 1);
  const r = log.ends[0];
  assert.deepEqual(Object.keys(r).sort(), ['completed', 'found', 'moves', 'rounds', 'score']);
  assert.equal(r.completed, true);
  assert.deepEqual([r.rounds, r.found, r.moves], [0, 0, 0]);
  assert.ok(Number.isInteger(r.score) && r.score >= 0);
  assert.equal(String(r.score), lastHud(log, 'left'));
  assert.equal(lastHud(log, 'right'), '0 s');
  assert.ok(log.hud.some((h) => h.message === "C'est parti !"));
  assert.ok(!kinds.has('cherry'));
  const d = game.debug();
  assert.equal(d.phase, 'done');
  assert.ok(d.t >= 60 && d.t <= 60.0001);
  for (let i = 0; i < 300; i++) game.update(100);
  assert.equal(log.ends.length, 1);
});

test('a full « Averse » game: 75 s with cherries, end() once', () => {
  const { game, log, kinds } = playFull('challenge', 21);
  assert.equal(log.hud[0].right, '75 s');
  assert.equal(log.ends.length, 1);
  const r = log.ends[0];
  assert.deepEqual(Object.keys(r).sort(), ['completed', 'found', 'moves', 'rounds', 'score']);
  assert.equal(r.completed, true);
  assert.equal(String(r.score), lastHud(log, 'left'));
  assert.ok(kinds.has('cherry'));
  const d = game.debug();
  assert.equal(d.mode, 'hard');
  assert.ok(d.t >= 75 && d.t <= 75.0001);
});

test('host.weeklyEffect « Semaine des baies » reaches the game: golden seeds x2 (optional field)', () => {
  const plain = berries.create(fakeHost().host);
  assert.equal(plain.debug().weights.goldseed, 5);
  const { host } = fakeHost({ mode: 'challenge' });
  host.weeklyEffect = { berriesWeightMult: { goldseed: 2 } };
  const game = berries.create(host);
  assert.equal(game.debug().weights.goldseed, 8);
  assert.equal(game.debug().weights.cherry, 6);
  plain.destroy();
  game.destroy();
});

test('a pine cone makes the bird dizzy for 1.0 s: it stops following the finger, no points lost', () => {
  assert.equal(B.stunSec, 1.0);
  const { host } = fakeHost({ rand: () => 0.95 }); // always a pine cone at x ≈ 160
  const game = berries.create(host);
  game.pointer({ type: 'press', x: 160, y: 300 });
  runUntil(game, () => game.debug().stun > 0, { maxMs: 20000 });
  const d = game.debug();
  assert.ok(d.stun > 0 && d.stun <= B.stunSec);
  assert.equal(d.score.score, 0);
  const x0 = d.birdX;
  host.rand = () => 0.1; // from now on: raspberries far on the left
  game.pointer({ type: 'drag', x: 20, y: 300 });
  for (let i = 0; i < 20; i++) game.update(16); // 0.32 s < 1.0 s
  assert.equal(game.debug().birdX, x0);
  assert.equal(game.debug().score.score, 0);
  // the pine cones already falling in that column keep it dizzy a while, then it goes
  runUntil(game, () => game.debug().birdX < x0 - 30, { maxMs: 10000 });
  assert.ok(game.debug().birdX < x0 - 30);
});

test('the bird follows the finger anywhere on screen (press, drag, tap), clamped to the field', () => {
  const { host } = fakeHost();
  const game = berries.create(host);
  game.pointer({ type: 'press', x: 2, y: 40 });
  assert.equal(game.debug().target, BIRD_MIN_X);
  game.pointer({ type: 'drag', x: 400, y: 10 });
  assert.equal(game.debug().target, BIRD_MAX_X);
  game.pointer({ type: 'tap', x: 50, y: 300 });
  assert.equal(game.debug().target, 50);
  game.pointer({ type: 'release', x: 120, y: 300 });
  assert.equal(game.debug().target, 50);
  for (let i = 0; i < 60; i++) game.update(16);
  assert.ok(Math.abs(game.debug().birdX - 50) < 1);
});
