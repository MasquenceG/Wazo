// Wazo — welcome banner on opening: "Bonjour ! Pendant ton absence, {name} a fait la
// sieste et chanté 12 fois." (GDD §3.1). Pure; generated text is seeded.

import { getPeriod, dayKey, MINUTE, HOUR } from './time.js';
import { seededRandom, shuffle } from './rng.js';
import { t, format, rawText } from './text.js';
import { getHello } from './calendar.js';

const BACK_MS = 10 * MINUTE;
const SHORT_MS = 3 * HOUR;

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
  let hello = t(`welcome.hello.${period}`, {}, state);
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
