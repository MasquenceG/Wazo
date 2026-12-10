/**
 * Cache-cache — pure rules (GDD §4.4 C), no DOM. Pots, swaps and swap
 * durations per round come from src/game/minigame-rules.js.
 */
import { hidePots, hideSwaps, hideSwapMs } from '../game/minigame-rules.js';

/** Pots, swaps and swap duration (ms) of round r (1-based). */
export function roundConfig(r) {
  return { pots: hidePots(r), swaps: hideSwaps(r), swapMs: hideSwapMs(r) };
}

/**
 * Centres x of n pots, evenly spaced and centred, never overlapping (gap ≥ potSize)
 * and inside the screen with `margin` px on each side.
 */
export function potXs(n, { width = 180, potSize = 32, margin = 4, maxGap = 46 } = {}) {
  if (n <= 1) return [Math.round(width / 2)];
  const span = width - 2 * margin - potSize; // first centre → last centre
  const gap = Math.min(maxGap, Math.floor(span / (n - 1)));
  const x0 = width / 2 - (gap * (n - 1)) / 2;
  return Array.from({ length: n }, (_, i) => Math.round(x0 + i * gap));
}

/** Slot of the bird's pot after swapping slots a and b. */
export function applySwap(slot, [a, b]) {
  if (slot === a) return b;
  if (slot === b) return a;
  return slot;
}

/** Slot of the bird's pot after a list of swaps. */
export function finalSlot(start, swaps) {
  return swaps.reduce(applySwap, start);
}

/**
 * Random swaps between pairs of slots [a, b] (a < b): about half of them move
 * the bird's pot, at least one always does, and the same pair never comes twice
 * in a row (it would look like nothing happened).
 */
export function genSwaps(n, count, birdSlot, rand) {
  const swaps = [];
  let slot = birdSlot;
  let moved = false;
  const other = (a) => {
    let b = Math.floor(rand() * (n - 1));
    if (b >= a) b += 1;
    return b;
  };
  for (let i = 0; i < count; i++) {
    const involve = (i === count - 1 && !moved) || rand() < 0.5;
    let pair = null;
    for (let guard = 0; guard < 20; guard++) {
      const a = involve ? slot : Math.floor(rand() * n);
      const b = other(a);
      pair = a < b ? [a, b] : [b, a];
      const prev = swaps[swaps.length - 1];
      if (!prev || prev[0] !== pair[0] || prev[1] !== pair[1]) break;
    }
    swaps.push(pair);
    const next = applySwap(slot, pair);
    if (next !== slot) moved = true;
    slot = next;
  }
  return swaps;
}

/**
 * Positions during a swap at progress p ∈ [0, 1] (eased): the pot leaving xFrom
 * travels on the upper arc, the other one on a small lower arc (in front).
 * @returns {{up:{x,y}, down:{x,y}}}
 */
export function swapPose(p, xFrom, xTo, baseY, { hUp = 12, hDown = 5 } = {}) {
  const k = Math.max(0, Math.min(1, p));
  const e = k * k * (3 - 2 * k);
  const s = Math.sin(Math.PI * e);
  return {
    up: { x: xFrom + (xTo - xFrom) * e, y: baseY - hUp * s },
    down: { x: xTo + (xFrom - xTo) * e, y: baseY + hDown * s },
  };
}

/**
 * Slot whose generous tap zone contains (x, y), else -1. Zone: half the gap
 * between pots (≥ 20 px) on each side of the centre, from 34 px above the pot
 * centre to 26 px below it.
 */
export function potAt(x, y, xs, potY) {
  if (y < potY - 34 || y > potY + 26) return -1;
  const gap = xs.length > 1 ? xs[1] - xs[0] : 64;
  const half = Math.max(20, gap / 2);
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < xs.length; i++) {
    const d = Math.abs(x - xs[i]);
    if (d <= half && d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}
