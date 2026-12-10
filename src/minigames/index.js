/**
 * Registry of the mini-games (Contract 3, docs/ARCHITECTURE.md).
 * Each module: default export { id, create(host) → { update, render, pointer, pause, resume, destroy } }.
 */
import berries from './berries.js';
import echo from './echo.js';
import hide from './hide.js';

export const MINIGAMES = { berries, echo, hide };

export default MINIGAMES;
