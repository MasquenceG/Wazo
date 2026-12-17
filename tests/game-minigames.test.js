import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setNeeds, setLevel, find, findAll } from './game-helpers.js';
import { act, tick, getPlayMenu, getMedals } from '../src/game/store.js';
import {
  berriesSeeds, echoSeeds, hideSeeds, pairsSeeds, echoNoteMs, echoSequenceLength, hideSwapMs, hidePots, hideSwaps,
  berriesFallSpeed, berriesSpawnInterval, berriesParams, echoParams, hideParams, pairsParams, normalizeMode,
} from '../src/game/minigame-rules.js';
import { reducedSeeds } from '../src/game/minigames.js';
import { medalReached } from '../src/game/medals.js';

const end = (state, now, game, result, mode) => find(act(state, { type: 'minigameEnd', game, mode, result }, now), 'minigameResult');

test('seed formulas of the 8 modes (GDD §10.1)', () => {
  // Pluie de baies: min(16, floor(score / 7)) ; Averse: min(24, floor(score / 8))
  assert.deepEqual([0, 45, 55, 124, 125, 200].map((s) => berriesSeeds(s)), [0, 6, 7, 16, 16, 16]);
  assert.deepEqual([0, 60, 119, 210, 400].map((s) => berriesSeeds(s, 'hard')), [0, 7, 14, 24, 24]);
  // Chant en écho: min(16, floor(1.6 r)) ; Chœur: floor(1.7 r), max 24
  assert.deepEqual([5, 6, 10, 12].map((r) => echoSeeds(r)), [8, 9, 16, 16]);
  assert.deepEqual([6, 12, 14].map((r) => echoSeeds(r, 'challenge')), [10, 20, 23]);
  // Cache-cache: floor(1.5 per pot) + 4 if perfect, max 16 ; Grand cache-cache: 2 per pot + 4 if 10/10, max 24
  assert.deepEqual([6, 7, 8].map((f) => hideSeeds(f)), [9, 10, 16]);
  assert.deepEqual([8, 9, 10].map((f) => hideSeeds(f, 'hard')), [16, 18, 24]);
  // Jeu des paires: clamp(16 - (moves - 8), 5, 16) ; Grand jeu: clamp(24 - (moves - 11), 7, 24)
  assert.deepEqual([6, 8, 10, 14, 20, 40].map((m) => pairsSeeds(m)), [16, 16, 14, 10, 5, 5]);
  assert.deepEqual([8, 11, 14, 20, 40].map((m) => pairsSeeds(m, true)), [24, 24, 21, 15, 7]);
  assert.equal(pairsSeeds(14, 'hard'), 21);
  assert.equal(normalizeMode('challenge'), 'hard');
  assert.equal(normalizeMode(undefined), 'normal');
});

test('difficulty curves and parameters per mode', () => {
  assert.equal(berriesFallSpeed(0), 50);
  assert.equal(berriesFallSpeed(30), 80);
  assert.equal(berriesFallSpeed(60), 110);
  assert.equal(berriesSpawnInterval(0), 0.9);
  assert.ok(Math.abs(berriesSpawnInterval(60) - 0.45) < 1e-12);
  const bh = berriesParams('hard');
  assert.deepEqual([bh.durationSec, bh.fallSpeedAt(0), bh.fallSpeedAt(75), bh.points.cherry, bh.weights.cherry], [75, 60, 140, 3, 6]);
  assert.deepEqual(berriesParams().weights, { raspberry: 42, blueberry: 28, goldseed: 5, leaf: 10, pinecone: 15 });
  // weekly 'berries': goldseed x2, the tuning object is not mutated
  assert.equal(berriesParams('normal', { berriesWeightMult: { goldseed: 2 } }).weights.goldseed, 10);
  assert.equal(berriesParams().weights.goldseed, 5);
  assert.equal(echoNoteMs(1), 600);
  assert.equal(echoNoteMs(12), 325);
  assert.equal(echoNoteMs(20), 300);
  assert.equal(echoSequenceLength(1), 2);
  assert.equal(echoSequenceLength(1, 'hard'), 3);
  const eh = echoParams('challenge');
  assert.deepEqual([eh.maxRounds, eh.jokers, eh.noteMsAt(1), eh.noteMsAt(11), eh.noteMsAt(14), eh.seqLength(14)], [14, 1, 480, 280, 260, 16]);
  assert.deepEqual([1, 3, 4, 6, 7, 8].map((r) => hidePots(r)), [3, 3, 4, 4, 5, 5]);
  assert.equal(hideSwaps(1), 4);
  assert.equal(hideSwapMs(1), 420);
  assert.equal(hideSwapMs(8), 220);
  const hh = hideParams('hard');
  assert.deepEqual([hh.rounds, hh.potsAt(1), hh.potsAt(10), hh.swapsAt(1), hh.swapMsAt(1), hh.swapMsAt(10)], [10, 4, 5, 5, 395, 200]);
  assert.deepEqual([pairsParams().pairs, pairsParams().rowsY.length, pairsParams('hard').pairs, pairsParams('hard').rowsY.length], [6, 3, 8, 4]);
});

test('4 full games per day at 100 %, then 25 % (floor, min 1), all games together', () => {
  const { state, now } = newGame();
  setLevel(state, 8);
  setNeeds(state, 60, 60, 60);
  const seeds0 = state.seeds;
  const r = [
    end(state, now, 'berries', { completed: true, score: 45 }),
    end(state, now, 'echo', { completed: true, rounds: 5 }),
    end(state, now, 'hide', { completed: true, found: 5 }),
    end(state, now, 'pairs', { completed: true, moves: 16 }),
  ];
  assert.deepEqual(r.map((x) => x.seeds), [6, 8, 7, 8]);
  assert.ok(r.every((x) => !x.reduced && x.medals.length === 0));
  assert.equal(state.seeds - seeds0, 29);
  const fifth = end(state, now, 'berries', { completed: true, score: 45 });
  assert.equal(fifth.seeds, 1);
  assert.equal(fifth.reduced, true);
  assert.match(fifth.tiredText, /fatigue un peu/);
  assert.equal(end(state, now, 'berries', { completed: true, score: 14 }).seeds, 1);
  assert.equal(end(state, now, 'berries', { completed: true, score: 0 }).seeds, 0);
  assert.equal(reducedSeeds(10, 3), 10);
  assert.equal(reducedSeeds(10, 4), 2);
  assert.equal(reducedSeeds(3, 9), 1);
  assert.equal(reducedSeeds(0, 9), 0);
  assert.equal(reducedSeeds(10, 4, 5), 10);
});

test('a full game: fun +25, satiety -5, friendship +5 (4 per day); abandon gives and takes nothing', () => {
  const { state, now } = newGame();
  setNeeds(state, 50, 50, 20);
  const f0 = state.friendship;
  const r = end(state, now, 'berries', { completed: true, score: 30 });
  assert.equal(r.fun, 25);
  assert.equal(r.satiety, -5);
  assert.equal(r.friendship, 5);
  assert.equal(r.mode, 'normal');
  assert.equal(state.friendship - f0, 5);
  for (let i = 0; i < 4; i++) end(state, now, 'berries', { completed: true, score: 30 });
  assert.equal(state.friendship - f0, 20);

  const before = JSON.stringify({ seeds: state.seeds, needs: state.needs, f: state.friendship, daily: state.daily });
  const ab = end(state, now, 'berries', { completed: false, score: 50 });
  assert.equal(ab.completed, false);
  assert.equal(ab.seeds, 0);
  assert.equal(JSON.stringify({ seeds: state.seeds, needs: state.needs, f: state.friendship, daily: state.daily }), before);
});

test('records per mode: berries score, echo rounds, hide pots found, pairs fewest moves', () => {
  const { state, now } = newGame();
  setLevel(state, 15);
  assert.equal(end(state, now, 'berries', { completed: true, score: 40 }).newRecord, true);
  assert.equal(end(state, now, 'berries', { completed: true, score: 30 }).newRecord, false);
  assert.equal(state.records.berries, 40);
  const hard = end(state, now, 'berries', { completed: true, score: 30 }, 'challenge');
  assert.deepEqual([hard.mode, hard.recordKey, hard.newRecord], ['hard', 'berriesHard', true]);
  assert.equal(state.records.berriesHard, 30);
  assert.equal(state.records.berries, 40);
  end(state, now, 'echo', { completed: true, score: 99, rounds: 7 });
  assert.equal(state.records.echo, 7);
  end(state, now, 'hide', { completed: true, found: 5 });
  assert.equal(state.records.hide, 5);
  assert.equal(end(state, now, 'pairs', { completed: true, moves: 18 }).newRecord, true);
  assert.equal(end(state, now, 'pairs', { completed: true, moves: 20 }).newRecord, false);
  assert.equal(end(state, now, 'pairs', { completed: true, moves: 12 }).newRecord, true);
  assert.equal(state.records.pairs, 12);
  // mode may also come inside result (Contract 3 host)
  assert.equal(end(state, now, 'pairs', { completed: true, moves: 30, mode: 'challenge' }).recordKey, 'pairsHard');
  const menu = getPlayMenu(state, now).minigames.find((g) => g.id === 'pairs');
  assert.deepEqual([menu.record, menu.hard.record, menu.hard.locked, menu.lowerIsBetter], [12, 30, false, true]);
});

test('locked or unknown games and locked Défi modes are refused', () => {
  const { state, now } = newGame(); // level 2
  const ev = act(state, { type: 'minigameEnd', game: 'echo', result: { completed: true, rounds: 5 } }, now);
  assert.deepEqual([find(ev, 'refused').reason, find(ev, 'refused').level], ['locked', 3]);
  assert.equal(find(act(state, { type: 'minigameEnd', game: 'pong', result: {} }, now), 'refused').reason, 'unknown');
  setLevel(state, 10);
  const hard = act(state, { type: 'minigameEnd', game: 'berries', mode: 'hard', result: { completed: true, score: 50 } }, now);
  assert.deepEqual([find(hard, 'refused').reason, find(hard, 'refused').level], ['locked', 11]);
  assert.equal(find(act(state, { type: 'minigameEnd', game: 'pairs', mode: 'hard', result: { completed: true, moves: 9 } }, now), 'refused').level, 15);
});

test('full rewards come back on the next game day', () => {
  const { state, now } = newGame();
  for (let i = 0; i < 5; i++) end(state, now, 'berries', { completed: true, score: 45 });
  assert.equal(end(state, now, 'berries', { completed: true, score: 45 }).seeds, 1);
  const next = local(2026, 12, 11, 4, 0);
  tick(state, next);
  assert.equal(end(state, next, 'berries', { completed: true, score: 45 }).seeds, 6);
});

test('medals: thresholds, gold only in Défi, a direct gold gives the 3 medals, the 4 golds give the title', () => {
  assert.ok(medalReached('berries', 'bronze', 'normal', { score: 60 }));
  assert.ok(!medalReached('berries', 'silver', 'normal', { score: 99 }));
  assert.ok(!medalReached('berries', 'gold', 'normal', { score: 500 }));
  assert.ok(medalReached('berries', 'gold', 'hard', { score: 120 }));
  assert.ok(medalReached('pairs', 'silver', 'normal', { moves: 10 }));
  assert.ok(!medalReached('pairs', 'bronze', 'normal', { moves: 15 }));
  assert.ok(!medalReached('pairs', 'bronze', 'normal', { moves: 0 }), 'no moves = no medal');

  const { state, now } = newGame();
  setLevel(state, 15);
  const seeds0 = state.seeds;
  const ev = act(state, { type: 'minigameEnd', game: 'berries', mode: 'hard', result: { completed: true, score: 130 } }, now);
  const medals = findAll(ev, 'medal');
  assert.deepEqual(medals.map((m) => m.tier), ['bronze', 'silver', 'gold']);
  assert.deepEqual(find(ev, 'minigameResult').medals, ['bronze', 'silver', 'gold']);
  assert.ok(medals[2].rewards.some((r) => r.kind === 'treasure'));
  assert.ok(medals.every((m) => m.text.length > 10));
  assert.equal(state.seeds - seeds0, berriesSeeds(130, 'hard') + 15 + 30 + 60 + (medals[2].rewards.find((r) => r.kind === 'treasure').seeds || 0));
  assert.equal(state.medals.berries, 'gold');
  // no medal twice
  assert.equal(findAll(act(state, { type: 'minigameEnd', game: 'berries', mode: 'hard', result: { completed: true, score: 130 } }, now), 'medal').length, 0);
  // silver then gold
  assert.deepEqual(findAll(act(state, { type: 'minigameEnd', game: 'echo', result: { completed: true, rounds: 10 } }, now), 'medal').map((m) => m.tier), ['bronze', 'silver']);
  act(state, { type: 'minigameEnd', game: 'hide', mode: 'hard', result: { completed: true, found: 10 } }, now);
  act(state, { type: 'minigameEnd', game: 'echo', mode: 'hard', result: { completed: true, rounds: 10 } }, now);
  assert.ok(!state.titles.includes('ace'));
  const last = act(state, { type: 'minigameEnd', game: 'pairs', mode: 'hard', result: { completed: true, moves: 13 } }, now);
  const all = find(last, 'medalsAllGold');
  assert.ok(all && all.text.length > 10);
  assert.ok(state.titles.includes('ace'));
  assert.deepEqual(getMedals(state).map((m) => [m.game, m.best]), [['berries', 'gold'], ['echo', 'gold'], ['hide', 'gold'], ['pairs', 'gold']]);
});
