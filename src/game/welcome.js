// Wazo — welcome banner on opening: "Bonjour ! Pendant ton absence, {name} a fait la
// sieste et chanté 12 fois." (GDD §3.1). Pure; generated text is seeded.

import { TUNING } from '../data/tuning.js';
import { getPeriod, dayKey, localHour, MINUTE, HOUR } from './time.js';
import { seededRandom, shuffle } from './rng.js';
import { t, format, rawText } from './text.js';
import { getHello } from './calendar.js';

const BACK_MS = 10 * MINUTE;
const SHORT_MS = 3 * HOUR;
const SMALL_HOURS_END = 5; // night 0-5 h: "Coucou, oiseau de nuit !" ; 5-7 h: "Bonjour !"

/**
 * Key of welcome.hello for the local hour: the period, except that the night period
 * (22-7 h) only says "Bonsoir" until midnight; then 'smallHours' (0-5 h), 'earlyMorning' (5-7 h).
 */
export function helloKey(now) {
  const period = getPeriod(now);
  if (period !== 'night') return period;
  const h = localHour(now);
  if (h >= TUNING.time.periods.night) return 'night';
  return h < SMALL_HOURS_END ? 'smallHours' : 'earlyMorning';
}

/**
 * @param {object} state
 * @param {number} awayMs time since the last tick
 * @param {number} now
 * @param {boolean} reunion absence >= 48 h
 * On a secret date, the first opening of that game day greets with the secret `hello`
 * (secretHello: true) ; state.flags.secretHello remembers the day (mutated here).
 * @returns {{ type: 'welcome', awayMs: number, period: string, reunion: boolean, hello: string, text: string, secretHello: boolean }}
 */
export function buildWelcome(state, awayMs, now, reunion) {
  const period = getPeriod(now);
  let hello = t(`welcome.hello.${helloKey(now)}`, {}, state);
  let secretHello = false;
  const secret = getHello(state, now);
  const key = dayKey(now);
  if (secret && state.flags.secretHello !== key) {
    hello = secret;
    secretHello = true;
    state.flags.secretHello = key;
  }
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
  return { type: 'welcome', awayMs, period, reunion, hello, text, secretHello };
}
