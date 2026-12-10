// Wazo — single entry point of the game logic for scenes and UI (ARCHITECTURE.md, Contract 1).
// Pure: no DOM, no hidden Date.now() / Math.random(). `now` = ms epoch.
//
//   createGame({ now, seed })   -> fresh state (phase 'egg')
//   loadGame(jsonText, now)     -> { state, events }   (throws SaveError if the text is invalid)
//   serialize(state)            -> JSON text
//   act(state, action, now)     -> events[]  (MUTATES state; every player action goes through here)
//   tick(state, now)            -> events[]  (~every 10 s: needs, new day, feeder, dated events)
//
// Actions: src/game/actions.js. Events: src/game/events.js. Selectors: exported below.

import { TUNING } from '../data/tuning.js';
import { COLORS } from '../data/colors.js';
import { ACCESSORIES, TREASURES } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { MINIGAMES, TRICKS } from '../data/quests.js';
import { createState } from './state.js';
import { parseSave, serializeState, SaveError } from './save.js';
import { applyElapsed, getNeedBubble as needBubble } from './needs.js';
import { getMood } from './mood.js';
import { HOUR, dayKey, parseDayKey, daysInMonth, getPeriod, getSeason, formatDayKey } from './time.js';
import { seededRandom } from './rng.js';
import { getLevel, getLevelProgress, isUnlocked, unlockLevel } from './friendship.js';
import { grant, resolveLetter, describeReward } from './rewards.js';
import { ensureDay, claimNest } from './days.js';
import { getQuests, claimQuestBonus } from './quests.js';
import { endMinigame } from './minigames.js';
import { getEligibleVisitors, pickVisitor, observe, getCarnet, speciesSeenIn, rarityIn } from './visitors.js';
import { getActiveEvents, checkEventStarts, claimEvent, wish } from './calendar.js';
import { getShop, buy } from './shop.js';
import { setColor, equip, setDecor, setPerch, fillFeeder, getFeeder, checkFeeder } from './style.js';
import { pet, feed, bath, whistle, featherCatch, featherEnd, trick, cuddle } from './care.js';
import { hatch, chooseRobe, setName, placeNest, finishOnboarding, rename, setPronoun, getNameIdea, validateName } from './onboarding.js';
import { getVoice } from './voice.js';
import { getAmbience, isSnowDay } from './ambience.js';
import { buildWelcome } from './welcome.js';
import { paletteToRamps, ZONES, DECOR_BY_ID, PERCH_BY_ID, FOOD_BY_ID, VISITOR_BY_ID } from './catalog.js';
import { t } from './text.js';
import { ACTIONS } from './actions.js';

export { SaveError, t, validateName, getNameIdea, describeReward, dayKey, getPeriod, getSeason };
export { getMood, getLevel, getLevelProgress, isUnlocked, unlockLevel, getQuests, getShop };
export { getEligibleVisitors, pickVisitor, getActiveEvents, getVoice, getAmbience, isSnowDay, getCarnet, getFeeder };

// ---------------------------------------------------------------------------
// Core

function makeCtx(state, now) {
  return { state, now, events: [] };
}

/** Bring the state to `now`: needs, reunion (>= 48 h), new day, feeder, dated events. */
function catchUp(ctx, { welcome = false } = {}) {
  const { state, now } = ctx;
  const last = Number.isFinite(state.lastTick) ? state.lastTick : now;
  const away = now - last;
  let reunion = false;
  if (away < 0) {
    // Clock set back: no decay, restart from now.
    state.lastTick = now;
    ctx.events.push({ type: 'clockBack', byMs: -away });
  } else {
    applyElapsed(state, last, now);
    state.lastTick = now;
    reunion = state.phase === 'play' && away >= TUNING.reunion.minAbsenceH * HOUR;
  }
  if (welcome && state.phase === 'play') ctx.events.push(buildWelcome(state, Math.max(0, away), now, reunion));
  if (reunion) {
    const ev = { type: 'reunion', awayMs: away, rewards: [], text: t('reunion.text', {}, state), partyAfterSec: TUNING.reunion.partyAfterSec };
    ctx.events.push(ev);
    ev.rewards = grant(ctx, TUNING.reunion.gift, 'reunion');
  }
  ensureDay(ctx);
  checkFeeder(ctx);
  if (state.phase === 'play') checkEventStarts(ctx);
}

function run(state, now, fn) {
  const ctx = makeCtx(state, now);
  const moodBefore = getMood(state).id;
  fn(ctx);
  const moodAfter = getMood(state).id;
  if (moodAfter !== moodBefore) ctx.events.push({ type: 'moodChanged', from: moodBefore, to: moodAfter });
  if (moodAfter !== 'sulky') state.flags.reconciled = false;
  return ctx.events;
}

function setSetting(ctx, key, value) {
  const { state } = ctx;
  if (key === 'sfx' || key === 'ambience') {
    const v = Number(value);
    if (!Number.isFinite(v)) return ctx.events.push({ type: 'refused', action: 'setSetting', reason: 'invalid', key });
    state.settings[key] = Math.min(1, Math.max(0, v));
  } else if (key === 'vibrate') {
    state.settings.vibrate = !!value;
  } else {
    return ctx.events.push({ type: 'refused', action: 'setSetting', reason: 'unknown', key });
  }
  ctx.events.push({ type: 'settingChanged', key, value: state.settings[key], settings: { ...state.settings } });
}

const HANDLERS = {
  hatch: (ctx) => hatch(ctx),
  chooseRobe: (ctx, a) => chooseRobe(ctx, a.robe),
  setName: (ctx, a) => setName(ctx, a.name, a.pronoun),
  placeNest: (ctx) => placeNest(ctx),
  finishOnboarding: (ctx) => finishOnboarding(ctx),
  pet: (ctx, a) => pet(ctx, a.streak),
  feed: (ctx, a) => feed(ctx, a.food),
  bath: (ctx) => bath(ctx),
  whistle: (ctx) => whistle(ctx),
  featherCatch: (ctx) => featherCatch(ctx),
  featherEnd: (ctx) => featherEnd(ctx),
  trick: (ctx, a) => trick(ctx, a.trick),
  cuddle: (ctx, a) => cuddle(ctx, a.seconds),
  claimNest: (ctx) => claimNest(ctx),
  observe: (ctx, a) => observe(ctx, a.species),
  minigameEnd: (ctx, a) => endMinigame(ctx, a.game, a.result),
  claimEvent: (ctx, a) => claimEvent(ctx, a.id),
  claimQuestBonus: (ctx) => claimQuestBonus(ctx),
  wish: (ctx) => wish(ctx),
  buy: (ctx, a) => buy(ctx, a.id, a.qty),
  setColor: (ctx, a) => setColor(ctx, a.zone, a.color),
  equip: (ctx, a) => equip(ctx, a.slot, a.id ?? null),
  setDecor: (ctx, a) => setDecor(ctx, a.decor),
  setPerch: (ctx, a) => setPerch(ctx, a.perch),
  fillFeeder: (ctx) => fillFeeder(ctx),
  rename: (ctx, a) => rename(ctx, a.name),
  setSetting: (ctx, a) => setSetting(ctx, a.key, a.value),
  setPronoun: (ctx, a) => setPronoun(ctx, a.pronoun),
};

function phaseAllows(phase, type) {
  const def = ACTIONS[type];
  if (!def) return false;
  return def.phases === '*' || def.phases.includes(phase);
}

/**
 * Create a fresh game (before onboarding).
 * @param {{ now: number, seed: number }} opts seed: any 32-bit integer (drawn once by the caller)
 */
export function createGame({ now, seed }) {
  return createState({ now, seed });
}

/**
 * Load a save text: migrations, offline progression (max 14 days), clock set back,
 * reunion (>= 48 h), new game day (wishes seeded by hash(seed + dayKey)), days
 * together, daily find reset, dated events.
 * @param {string} jsonText
 * @param {number} now
 * @returns {{ state: object, events: object[] }}
 * @throws {SaveError} invalid text: the caller's current state is untouched
 */
export function loadGame(jsonText, now) {
  const state = parseSave(jsonText);
  const events = run(state, now, (ctx) => catchUp(ctx, { welcome: true }));
  return { state, events };
}

/** State -> JSON text (version included). */
export function serialize(state) {
  return serializeState(state);
}

/** Periodic update (~every tuning.needs.tickSec). */
export function tick(state, now) {
  return run(state, now, (ctx) => catchUp(ctx));
}

/**
 * Apply a player action (see src/game/actions.js). Mutates `state`.
 * @param {object} state
 * @param {{ type: string }} action
 * @param {number} now
 * @returns {object[]} events (see src/game/events.js)
 */
export function act(state, action, now) {
  return run(state, now, (ctx) => {
    catchUp(ctx);
    const type = action && action.type;
    const handler = HANDLERS[type];
    if (!handler) {
      ctx.events.push({ type: 'refused', action: type ?? null, reason: 'unknownAction' });
      return;
    }
    if (!phaseAllows(state.phase, type)) {
      ctx.events.push({ type: 'refused', action: type, reason: 'phase', phase: state.phase });
      return;
    }
    handler(ctx, action);
    if (state.phase === 'play') checkEventStarts(ctx);
  });
}

// ---------------------------------------------------------------------------
// Selectors (read only)

/** Need bubble above the bird (lowest gauge < 40) with its cadence, or null. */
export function getNeedBubble(state) {
  return needBubble(state, getMood(state).id);
}

/** Look of the bird for the renderer. */
export function getBird(state) {
  return {
    name: state.bird.name,
    pronoun: state.bird.pronoun,
    phase: state.phase,
    robe: state.bird.robe,
    palette: { ...state.bird.palette },
    ramps: paletteToRamps(state.bird.palette),
    equip: { ...state.bird.equip },
    molted: state.bird.molted,
    perch: PERCH_BY_ID.get(state.perch) || PERCHES[0],
    decor: DECOR_BY_ID.get(state.decor) || DECORS[0],
  };
}

/** Current decor data (scene points). */
export function getDecor(state) {
  return DECOR_BY_ID.get(state.decor) || DECORS[0];
}

/** Walk panel: decor cards. */
export function getWalk(state) {
  const level = getLevel(state);
  return DECORS.map((d) => {
    const owned = state.owned.decors.includes(d.id);
    const seen = speciesSeenIn(state, d.id);
    return {
      id: d.id,
      name: d.name,
      thumb: { ...d.thumb },
      owned,
      current: state.decor === d.id,
      price: d.price,
      level: d.level,
      locked: level < d.level,
      canBuy: !owned && level >= d.level && state.seeds >= d.price,
      speciesSeen: seen.seen.length,
      speciesTotal: seen.total,
      speciesSeenIds: seen.seen,
    };
  });
}

/** Style panel: swatches, accessories, perches with ownership. */
export function getStyle(state) {
  const worn = state.bird.equip;
  return {
    open: isUnlocked(state, 'workshop'),
    zones: ZONES.slice(),
    palette: { ...state.bird.palette },
    colors: COLORS.map((c) => ({ id: c.id, name: c.name, ramp: c.ramp.slice(), owned: state.owned.colors.includes(c.id), source: c.source })),
    accessories: ACCESSORIES.map((a) => ({
      id: a.id,
      name: a.name,
      slot: a.slot,
      owned: state.owned.acc.includes(a.id),
      worn: worn[a.slot] === a.id,
    })),
    perches: PERCHES.map((p) => ({ id: p.id, name: p.name, owned: state.owned.perches.includes(p.id), current: state.perch === p.id })),
  };
}

/** Play panel: feather, tricks, mini-games (lock, record). */
export function getPlayMenu(state) {
  return {
    feather: { maxCatches: TUNING.feather.maxCatches, maxSec: TUNING.feather.maxSec },
    tricks: TRICKS.map((tr) => ({ id: tr.id, name: tr.label, level: tr.level, locked: !isUnlocked(state, `trick.${tr.id}`) })),
    minigames: MINIGAMES.map((g) => ({
      id: g.id,
      name: g.name,
      level: g.level,
      locked: !isUnlocked(state, `minigame.${g.id}`),
      record: state.records[g.id] || 0,
    })),
    fullGamesLeft: Math.max(0, TUNING.minigame.fullRewardsPerDay - state.daily.fullGames),
  };
}

/** Treasure box. */
export function getTreasures(state) {
  const items = TREASURES.map((x) => ({ id: x.id, name: x.name, rarity: x.rarity, phrase: x.phrase, owned: state.treasures.includes(x.id) }));
  const count = items.filter((x) => x.owned).length;
  return { items, count, total: TREASURES.length, complete: count === TREASURES.length };
}

/** Calendar grid of a month (Monday first): a feather on each played day. */
export function getCalendar(state, year, month) {
  const played = new Set(state.days.played);
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const offset = (first + 6) % 7;
  const days = [];
  for (let d = 1; d <= daysInMonth(year, month); d++) {
    const key = formatDayKey(year, month, d);
    days.push({ day: d, key, played: played.has(key) });
  }
  return { year, month, monthName: t('calendar.months', { variant: month - 1 }), offset, days, playedCount: days.filter((d) => d.played).length };
}

/** Letters received (friendship, 365 days, secret dates). */
export function getLetters(state) {
  return state.letters.map((l) => resolveLetter(l, state));
}

/** Souvenirs tab of the bird book. */
export function getSouvenirs(state) {
  const fav = state.bird.favoriteKnown ? FOOD_BY_ID.get(state.bird.favoriteFood) : null;
  return {
    daysTogether: state.days.count,
    hatchedAt: state.hatchedAt,
    favorite: fav ? { id: fav.id, name: fav.name } : null,
    records: { ...state.records },
    certificateAt: state.certificateAt,
    titles: state.titles.slice(),
    letters: getLetters(state),
  };
}

/** "Demain : ..." teaser of the end of the session. */
export function getTomorrowTeaser(state, now) {
  const rand = seededRandom(state.seed, 'teaser', dayKey(now));
  const unseenRare = state.owned.decors.filter((d) =>
    [...VISITOR_BY_ID.values()].some((v) => !v.night && !state.carnet[v.id] && rarityIn(v, d) && rarityIn(v, d) !== 'C'),
  );
  if (unseenRare.length) {
    const decor = unseenRare[Math.floor(rand() * unseenRare.length)];
    return t('quests.tomorrow', { variant: 0, decorAt: t(`decorsAt.${decor}`, {}, state) }, state);
  }
  return t('quests.tomorrow', { variant: 1 + Math.floor(rand() * 2) }, state);
}

/** Summary of the day for the top bar badges. */
export function getToday(state, now) {
  const q = getQuests(state);
  return {
    dayKey: state.daily.dayKey,
    nestFull: state.phase === 'play' && !state.daily.nestClaimed,
    questsLeft: q.left,
    questBonus: q.bonus,
    fullGamesLeft: Math.max(0, TUNING.minigame.fullRewardsPerDay - state.daily.fullGames),
    daysTogether: state.days.count,
    events: getActiveEvents(state, now).map((e) => e.id),
  };
}

/** { year, month, day } of the bird's hatch day (or null). */
export function getHatchDate(state) {
  return state.hatchedAt != null ? parseDayKey(dayKey(state.hatchedAt)) : null;
}
