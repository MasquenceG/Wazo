// Wazo — Défi de la semaine (GDD §4.14, §10.4). Pure.
// Periods of 7 calendar game days counted from weekly.start (the game day of level 6).
// The theme is chosen without randomness: eligible themes never won first (list order),
// otherwise the least won one; the theme of the previous period is avoided if possible.

import { TUNING } from '../data/tuning.js';
import { WEEKLY } from '../data/weekly.js';
import { WEEKLY_BY_ID } from './catalog.js';
import { dayKey, daysBetween } from './time.js';
import { isUnlocked } from './friendship.js';
import { grant } from './rewards.js';
import { t } from './text.js';

const W = TUNING.weekly;

/** Period number at `now` (-1 before the start). */
export function currentPeriod(state, now) {
  const start = state.weekly && state.weekly.start;
  if (!start) return -1;
  const d = daysBetween(start, dayKey(now));
  return d < 0 ? -1 : Math.floor(d / W.periodDays);
}

/** Can this theme be drawn (requirements met)? */
export function isThemeEligible(state, def) {
  const r = def.requires || {};
  if (r.unlock && !isUnlocked(state, r.unlock)) return false;
  if (r.decor && !state.owned.decors.includes(r.decor)) return false;
  return true;
}

/**
 * Theme of the next period (deterministic).
 * @param {object} state
 * @param {string|null} previous theme of the previous period (avoided if another one is possible)
 * @returns {object|null} WEEKLY entry
 */
export function chooseTheme(state, previous = null) {
  const eligible = WEEKLY.filter((def) => isThemeEligible(state, def));
  if (!eligible.length) return null;
  const others = eligible.filter((def) => def.id !== previous);
  const pool = others.length ? others : eligible;
  const wins = state.weekly.wins || {};
  const never = pool.find((def) => !wins[def.id]);
  if (never) return never;
  let best = pool[0];
  for (const def of pool) if ((wins[def.id] || 0) < (wins[best.id] || 0)) best = def;
  return best;
}

/** Effect object of the current theme ({} if none), until the end of the period (even after success). */
export function weeklyEffect(state, now) {
  const w = state.weekly;
  if (!w || !w.theme) return {};
  if (now != null && currentPeriod(state, now) !== w.period) return {};
  const def = WEEKLY_BY_ID.get(w.theme);
  return (def && def.effect) || {};
}

function themeTexts(def, state) {
  const vars = { n: def.goal.target };
  return {
    name: t(`weekly.themes.${def.id}.name`, vars, state),
    effectText: t(`weekly.themes.${def.id}.effect`, vars, state),
    goalText: t(`weekly.themes.${def.id}.goal`, vars, state),
  };
}

/** Start the weekly challenge (level 6 reached): weekly.start = today, opens period 0. */
export function startWeekly(ctx) {
  const { state, now } = ctx;
  if (!state.weekly.start) state.weekly.start = dayKey(now);
  ensureWeekly(ctx);
}

/**
 * At each catch-up: opens a new period if needed. A previous period not won ->
 * 'weeklyEnded' (soft banner) ; new theme -> 'weeklyStart'.
 */
export function ensureWeekly(ctx) {
  const { state, now } = ctx;
  if (state.phase !== 'play') return;
  if (!state.weekly.start) {
    if (!isUnlocked(state, 'weekly')) return;
    state.weekly.start = dayKey(now);
  }
  const w = state.weekly;
  // A target lowered by an update (tits: 10 visitors -> 4 tits) while the challenge is in progress:
  // keep what she earned, the next step wins (never "7 / 4").
  const current = w.theme && !w.done ? WEEKLY_BY_ID.get(w.theme) : null;
  if (current && w.progress >= current.goal.target) w.progress = current.goal.target - 1;
  const p = currentPeriod(state, now);
  if (p < 0 || p <= w.period) return;
  const previous = w.theme;
  if (previous) {
    if (!w.done) {
      ctx.events.push({ type: 'weeklyEnded', theme: previous, progress: w.progress, target: WEEKLY_BY_ID.get(previous)?.goal.target ?? 0, text: t('weekly.ended', {}, state) });
    }
    w.history.push(previous);
  }
  const def = chooseTheme(state, previous);
  w.period = p;
  w.theme = def ? def.id : null;
  w.progress = 0;
  w.done = false;
  if (def) ctx.events.push({ type: 'weeklyStart', ...getWeekly(state, now), text: t('weekly.start', { theme: themeTexts(def, state).name }, state) });
}

/**
 * Progress of the current challenge, called where progressQuests is.
 * kind: 'observe' {species, decor} | 'berriesPoints' {score} | 'whistle' | 'nest' | 'treat'
 *   | 'minigame' | 'water' | 'pet'
 */
export function progressWeekly(ctx, kind, data = {}) {
  const { state, now } = ctx;
  const w = state.weekly;
  if (!w || !w.theme || w.done || state.phase !== 'play') return;
  if (currentPeriod(state, now) !== w.period) return;
  const def = WEEKLY_BY_ID.get(w.theme);
  if (!def || def.goal.kind !== kind) return;
  if (def.goal.decor && data.decor !== def.goal.decor) return;
  if (def.goal.species && !def.goal.species.includes(data.species)) return;
  const inc = kind === 'berriesPoints' ? Math.max(0, Math.floor(Number(data.score) || 0)) : 1;
  if (!(inc > 0)) return;
  w.progress = Math.min(def.goal.target, w.progress + inc);
  ctx.events.push({ type: 'weeklyProgress', theme: def.id, progress: w.progress, target: def.goal.target });
  if (w.progress < def.goal.target) return;
  w.done = true;
  w.wins[def.id] = (w.wins[def.id] || 0) + 1;
  const first = w.wins[def.id] === 1;
  const specs = first ? [...def.reward, ...W.firstReward] : W.repeatReward;
  const ev = { type: 'weeklyDone', theme: def.id, first, name: themeTexts(def, state).name, text: t('weekly.done', {}, state), rewards: [] };
  ctx.events.push(ev);
  ev.rewards = grant(ctx, specs, `weekly.${def.id}`);
}

/**
 * Selector: the weekly challenge (panel Envies + Carnet -> Souvenirs -> Défis).
 * @returns {{ unlocked: boolean, active: boolean, theme: string|null, name: string, effectText: string,
 *   goalText: string, effect: object, progress: number, target: number, done: boolean, period: number,
 *   daysLeft: number, daysLeftText: string, themes: Array<{ id, name, wins, won, reward }> }}
 */
export function getWeekly(state, now) {
  const w = state.weekly;
  const period = currentPeriod(state, now);
  const active = !!w.theme && period === w.period;
  const def = active ? WEEKLY_BY_ID.get(w.theme) : null;
  const texts = def ? themeTexts(def, state) : { name: '', effectText: '', goalText: '' };
  let daysLeft = 0;
  if (active) {
    const d = daysBetween(w.start, dayKey(now));
    daysLeft = W.periodDays - (d % W.periodDays); // today included: 1 = last day
  }
  return {
    unlocked: isUnlocked(state, 'weekly'),
    active,
    theme: def ? def.id : null,
    ...texts,
    effect: def ? { ...def.effect } : {},
    progress: active ? w.progress : 0,
    target: def ? def.goal.target : 0,
    done: active && w.done,
    period,
    daysLeft,
    daysLeftText: !active ? '' : daysLeft <= 1 ? t('weekly.lastDay', {}, state) : t('weekly.daysLeft', { n: daysLeft }, state),
    themes: WEEKLY.map((x) => ({
      id: x.id,
      name: t(`weekly.themes.${x.id}.name`, {}, state),
      wins: w.wins[x.id] || 0,
      won: (w.wins[x.id] || 0) > 0,
      reward: x.reward.map((r) => ({ ...r })),
    })),
  };
}
