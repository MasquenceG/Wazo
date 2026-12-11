/**
 * Chant en écho — pure rules (GDD §4.4 B, Normal and Défi « Chœur »), no DOM.
 * `E` = echoParams(mode) of src/game/minigame-rules.js (flowers, notes, rounds, noteMsAt, seqLength).
 */

/** Flower → accent swatch of src/data/colors.js (red, yellow, blue, violet). */
export const FLOWER_SWATCHES = { red: 'poppy', yellow: 'buttercup', blue: 'forgetmenot', violet: 'plum' };

/**
 * Sequence + 1 random note (0..n-1). Never three times the same note in a row.
 * The previous notes are kept (round r replays round r-1 plus one note).
 */
export function extendSequence(seq, rand, n = 4) {
  let k = Math.floor(rand() * n);
  for (let guard = 0; guard < 20; guard++) {
    const triple = seq.length >= 2 && seq[seq.length - 1] === k && seq[seq.length - 2] === k;
    if (!triple) break;
    k = Math.floor(rand() * n);
  }
  if (seq.length >= 2 && seq[seq.length - 1] === k && seq[seq.length - 2] === k) k = (k + 1) % n;
  return [...seq, k];
}

/**
 * Grows `seq` until it holds the `length` notes of a round (E.seqLength(r):
 * r + 1 in Normal, r + 2 in « Chœur »), keeping the notes already sung.
 */
export function sequenceForRound(seq, length, rand, n = 4) {
  let out = seq.slice(0, length);
  while (out.length < length) out = extendSequence(out, rand, n);
  return out;
}

/** Timing of round r: note duration E.noteMsAt(r) and lit time (70 % of the note). */
export function roundTiming(round, E) {
  const noteMs = E.noteMsAt(round);
  return { noteMs, litMs: Math.round(noteMs * E.litRatio) };
}

/** Index of the flower whose square tap zone (hit × hit, centred) contains (x, y), else -1. */
export function flowerAt(x, y, flowers, hit) {
  const h = hit / 2;
  for (let i = 0; i < flowers.length; i++) {
    const f = flowers[i];
    if (Math.abs(x - f.x) <= h && Math.abs(y - f.y) <= h) return i;
  }
  return -1;
}

/** Run state: round being played (1-based), rounds succeeded, jokers left, notes sung. */
export function createEchoRun({ jokers = 1 } = {}) {
  return { round: 1, rounds: 0, jokersLeft: jokers, errors: 0, index: 0, notes: 0, over: false, won: false };
}

/**
 * Player taps flower k while repeating `seq`. Mutates `run`.
 * @returns {'ok'|'round'|'win'|'joker'|'end'|'over'}
 *   ok: right note, sequence not finished ; round: round succeeded ;
 *   win: last round succeeded (game over, victory) ; joker: 1st error, same sequence replayed ;
 *   end: error without joker (game over, gently) ; over: game already over.
 */
export function echoTap(run, seq, k, maxRounds) {
  if (run.over) return 'over';
  if (seq[run.index] === k) {
    run.index += 1;
    run.notes += 1;
    if (run.index < seq.length) return 'ok';
    run.index = 0;
    run.rounds += 1;
    if (run.rounds >= maxRounds) {
      run.over = true;
      run.won = true;
      return 'win';
    }
    run.round += 1;
    return 'round';
  }
  run.index = 0;
  run.errors += 1;
  if (run.jokersLeft > 0) {
    run.jokersLeft -= 1;
    return 'joker';
  }
  run.over = true;
  return 'end';
}
