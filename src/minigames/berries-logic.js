/**
 * Berry rain — pure rules (GDD §4.4 A, Normal and Défi « Averse »), no DOM.
 * `B` = berriesParams(mode) of src/game/minigame-rules.js (numbers + fallSpeedAt / spawnIntervalAt).
 */
import { pickWeightedKey } from '../game/rng.js';

/** Fruits count for the streak (the cherry exists only in « Averse »). */
export const FRUITS = ['raspberry', 'blueberry', 'cherry'];
export const KINDS = ['raspberry', 'blueberry', 'cherry', 'goldseed', 'leaf', 'pinecone'];
export const isFruit = (kind) => FRUITS.includes(kind);

/** Catch box placement: centred CATCH_DX px ahead of the feet (beak side), CATCH_TOP px above them. */
export const CATCH_DX = 3;
export const CATCH_TOP = 30;
/** Hit square of a falling 12x12 object (its visible core). */
export const ITEM_HIT = 8;
/** Bird feet stay in [BIRD_MIN_X, BIRD_MAX_X] so every spawn column can be reached. */
export const BIRD_MIN_X = 14;
export const BIRD_MAX_X = 166;
/** Objects reaching this y (centre) have landed on the grass. */
export const GROUND_Y = 292;

/**
 * Follow step: x += (target - x) × min(1, followLerp·dt), speed capped at maxSpeed.
 * @param {number} dtSec
 */
export function followStep(x, target, dtSec, { followLerp, maxSpeed }) {
  const want = (target - x) * Math.min(1, followLerp * dtSec);
  const cap = maxSpeed * dtSec;
  return x + Math.max(-cap, Math.min(cap, want));
}

/** Weighted kind (B.weights: Normal 42/28/5/10/15, Averse 36/26/cherry 6/4/10/18). */
export function pickKind(rand, weights) {
  return pickWeightedKey(weights, rand);
}

/**
 * New falling object at time t (s): y = spawnY, x uniform in [spawnX.min, spawnX.max],
 * speed = B.fallSpeedAt(t) ± jitter.
 */
export function spawnItem(t, rand, B) {
  const kind = pickKind(rand, B.weights);
  const x = B.spawnX.min + rand() * (B.spawnX.max - B.spawnX.min);
  const jitter = 1 + B.fallSpeed.jitter * (rand() * 2 - 1);
  return { kind, x, x0: x, y: B.spawnY, vy: B.fallSpeedAt(t) * jitter, phase: rand() * Math.PI * 2, age: 0, flip: false };
}

/** Leaves are scenery: they never collide. */
export function collides(kind) {
  return kind !== 'leaf';
}

/** Catch box (20x12 on the upper body) of the bird whose feet are at (birdX, footY). */
export function catchBox(birdX, footY, flip, B) {
  const cx = birdX + (flip ? -CATCH_DX : CATCH_DX);
  return { x: cx - B.catchBox.w / 2, y: footY - CATCH_TOP, w: B.catchBox.w, h: B.catchBox.h };
}

/** Overlap of an object's hit square (centred on item.x, item.y) with a box. */
export function hits(item, box) {
  const h = ITEM_HIT / 2;
  return item.x + h > box.x && item.x - h < box.x + box.w && item.y + h > box.y && item.y - h < box.y + box.h;
}

/** Fresh score state. */
export function createScore() {
  return { score: 0, streak: 0, bestStreak: 0, caught: 0, missed: 0 };
}

/**
 * Applies a catch. Fruit +1 (cherry +3), +5 every 10 fruits in a row, golden
 * seed +5 (not a fruit), pine cone: stun only (never any point lost). Mutates `s`.
 * @returns {{points:number, bonus:number, stun:boolean}}
 */
export function applyCatch(s, kind, P) {
  let points = 0;
  let bonus = 0;
  let stun = false;
  if (isFruit(kind)) {
    points = kind === 'cherry' ? (P.cherry ?? P.fruit) : P.fruit;
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    if (s.streak % P.streakEvery === 0) bonus = P.streakBonus;
    s.caught += 1;
  } else if (kind === 'goldseed') {
    points = P.goldseed;
    s.caught += 1;
  } else if (kind === 'pinecone') {
    stun = true;
  }
  s.score += points + bonus;
  return { points, bonus, stun };
}

/** A fruit (cherry included) that reaches the grass resets the streak (nothing else). @returns {boolean} streak reset */
export function applyMiss(s, kind) {
  if (!isFruit(kind)) return false;
  s.missed += 1;
  const had = s.streak > 0;
  s.streak = 0;
  return had;
}

/** Seconds shown in the HUD: ceil of the remaining time, never negative. */
export function secondsLeft(t, durationSec) {
  return Math.max(0, Math.ceil(durationSec - t - 1e-9));
}
