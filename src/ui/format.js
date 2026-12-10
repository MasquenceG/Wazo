// Wazo — display formatting helpers (dates, durations). Pure.

import { t } from '../game/text.js';

/** "1er décembre 2026" / "10 décembre 2026" (local date of a ms timestamp). */
export function formatDate(ms) {
  if (ms == null || !Number.isFinite(Number(ms))) return '';
  const d = new Date(Number(ms));
  const day = d.getDate() === 1 ? '1er' : String(d.getDate());
  return t('calendar.date', { day, month: t('calendar.months', { variant: d.getMonth() }), year: d.getFullYear() });
}

/** Same for a 'YYYY-MM-DD' key. */
export function formatDayKeyLabel(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  if (!y || !m || !d) return '';
  return formatDate(new Date(y, m - 1, d, 12).getTime());
}

/** Minutes left (rounded up) between two timestamps, at least 0. */
export function minutesLeft(until, now) {
  return Math.max(0, Math.ceil((until - now) / 60000));
}

/** Compact number for the HUD (12345 -> "12 345"). */
export function formatCount(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
