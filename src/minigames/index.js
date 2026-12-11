/**
 * Registry of the mini-games (Contract 3, docs/ARCHITECTURE.md).
 * Each module: default export { id, create(host) → { update, render, pointer, pause, resume, destroy } }.
 * Every game reads host.mode ('normal' | 'challenge', 'hard' accepted) and its numbers
 * from src/game/minigame-rules.js (*Params(mode)); berries also reads the optional
 * host.weeklyEffect; pairs also reads host.collection and host.signature(speciesId).
 */
import berries from './berries.js';
import echo from './echo.js';
import hide from './hide.js';
import pairs from './pairs.js';

export const MINIGAMES = { berries, echo, hide, pairs };

export default MINIGAMES;
