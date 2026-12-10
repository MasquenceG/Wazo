// Wazo — save format: versioned JSON + migrations + validation (TECH.md "Sauvegarde"). Pure.
// Reading never touches the current game: a bad text throws a SaveError and the
// caller keeps its state.

import { TUNING } from '../data/tuning.js';
import { SAVE_VERSION, normalizeState } from './state.js';
import { clampNeed } from './needs.js';
import { t } from './text.js';

export const SAVE_TAG = 'wazo';

/**
 * Migrations: MIGRATIONS[i] upgrades a save object from version i + 1 to i + 2
 * (mutate and/or return it). Invariant: MIGRATIONS.length === SAVE_VERSION - 1.
 * Example for a future version 2:
 *   (save) => { save.newField = save.oldField ?? 0; delete save.oldField; return save; }
 */
export const MIGRATIONS = [];

const PHASES = ['egg', 'robe', 'name', 'nest', 'tutorial', 'play'];

/** Error with a French message for the player. code: 'empty'|'json'|'notWazo'|'tooNew'|'invalid'. */
export class SaveError extends Error {
  constructor(code, detail = '') {
    super(t(`save.errors.${code}`, { detail }));
    this.name = 'SaveError';
    this.code = code;
    this.detail = detail;
  }
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Apply migrations up to `target` (default SAVE_VERSION). */
export function migrate(save, migrations = MIGRATIONS, target = SAVE_VERSION) {
  let data = save;
  while (data.version < target) {
    const step = migrations[data.version - 1];
    if (typeof step !== 'function') throw new SaveError('invalid', `migration ${data.version}`);
    const from = data.version;
    data = step(data) || data;
    data.version = from + 1;
  }
  return data;
}

function check(cond, detail) {
  if (!cond) throw new SaveError('invalid', detail);
}

function validate(s) {
  check(isNum(s.seed), 'seed');
  check(isNum(s.lastTick), 'lastTick');
  check(typeof s.phase === 'string' && PHASES.includes(s.phase), 'phase');
  check(isObj(s.bird), 'bird');
  check(typeof s.bird.name === 'string', 'bird.name');
  check(isObj(s.needs), 'needs');
  for (const k of TUNING.needs.keys) check(isNum(s.needs[k]), `needs.${k}`);
  check(isNum(s.friendship) && s.friendship >= 0, 'friendship');
  check(isNum(s.seeds) && s.seeds >= 0, 'seeds');
  if (s.owned !== undefined) check(isObj(s.owned), 'owned');
  if (s.daily !== undefined) check(isObj(s.daily), 'daily');
  if (s.days !== undefined) check(isObj(s.days), 'days');
}

/**
 * Parse, check, migrate and complete a save text.
 * @param {string} text
 * @returns {object} state (not yet brought to `now`: see store.loadGame)
 * @throws {SaveError}
 */
export function parseSave(text) {
  if (typeof text !== 'string' || !text.trim()) throw new SaveError('empty');
  let data;
  try {
    data = JSON.parse(text.trim());
  } catch {
    throw new SaveError('json');
  }
  if (!isObj(data) || data.game !== SAVE_TAG || !Number.isInteger(data.version) || data.version < 1) {
    throw new SaveError('notWazo');
  }
  if (data.version > SAVE_VERSION) throw new SaveError('tooNew');
  data = migrate(data);
  validate(data);
  const state = normalizeState(data);
  for (const k of TUNING.needs.keys) state.needs[k] = clampNeed(state.needs[k]);
  state.seeds = Math.max(0, Math.floor(state.seeds));
  state.seed = state.seed >>> 0;
  return state;
}

/** State -> JSON text (version and tag included). */
export function serializeState(state) {
  return JSON.stringify({ ...state, game: SAVE_TAG, version: SAVE_VERSION });
}
