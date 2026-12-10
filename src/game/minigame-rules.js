// Wazo — pure formulas of the mini-games (GDD §4.4), shared with src/minigames/.
// All parameters come from src/data/tuning.js.

import { TUNING } from '../data/tuning.js';

const B = TUNING.berries;
const E = TUNING.echo;
const H = TUNING.hide;

/** Berry rain: base fall speed (px/s) at time t (s), before the +-10 % jitter. */
export function berriesFallSpeed(t) {
  const k = Math.min(1, Math.max(0, t / B.durationSec));
  return B.fallSpeed.from + (B.fallSpeed.to - B.fallSpeed.from) * k;
}

/** Berry rain: spawn interval (s) at time t (s). */
export function berriesSpawnInterval(t) {
  const k = Math.min(1, Math.max(0, t / B.durationSec));
  return B.spawnInterval.from - (B.spawnInterval.from - B.spawnInterval.to) * k;
}

/** Berry rain seeds: min(30, floor(score / 3)). */
export function berriesSeeds(score) {
  return Math.min(B.seeds.max, Math.floor(Math.max(0, score) / B.seeds.divisor));
}

/** Echo: note duration (ms) of round r (1-based): max(300, 600 - 25 (r - 1)). */
export function echoNoteMs(r) {
  return Math.max(E.noteMs.min, E.noteMs.base - E.noteMs.step * (r - 1));
}

/** Echo: length of the sequence of round r: r + 1 notes. */
export function echoSequenceLength(r) {
  return r + 1;
}

/** Echo seeds: min(30, floor(2.5 x rounds succeeded)). */
export function echoSeeds(rounds) {
  return Math.min(E.seeds.max, Math.floor(E.seeds.perRound * Math.max(0, rounds)));
}

/** Hide-and-seek: number of pots of round r (1-based). */
export function hidePots(r) {
  return H.pots[Math.min(H.pots.length, Math.max(1, r)) - 1];
}

/** Hide-and-seek: number of swaps of round r: 3 + r. */
export function hideSwaps(r) {
  return H.swapsBase + r;
}

/** Hide-and-seek: duration (ms) of one swap at round r: max(220, 450 - 30 r). */
export function hideSwapMs(r) {
  return Math.max(H.swapMs.min, H.swapMs.base - H.swapMs.step * r);
}

/** Hide-and-seek seeds: 3 per pot found + 6 if 8/8, max 30. */
export function hideSeeds(found) {
  const f = Math.max(0, Math.min(H.rounds, found));
  return Math.min(H.seeds.max, H.seeds.perFind * f + (f >= H.rounds ? H.seeds.perfectBonus : 0));
}

/** Base seeds (before the daily reduction) of a result. */
export function minigameBaseSeeds(game, result) {
  if (game === 'berries') return berriesSeeds(result.score);
  if (game === 'echo') return echoSeeds(result.rounds);
  if (game === 'hide') return hideSeeds(result.found);
  return 0;
}

/** Value kept as record: berries score, echo rounds, hide pots found. */
export function recordValue(game, result) {
  if (game === 'berries') return result.score;
  if (game === 'echo') return result.rounds;
  if (game === 'hide') return result.found;
  return 0;
}
