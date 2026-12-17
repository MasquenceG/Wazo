// Wazo — pure formulas of the mini-games (GDD §4.4), shared with src/minigames/.
// All parameters come from src/data/tuning.js. Modes: 'normal' | 'hard' (Défi);
// 'challenge' (Contract 3 host.mode) is accepted as a synonym of 'hard'.

import { TUNING } from '../data/tuning.js';

const B = TUNING.berries;
const E = TUNING.echo;
const H = TUNING.hide;
const P = TUNING.pairs;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp01 = (t, duration) => clamp(t / duration, 0, 1);

/** 'hard' | 'challenge' -> 'hard' ; anything else -> 'normal'. */
export function normalizeMode(mode) {
  return mode === 'hard' || mode === 'challenge' ? 'hard' : 'normal';
}

const isHard = (mode) => normalizeMode(mode) === 'hard';

// ---------------------------------------------------------------------------
// Parameters per mode (objects consumed by the scenes and *-logic.js)

/**
 * Berry rain parameters. Normal 60 s ; Défi « Averse » 75 s, faster, + cherry (3 pts).
 * @param {'normal'|'hard'|'challenge'} [mode]
 * @param {object} [effect] weekly effect (weeklyEffect(state, now)): berriesWeightMult
 *   multiplies the weights (Semaine des baies: goldseed x2, both modes)
 * @returns {{ mode, durationSec, fallSpeed:{from,to,jitter}, spawnInterval:{from,to}, weights:object,
 *   points:{fruit, cherry?, goldseed, streakEvery, streakBonus}, stunSec, followLerp, maxSpeed, birdFeetY,
 *   catchBox:{w,h}, spawnY, spawnX:{min,max}, seeds:{divisor,max},
 *   fallSpeedAt(t): number, spawnIntervalAt(t): number }}
 */
export function berriesParams(mode, effect = {}) {
  const hard = isHard(mode);
  const o = hard ? TUNING.berriesHard : {};
  const p = {
    ...B,
    ...o,
    mode: hard ? 'hard' : 'normal',
    fallSpeed: { ...(o.fallSpeed || B.fallSpeed) },
    spawnInterval: { ...(o.spawnInterval || B.spawnInterval) },
    weights: { ...(o.weights || B.weights) },
    points: { ...B.points, ...(o.points || {}) },
    catchBox: { ...B.catchBox },
    spawnX: { ...B.spawnX },
    seeds: { ...(o.seeds || B.seeds) },
  };
  const mult = (effect && effect.berriesWeightMult) || {};
  for (const [k, m] of Object.entries(mult)) if (p.weights[k] != null) p.weights[k] *= m;
  p.fallSpeedAt = (t) => p.fallSpeed.from + (p.fallSpeed.to - p.fallSpeed.from) * lerp01(t, p.durationSec);
  p.spawnIntervalAt = (t) => p.spawnInterval.from - (p.spawnInterval.from - p.spawnInterval.to) * lerp01(t, p.durationSec);
  return p;
}

/**
 * Echo parameters. Normal: r + 1 notes, 12 rounds ; Défi « Chœur »: r + 2 notes, faster, 14 rounds.
 * @returns {{ mode, notesHz, flowers, flowerSize, flowerHit, birdFeetY, litRatio, maxRounds, jokers,
 *   extraNotes, noteMs:{base,step,min}, seeds:{perRound,max}, noteMsAt(r): number, seqLength(r): number }}
 */
export function echoParams(mode) {
  const hard = isHard(mode);
  const o = hard ? TUNING.echoHard : {};
  const p = {
    ...E,
    ...o,
    mode: hard ? 'hard' : 'normal',
    notesHz: E.notesHz.slice(),
    flowers: E.flowers.map((f) => ({ ...f })),
    noteMs: { ...(o.noteMs || E.noteMs) },
    seeds: { ...(o.seeds || E.seeds) },
  };
  p.noteMsAt = (r) => Math.max(p.noteMs.min, p.noteMs.base - p.noteMs.step * (r - 1));
  p.seqLength = (r) => r + p.extraNotes;
  return p;
}

/**
 * Hide-and-seek parameters. Normal 8 rounds ; Défi « Grand cache-cache » 10 rounds, more pots.
 * @returns {{ mode, rounds, pots:number[], potsY, potSize, jumpInSec, swapsBase, swapMs:{base,step,min},
 *   seeds:{perFind,perfectBonus,max}, potsAt(r): number, swapsAt(r): number, swapMsAt(r): number }}
 */
export function hideParams(mode) {
  const hard = isHard(mode);
  const o = hard ? TUNING.hideHard : {};
  const p = {
    ...H,
    ...o,
    mode: hard ? 'hard' : 'normal',
    pots: (o.pots || H.pots).slice(),
    swapMs: { ...(o.swapMs || H.swapMs) },
    seeds: { ...(o.seeds || H.seeds) },
  };
  p.potsAt = (r) => p.pots[clamp(r, 1, p.pots.length) - 1];
  p.swapsAt = (r) => p.swapsBase + r;
  p.swapMsAt = (r) => Math.max(p.swapMs.min, p.swapMs.base - p.swapMs.step * r);
  return p;
}

/**
 * Memory pairs parameters. Normal 6 pairs (4 x 3) ; Défi « Grand jeu » 8 pairs (4 x 4).
 * @returns {{ mode, pairs, colsX:number[], rowsY:number[], card:{w,h}, mismatchSec, birdFeetY,
 *   seeds:{base,par,perMove,min,max} }}
 */
export function pairsParams(mode) {
  const hard = isHard(mode);
  const o = hard ? TUNING.pairsHard : {};
  return {
    ...P,
    ...o,
    mode: hard ? 'hard' : 'normal',
    colsX: (o.colsX || P.colsX).slice(),
    rowsY: (o.rowsY || P.rowsY).slice(),
    card: { ...P.card },
    seeds: { ...(o.seeds || P.seeds) },
  };
}

// ---------------------------------------------------------------------------
// v1.0 helpers (Normal mode), kept for compatibility

/** Berry rain: base fall speed (px/s) at time t (s), before the +-10 % jitter. */
export function berriesFallSpeed(t, mode) {
  return berriesParams(mode).fallSpeedAt(t);
}

/** Berry rain: spawn interval (s) at time t (s). */
export function berriesSpawnInterval(t, mode) {
  return berriesParams(mode).spawnIntervalAt(t);
}

/** Echo: note duration (ms) of round r (1-based). */
export function echoNoteMs(r, mode) {
  return echoParams(mode).noteMsAt(r);
}

/** Echo: length of the sequence of round r: r + 1 notes (r + 2 in Chœur). */
export function echoSequenceLength(r, mode) {
  return r + (isHard(mode) ? TUNING.echoHard.extraNotes : E.extraNotes);
}

/** Hide-and-seek: number of pots of round r (1-based). */
export function hidePots(r, mode) {
  return hideParams(mode).potsAt(r);
}

/** Hide-and-seek: number of swaps of round r: 3 + r (4 + r in Défi). */
export function hideSwaps(r, mode) {
  return hideParams(mode).swapsAt(r);
}

/** Hide-and-seek: duration (ms) of one swap at round r. */
export function hideSwapMs(r, mode) {
  return hideParams(mode).swapMsAt(r);
}

// ---------------------------------------------------------------------------
// Seeds (before the daily reduction)

/** Berry rain seeds: Normal min(16, floor(score / 7)) ; Averse min(24, floor(score / 8)). */
export function berriesSeeds(score, mode) {
  const s = (isHard(mode) ? TUNING.berriesHard : B).seeds;
  return Math.min(s.max, Math.floor(Math.max(0, score) / s.divisor));
}

export const berriesHardSeeds = (score) => berriesSeeds(score, 'hard');

/** Echo seeds: min(16, floor(1.6 x rounds)) ; Chœur 1.7, max 24. */
export function echoSeeds(rounds, mode) {
  const s = (isHard(mode) ? TUNING.echoHard : E).seeds;
  return Math.min(s.max, Math.floor(s.perRound * Math.max(0, rounds)));
}

export const echoHardSeeds = (rounds) => echoSeeds(rounds, 'hard');

/** Hide-and-seek seeds: floor(1.5 x pots found) + 4 if perfect, max 16 ; Défi 2 per pot + 4, max 24. */
export function hideSeeds(found, mode) {
  const p = hideParams(mode);
  const f = clamp(found, 0, p.rounds);
  return Math.min(p.seeds.max, Math.floor(p.seeds.perFind * f) + (f >= p.rounds ? p.seeds.perfectBonus : 0));
}

export const hideHardSeeds = (found) => hideSeeds(found, 'hard');

/**
 * Memory pairs seeds: clamp(base - perMove x (moves - par), min, max).
 * Normal: clamp(16 - (moves - 8), 5, 16) ; Grand jeu: clamp(24 - (moves - 11), 7, 24).
 * @param {number} moves
 * @param {boolean|'normal'|'hard'|'challenge'} [hard]
 */
export function pairsSeeds(moves, hard = false) {
  const s = (hard === true || isHard(hard) ? TUNING.pairsHard : P).seeds;
  return clamp(s.base - s.perMove * (Math.max(0, moves) - s.par), s.min, s.max);
}

/** Base seeds (before the daily reduction) of a complete result. */
export function minigameBaseSeeds(game, result, mode) {
  if (game === 'berries') return berriesSeeds(result.score, mode);
  if (game === 'echo') return echoSeeds(result.rounds, mode);
  if (game === 'hide') return hideSeeds(result.found, mode);
  if (game === 'pairs') return pairsSeeds(result.moves, mode);
  return 0;
}

// ---------------------------------------------------------------------------
// Records

/** Key of state.records for a game and mode ('berries', 'berriesHard', 'pairsHard'...). */
export function recordKey(game, mode) {
  return isHard(mode) ? `${game}Hard` : game;
}

/** Value kept as record: berries score, echo rounds, hide pots found, pairs moves. */
export function recordValue(game, result) {
  if (game === 'berries') return result.score;
  if (game === 'echo') return result.rounds;
  if (game === 'hide') return result.found;
  if (game === 'pairs') return result.moves;
  return 0;
}

/** Is `value` a new record over `prev`? Pairs: fewer moves is better (prev 0 = no record). */
export function isNewRecord(game, value, prev) {
  if (game === 'pairs') return value > 0 && (prev === 0 || value < prev);
  return value > prev;
}
