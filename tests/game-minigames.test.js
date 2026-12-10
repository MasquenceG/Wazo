import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setNeeds, setLevel, find } from './game-helpers.js';
import { act, tick } from '../src/game/store.js';
import {
  berriesSeeds, echoSeeds, hideSeeds, echoNoteMs, echoSequenceLength, hideSwapMs, hidePots, hideSwaps,
  berriesFallSpeed, berriesSpawnInterval,
} from '../src/game/minigame-rules.js';
import { reducedSeeds } from '../src/game/minigames.js';

const end = (state, now, game, result) => find(act(state, { type: 'minigameEnd', game, result }, now), 'minigameResult');

test('seed formulas of the three mini-games (GDD §4.4)', () => {
  assert.equal(berriesSeeds(0), 0);
  assert.equal(berriesSeeds(45), 15);
  assert.equal(berriesSeeds(55), 18);
  assert.equal(berriesSeeds(200), 30);
  assert.equal(echoSeeds(6), 15);
  assert.equal(echoSeeds(5), 12);
  assert.equal(echoSeeds(12), 30);
  assert.equal(hideSeeds(6), 18);
  assert.equal(hideSeeds(7), 21);
  assert.equal(hideSeeds(8), 30);
});

test('difficulty curves', () => {
  assert.equal(berriesFallSpeed(0), 45);
  assert.equal(berriesFallSpeed(30), 72.5);
  assert.equal(berriesFallSpeed(60), 100);
  assert.equal(berriesSpawnInterval(0), 0.9);
  assert.ok(Math.abs(berriesSpawnInterval(60) - 0.45) < 1e-12);
  assert.equal(echoNoteMs(1), 600);
  assert.equal(echoNoteMs(12), 325);
  assert.equal(echoNoteMs(20), 300);
  assert.equal(echoSequenceLength(1), 2);
  assert.deepEqual([1, 3, 4, 6, 7, 8].map(hidePots), [3, 3, 4, 4, 5, 5]);
  assert.equal(hideSwaps(1), 4);
  assert.equal(hideSwapMs(1), 420);
  assert.equal(hideSwapMs(8), 220);
});

test('4 full games per day at 100 %, then 25 % (floor, min 1), all games together', () => {
  const { state, now } = newGame();
  setLevel(state, 5);
  setNeeds(state, 60, 60, 60);
  const seeds0 = state.seeds;
  const r = [
    end(state, now, 'berries', { completed: true, score: 45 }),
    end(state, now, 'echo', { completed: true, rounds: 6 }),
    end(state, now, 'hide', { completed: true, found: 6 }),
    end(state, now, 'berries', { completed: true, score: 45 }),
  ];
  assert.deepEqual(r.map((x) => x.seeds), [15, 15, 18, 15]);
  assert.ok(r.every((x) => !x.reduced));
  assert.equal(state.seeds - seeds0, 63);
  const fifth = end(state, now, 'berries', { completed: true, score: 45 });
  assert.equal(fifth.seeds, 3);
  assert.equal(fifth.reduced, true);
  assert.match(fifth.tiredText, /fatigue un peu/);
  assert.equal(end(state, now, 'berries', { completed: true, score: 3 }).seeds, 1);
  assert.equal(end(state, now, 'berries', { completed: true, score: 0 }).seeds, 0);
  assert.equal(reducedSeeds(10, 3), 10);
  assert.equal(reducedSeeds(10, 4), 2);
  assert.equal(reducedSeeds(3, 9), 1);
  assert.equal(reducedSeeds(0, 9), 0);
});

test('a full game: fun +25, satiety -5, friendship +5 (4 per day); abandon gives and takes nothing', () => {
  const { state, now } = newGame();
  setNeeds(state, 50, 50, 20);
  const f0 = state.friendship;
  const r = end(state, now, 'berries', { completed: true, score: 30 });
  assert.equal(r.fun, 25);
  assert.equal(r.satiety, -5);
  assert.equal(r.friendship, 5);
  assert.equal(state.friendship - f0, 5);
  for (let i = 0; i < 4; i++) end(state, now, 'berries', { completed: true, score: 30 });
  assert.equal(state.friendship - f0, 20);

  const before = JSON.stringify({ seeds: state.seeds, needs: state.needs, f: state.friendship, daily: state.daily });
  const ab = end(state, now, 'berries', { completed: false, score: 50 });
  assert.equal(ab.completed, false);
  assert.equal(ab.seeds, 0);
  assert.equal(JSON.stringify({ seeds: state.seeds, needs: state.needs, f: state.friendship, daily: state.daily }), before);
});

test('records: berries score, echo rounds, hide pots found', () => {
  const { state, now } = newGame();
  setLevel(state, 5);
  assert.equal(end(state, now, 'berries', { completed: true, score: 40 }).newRecord, true);
  assert.equal(end(state, now, 'berries', { completed: true, score: 30 }).newRecord, false);
  assert.equal(state.records.berries, 40);
  end(state, now, 'echo', { completed: true, score: 99, rounds: 7 });
  assert.equal(state.records.echo, 7);
  end(state, now, 'hide', { completed: true, found: 5 });
  assert.equal(state.records.hide, 5);
});

test('locked or unknown games are refused', () => {
  const { state, now } = newGame(); // level 2
  const ev = act(state, { type: 'minigameEnd', game: 'echo', result: { completed: true, rounds: 5 } }, now);
  assert.deepEqual([find(ev, 'refused').reason, find(ev, 'refused').level], ['locked', 3]);
  assert.equal(find(act(state, { type: 'minigameEnd', game: 'pong', result: {} }, now), 'refused').reason, 'unknown');
});

test('full rewards come back on the next game day', () => {
  const { state, now } = newGame();
  for (let i = 0; i < 5; i++) end(state, now, 'berries', { completed: true, score: 45 });
  assert.equal(end(state, now, 'berries', { completed: true, score: 45 }).seeds, 3);
  const next = local(2026, 12, 11, 4, 0);
  tick(state, next);
  assert.equal(end(state, next, 'berries', { completed: true, score: 45 }).seeds, 15);
});
