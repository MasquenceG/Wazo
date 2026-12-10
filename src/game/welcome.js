// Wazo — welcome banner on opening: "Bonjour ! Pendant ton absence, {name} a fait la
// sieste et chanté 12 fois." (GDD §3.1). Pure; generated text is seeded.

import { getPeriod, MINUTE, HOUR } from './time.js';
import { seededRandom, shuffle } from './rng.js';
import { t, format, rawText } from './text.js';

const BACK_MS = 10 * MINUTE;
const SHORT_MS = 3 * HOUR;

/**
 * @param {object} state
 * @param {number} awayMs time since the last tick
 * @param {number} now
 * @param {boolean} reunion absence >= 48 h
 * @returns {{ type: 'welcome', awayMs: number, period: string, reunion: boolean, hello: string, text: string }}
 */
export function buildWelcome(state, awayMs, now, reunion) {
  const period = getPeriod(now);
  const hello = t(`welcome.hello.${period}`, {}, state);
  const rand = seededRandom(state.seed, 'welcome', Math.floor(now / MINUTE));
  let text;
  if (reunion) {
    text = t('welcome.reunion', {}, state);
  } else if (awayMs < BACK_MS) {
    text = t('welcome.back', {}, state);
  } else if (awayMs < SHORT_MS) {
    text = t('welcome.short', { variant: Math.floor(rand() * 3) }, state);
  } else {
    const hours = awayMs / HOUR;
    const n = Math.max(2, Math.min(99, Math.round(hours * 1.5)));
    const pool = [...rawText('welcome.activities')];
    if (hours >= 6) pool.push(...rawText('welcome.nightActivities'));
    const [a, b] = shuffle(pool, rand);
    text = t('welcome.away', { first: format(a, { n }, state), second: format(b, { n }, state) }, state);
  }
  return { type: 'welcome', awayMs, period, reunion, hello, text };
}
