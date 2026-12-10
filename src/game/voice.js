// Wazo — the bird's voice, derived from its name (GDD §4.10). Pure.

import { TUNING } from '../data/tuning.js';
import { hashString, seededRandom, pick } from './rng.js';
import { isUnlocked } from './friendship.js';

/**
 * Selector: voice parameters for src/core/audio.js.
 * f0 = 2200 + hash(name) % 800 Hz. song = 8 notes on the pentatonic scale of f0,
 * order and rhythm from the name's hash: identical forever for a given name.
 * @returns {{ f0: number, piou: { fromHz: number, toHz: number, ms: number }, sulkHz: number,
 *   song: Array<{ degree: number, hz: number, ms: number }>, songUnlocked: boolean }}
 */
export function getVoice(state) {
  const A = TUNING.audio;
  const name = (state.bird && state.bird.name) || '';
  const f0 = A.voiceBaseHz + (hashString(name) % A.voiceRangeHz);
  const rand = seededRandom(name, 'song');
  const song = [];
  for (let i = 0; i < A.songNotes; i++) {
    const degree = Math.floor(rand() * A.songRatios.length);
    song.push({ degree, hz: Math.round(f0 * A.songRatios[degree]), ms: pick(A.songNoteMs, rand) });
  }
  return {
    f0,
    piou: { fromHz: Math.round(f0 * 1.3), toHz: f0, ms: 90 },
    sulkHz: Math.round(f0 * 0.7),
    song,
    songUnlocked: isUnlocked(state, 'song'),
  };
}
