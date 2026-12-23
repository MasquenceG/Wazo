// Wazo — save format: versioned JSON + migrations + validation (TECH.md "Sauvegarde"). Pure.
// Reading never touches the current game: a bad text throws a SaveError and the
// caller keeps its state.

import { TUNING } from '../data/tuning.js';
import { DAYS_MILESTONES } from '../data/unlocks.js';
import { SAVE_VERSION, normalizeState } from './state.js';
import { clampNeed } from './needs.js';
import { t } from './text.js';

export const SAVE_TAG = 'wazo';

const levelWith = (levels, points) => {
  let lvl = 1;
  for (let i = 0; i < levels.length; i++) if (points >= levels[i]) lvl = i + 1;
  return lvl;
};

const UNIQUE_KINDS = { color: 'colors', acc: 'acc', perch: 'perches' };

/**
 * v1.0 -> v1.1 (GDD §10.3). Pure data step, before validation and normalizeState.
 * What needs `now` or emits popups (level-ups replayed, weekly start, "Du nouveau !")
 * is left in `save.pendingMigration`, processed by store.loadGame (applyPendingMigration).
 */
export function migrateV1toV2(save) {
  const s = save;
  const friendship = typeof s.friendship === 'number' && Number.isFinite(s.friendship) ? s.friendship : 0;
  // 1. never lower a level
  const oldLevel = levelWith(TUNING.friendship.levelsV1, friendship);
  s.friendship = Math.max(friendship, TUNING.friendship.levels[oldLevel - 1]);
  const newLevel = levelWith(TUNING.friendship.levels, s.friendship);
  // 3. friendship letters already read stay read; the next ones come after level 20
  s.lettersBase = Number.isInteger(s.lettersSent) ? s.lettersSent : 0;
  // 4. one-time catch-up of the unique objects of the days milestones already passed
  const caughtUp = [];
  const count = (s.days && Number(s.days.count)) || 0;
  if (s.owned && typeof s.owned === 'object') {
    for (const m of DAYS_MILESTONES) {
      if (m.days > count) continue;
      for (const r of m.rewards) {
        const key = UNIQUE_KINDS[r.kind];
        if (!key) continue;
        if (!Array.isArray(s.owned[key])) s.owned[key] = [];
        if (s.owned[key].includes(r.id)) continue;
        s.owned[key].push(r.id);
        caughtUp.push({ kind: r.kind, id: r.id, duplicate: false });
      }
    }
  }
  // 5. bird book: the v1.0 "all day species" (15) milestone becomes species15
  if (Array.isArray(s.milestones) && s.milestones.includes('daySpecies')) {
    s.milestones = s.milestones.filter((id) => id !== 'daySpecies');
    if (!s.milestones.includes('species15')) s.milestones.push('species15');
  }
  // 6-7. weekly start and "Du nouveau !" need `now` / events: see applyPendingMigration
  s.flags = s.flags && typeof s.flags === 'object' ? s.flags : {};
  s.flags.v11Intro = s.phase !== 'play';
  s.pendingMigration = { from: 1, oldLevel, newLevel, caughtUp };
  return s;
}

/**
 * v1.2 -> v1.3 (docs/V1.3.md §5). Nothing is removed nor recomputed: new fields (records of the
 * new games, partner) come from normalizeState ; here only the "Du nouveau !" popup is armed.
 */
export function migrateV2toV3(save) {
  const s = save;
  s.flags = s.flags && typeof s.flags === 'object' ? s.flags : {};
  s.flags.v13Intro = s.phase !== 'play';
  return s;
}

/**
 * Migrations: MIGRATIONS[i] upgrades a save object from version i + 1 to i + 2
 * (mutate and/or return it). Invariant: MIGRATIONS.length === SAVE_VERSION - 1.
 */
export const MIGRATIONS = [migrateV1toV2, migrateV2toV3];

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
