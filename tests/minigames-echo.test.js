import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS } from '../src/data/colors.js';
import { echoParams } from '../src/game/minigame-rules.js';
import { mulberry32 } from '../src/game/rng.js';
import { fakeHost, lastHud, runUntil, stubCtx, sequence } from './minigames-helpers.js';
import echo from '../src/minigames/echo.js';
import {
  FLOWER_SWATCHES, extendSequence, sequenceForRound, roundTiming, flowerAt, createEchoRun, echoTap,
} from '../src/minigames/echo-logic.js';

const E = echoParams('normal');
const EH = echoParams('challenge');

test('sequences grow by one note per round and keep the previous notes', () => {
  const rand = mulberry32(3);
  let seq = [];
  for (let r = 1; r <= 12; r++) {
    const next = sequenceForRound(seq, E.seqLength(r), rand);
    assert.equal(next.length, r + 1);
    assert.deepEqual(next.slice(0, seq.length), seq);
    assert.ok(next.every((k) => Number.isInteger(k) && k >= 0 && k < 4));
    seq = next;
  }
  // the same round asked twice (joker replay) does not change the sequence
  assert.deepEqual(sequenceForRound(seq, E.seqLength(11), rand), seq.slice(0, 12));
});

test('never three times the same note in a row', () => {
  assert.deepEqual(extendSequence([2, 2], () => 0.5), [2, 2, 3]); // 0.5 → 2, forced to another note
  assert.deepEqual(extendSequence([2, 2], sequence(0.5, 0.5, 0.1)), [2, 2, 0]);
  assert.deepEqual(extendSequence([1, 2], () => 0.5), [1, 2, 2]);
  const rand = mulberry32(11);
  let seq = [];
  for (let i = 0; i < 400; i++) seq = extendSequence(seq, rand);
  for (let i = 2; i < seq.length; i++) assert.ok(!(seq[i] === seq[i - 1] && seq[i] === seq[i - 2]));
  assert.deepEqual([0, 1, 2, 3].map((k) => seq.filter((x) => x === k).length > 50), [true, true, true, true]);
});

test('tempo: max(300, 600 - 25 (r - 1)) ms, flowers lit 70 % of the note', () => {
  assert.deepEqual(roundTiming(1, E), { noteMs: 600, litMs: 420 });
  assert.deepEqual(roundTiming(5, E), { noteMs: 500, litMs: 350 });
  assert.deepEqual(roundTiming(12, E), { noteMs: 325, litMs: Math.round(325 * 0.7) });
  assert.equal(roundTiming(20, E).noteMs, 300);
});

test('flowers: 40×40 tap zones around (50,190) (130,190) (50,260) (130,260); 4 GDD colours', () => {
  const F = E.flowers;
  assert.equal(flowerAt(50, 190, F, 40), 0);
  assert.equal(flowerAt(130, 190, F, 40), 1);
  assert.equal(flowerAt(50, 260, F, 40), 2);
  assert.equal(flowerAt(130, 260, F, 40), 3);
  assert.equal(flowerAt(30, 170, F, 40), 0); // corner of the zone
  assert.equal(flowerAt(29, 190, F, 40), -1);
  assert.equal(flowerAt(90, 225, F, 40), -1); // between the flowers
  assert.equal(flowerAt(150, 280, F, 40), 3);
  assert.equal(flowerAt(151, 280, F, 40), -1);
  assert.deepEqual(F.map((f) => f.color), ['red', 'yellow', 'blue', 'violet']);
  for (const f of F) assert.ok(COLORS.some((c) => c.id === FLOWER_SWATCHES[f.color]), f.color);
});

test('run: right notes go on, first error = joker (same sequence), second error ends gently', () => {
  const run = createEchoRun({ jokers: 1 });
  const seq = [0, 1, 2];
  assert.equal(echoTap(run, seq, 0, 12), 'ok');
  assert.equal(echoTap(run, seq, 1, 12), 'ok');
  assert.equal(echoTap(run, seq, 3, 12), 'joker');
  assert.deepEqual([run.index, run.rounds, run.round, run.jokersLeft, run.over], [0, 0, 1, 0, false]);
  assert.equal(echoTap(run, seq, 0, 12), 'ok');
  assert.equal(echoTap(run, seq, 1, 12), 'ok');
  assert.equal(echoTap(run, seq, 2, 12), 'round');
  assert.deepEqual([run.rounds, run.round, run.notes], [1, 2, 5]);
  assert.equal(echoTap(run, [0, 1, 2, 3], 2, 12), 'end');
  assert.equal(run.over, true);
  assert.equal(run.won, false);
  assert.equal(run.rounds, 1);
  assert.equal(echoTap(run, [0, 1, 2, 3], 0, 12), 'over');
});

test('run: victory after round 12', () => {
  const run = createEchoRun({ jokers: 1 });
  let res;
  for (let r = 1; r <= 12; r++) {
    const seq = Array.from({ length: r + 1 }, (_, i) => i % 4);
    for (const k of seq) res = echoTap(run, seq, k, 12);
  }
  assert.equal(res, 'win');
  assert.deepEqual([run.rounds, run.won, run.over, run.notes], [12, true, true, 90]);
});

/** Plays the game: taps the expected flower (or a wrong one when `wrongAt(round)` says so). */
function play(game, { wrongAt = () => false, each = null, maxMs = 600000 } = {}) {
  const F = E.flowers;
  const errorsDone = new Set();
  return runUntil(game, () => game.debug().ended, {
    maxMs,
    dt: 16,
    each: (t) => {
      const d = game.debug();
      if (each) each(d, t);
      if (d.phase !== 'input') return;
      const expected = d.seq[d.run.index];
      let k = expected;
      if (!errorsDone.has(d.run.round) && d.run.index === 1 && wrongAt(d.run.round)) {
        errorsDone.add(d.run.round); // one mistake per listed round
        k = (expected + 1) % 4;
      }
      game.pointer({ type: 'press', x: F[k].x, y: F[k].y });
    },
  });
}

test('a perfect game: 12 rounds, victory, end() once with rounds 12', () => {
  const { host, log } = fakeHost({ seed: 5 });
  const game = echo.create(host);
  const ctx = stubCtx();
  play(game, { each: (d, t) => { if (t % 96 === 0) game.render(ctx); } });
  assert.equal(log.ends.length, 1);
  assert.deepEqual(log.ends[0], { completed: true, score: 90, rounds: 12, found: 0, moves: 0 });
  assert.equal(lastHud(log, 'message'), 'Douze manches ! Quel duo !');
  // HUD: the round once (right), the length of the melody on the left (no duplicate)
  assert.equal(lastHud(log, 'right'), 'Manche 12 / 12');
  assert.equal(lastHud(log, 'left'), 'Mélodie : 13 notes');
  assert.ok(log.hud.every((h) => h.left === undefined || !/Manche/.test(h.left)), 'the round is never shown twice');
  for (let i = 0; i < 200; i++) game.update(100);
  assert.equal(log.ends.length, 1);
});

test('the bird sings the melody at the flower frequencies, lit 70 % of each note', () => {
  const { host, log } = fakeHost({ seed: 9 });
  const game = echo.create(host);
  runUntil(game, () => game.debug().phase === 'input');
  const d = game.debug();
  const notes = log.audio.filter((a) => a[0] === 'note' && E.notesHz.includes(a[1]) && a[2] === 420);
  assert.deepEqual(notes.map((a) => a[1]), d.seq.map((k) => E.notesHz[k]));
  assert.equal(d.seq.length, 2);
  assert.equal(d.timing.noteMs, E.noteMsAt(1));
});

test('first mistake: « Oups ! » and the same melody again; second mistake ends gently with the rounds succeeded', () => {
  const { host, log } = fakeHost({ seed: 2 });
  const game = echo.create(host);
  const seqs = [];
  play(game, {
    wrongAt: (r) => r === 3 || r === 5,
    each: (d) => {
      if (d.phase === 'listen' && (!seqs.length || seqs[seqs.length - 1].join() !== d.seq.join())) seqs.push(d.seq);
    },
  });
  assert.ok(log.hud.some((h) => h.message === 'Oups ! On la refait ensemble ?'));
  assert.equal(log.ends.length, 1);
  const r = log.ends[0];
  assert.equal(r.completed, true);
  assert.equal(r.rounds, 4);
  // notes sung: rounds 1-4 (2+3+4+5) + the first right note before each mistake (r3, r5)
  assert.equal(r.score, 2 + 3 + 4 + 5 + 1 + 1);
  assert.equal(lastHud(log, 'message'), `On a chanté ${r.score} notes ensemble !`);
  // the replayed melody after the joker is the same one
  assert.equal(seqs.filter((s) => s.length === 4).length, 1);
});

test('no time limit while the player thinks', () => {
  const { host, log } = fakeHost();
  const game = echo.create(host);
  runUntil(game, () => game.debug().phase === 'input');
  for (let i = 0; i < 6000; i++) game.update(100); // 10 minutes
  assert.equal(game.debug().phase, 'input');
  assert.equal(log.ends.length, 0);
});

test('pause during the melody: no more notes; resume sings it again from the start', () => {
  const { host, log } = fakeHost({ seed: 4 });
  const game = echo.create(host);
  runUntil(game, () => game.debug().phase === 'listen' && log.audio.some((a) => a[0] === 'note' && a[2] === 420));
  game.pause();
  const before = log.audio.length;
  for (let i = 0; i < 100; i++) game.update(100);
  assert.equal(log.audio.length, before);
  game.resume();
  const seq = game.debug().seq;
  const mark = log.audio.length;
  runUntil(game, () => game.debug().phase === 'input');
  const sung = log.audio.slice(mark).filter((a) => a[0] === 'note' && a[2] === 420).map((a) => a[1]);
  assert.deepEqual(sung, seq.map((k) => E.notesHz[k]));
});

test('taps are ignored while the bird sings and outside the flowers', () => {
  const { host } = fakeHost({ seed: 4 });
  const game = echo.create(host);
  runUntil(game, () => game.debug().phase === 'listen');
  game.pointer({ type: 'press', x: 50, y: 190 });
  assert.equal(game.debug().run.errors + game.debug().run.notes, 0);
  runUntil(game, () => game.debug().phase === 'input');
  game.pointer({ type: 'press', x: 90, y: 225 });
  game.pointer({ type: 'tap', x: 50, y: 190 }); // flowers answer on press only
  assert.equal(game.debug().run.errors + game.debug().run.notes, 0);
});

test('« Chœur »: sequences of r + 2 notes (3 at round 1), still growing by one note and keeping the previous ones', () => {
  const rand = mulberry32(8);
  let seq = [];
  for (let r = 1; r <= 14; r++) {
    const next = sequenceForRound(seq, EH.seqLength(r), rand);
    assert.equal(next.length, r + 2);
    assert.deepEqual(next.slice(0, seq.length), seq);
    seq = next;
  }
  assert.equal(seq.length, 16);
});

test('« Chœur » tempo: max(260, 480 − 20 (r − 1)) ms, lit 70 %', () => {
  assert.deepEqual(roundTiming(1, EH), { noteMs: 480, litMs: 336 });
  assert.deepEqual(roundTiming(6, EH), { noteMs: 380, litMs: 266 });
  assert.equal(roundTiming(12, EH).noteMs, 260);
  assert.equal(roundTiming(14, EH).noteMs, 260);
});

test('a perfect « Chœur » game: 3 notes to start, 14 rounds, victory, end() once', () => {
  const { host, log } = fakeHost({ seed: 13, mode: 'challenge' });
  const game = echo.create(host);
  runUntil(game, () => game.debug().phase === 'input');
  assert.equal(game.debug().seq.length, 3);
  const first = log.audio.filter((a) => a[0] === 'note' && EH.notesHz.includes(a[1]) && a[2] === 336);
  assert.equal(first.length, 3);
  assert.equal(lastHud(log, 'right'), 'Manche 1 / 14');
  assert.equal(lastHud(log, 'left'), 'Mélodie : 3 notes');
  play(game);
  assert.equal(log.ends.length, 1);
  // notes sung: 3 + 4 + … + 16
  assert.deepEqual(log.ends[0], { completed: true, score: 133, rounds: 14, found: 0, moves: 0 });
  assert.equal(lastHud(log, 'message'), 'Quatorze manches ! Un vrai chœur !');
  assert.equal(lastHud(log, 'right'), 'Manche 14 / 14');
  assert.equal(lastHud(log, 'left'), 'Mélodie : 16 notes');
});

test('« Chœur » keeps one joker: the second mistake ends gently with the rounds succeeded', () => {
  const { host, log } = fakeHost({ seed: 14, mode: 'challenge' });
  const game = echo.create(host);
  play(game, { wrongAt: (r) => r === 2 || r === 4 });
  assert.ok(log.hud.some((h) => h.message === 'Oups ! On la refait ensemble ?'));
  assert.equal(log.ends.length, 1);
  assert.equal(log.ends[0].rounds, 3);
  assert.equal(log.ends[0].score, 3 + 4 + 5 + 1 + 1);
});