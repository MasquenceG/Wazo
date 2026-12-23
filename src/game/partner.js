// Wazo — the partner of the endgame (docs/V1.3.md §4). Pure.
// state.partner = { stage, lastDay, name, since }
//   stage 0 nobody yet, 1 seen from afar, 2 came closer, 3 settled for good
//   lastDay = game day of the last visit (one step per day played) ; since = ms, when it settled
// Passive on purpose: no need, no item, no friendship. The scene decides WHEN a visit
// plays (partnerVisitDue) and reports it with the action partnerVisit.

import { TUNING } from '../data/tuning.js';
import { COLOR_BY_ID, ROBE_BY_ID, ZONES } from './catalog.js';
import { validateName } from './onboarding.js';
import { hashString } from './rng.js';
import { dayKey } from './time.js';
import { isUnlocked } from './friendship.js';
import { t } from './text.js';

export const PARTNER_SETTLED = 3;

/** Opposite sex of the bird: follows a pronoun changed in the Options. */
export function partnerPronoun(state) {
  return state.bird.pronoun === 'elle' ? 'il' : 'elle';
}

/** Text about the partner: {name} {il} {e}... = the partner, {bird} = the main bird. */
export function partnerText(key, state, vars = {}) {
  return t(key, { ...vars, name: state.partner.name, pronoun: partnerPronoun(state), bird: state.bird.name }, state);
}

const hex = (n) => Math.round(n).toString(16).padStart(2, '0');

/** Mix two '#rrggbb' colors (k = share of `b`). */
export function mixHex(a, b, k) {
  const ch = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => hex(ch(a, i) * (1 - k) + ch(b, i) * k)).join('')}`;
}

/** Natural plumage: the STARTING robe of the bird (same species), softened; never customised. */
export function partnerRamps(state) {
  const robe = ROBE_BY_ID.get(state.bird.robe) || ROBE_BY_ID.get(TUNING.start.robe);
  const { color, mix } = TUNING.partner.soften;
  const out = {};
  for (const zone of ZONES) out[zone] = COLOR_BY_ID.get(robe.palette[zone]).ramp.map((c) => mixHex(c, color, mix));
  return out;
}

/** Can a visit of the partner play now? (level 20, one per game day, until it settles) */
export function partnerVisitDue(state, now) {
  const p = state.partner;
  return state.phase === 'play' && p.stage < PARTNER_SETTLED && isUnlocked(state, 'partner') && p.lastDay !== dayKey(now);
}

/**
 * Selector for the scene and the UI.
 * @returns {{ stage: number, here: boolean, named: boolean, name: string, pronoun: 'il'|'elle',
 *   since: number|null, ramps: object, f0: number }}
 */
export function getPartner(state) {
  const p = state.partner;
  const A = TUNING.audio;
  const here = p.stage >= PARTNER_SETTLED;
  return {
    stage: p.stage,
    here,
    named: !!p.name,
    name: p.name,
    pronoun: partnerPronoun(state),
    since: p.since,
    ramps: partnerRamps(state),
    f0: Math.round((A.voiceBaseHz + (hashString(p.name || 'partner') % A.voiceRangeHz)) * TUNING.partner.voiceMult),
  };
}

/** Action partnerVisit: the visit of the day has started (stage + 1 ; 3 = it stays). */
export function partnerVisit(ctx) {
  const { state, now } = ctx;
  if (!partnerVisitDue(state, now)) {
    ctx.events.push({ type: 'refused', action: 'partnerVisit', reason: 'notReady' });
    return;
  }
  const p = state.partner;
  p.stage += 1;
  p.lastDay = dayKey(now);
  const settled = p.stage >= PARTNER_SETTLED;
  if (settled) p.since = now;
  ctx.events.push({ type: 'partnerVisit', stage: p.stage, settled, text: partnerText(`partner.visit${p.stage}`, state) });
}

/** Action namePartner {name}: same rules as the bird, and not the same name. */
export function namePartner(ctx, raw) {
  const { state } = ctx;
  const p = state.partner;
  const refuse = (reason, text) => ctx.events.push({ type: 'refused', action: 'namePartner', reason, text });
  if (p.stage < PARTNER_SETTLED) return refuse('notReady');
  const v = validateName(raw);
  if (!v.ok) return refuse('invalidName', t('names.invalid'));
  if (v.name.toLowerCase() === state.bird.name.toLowerCase()) return refuse('sameName', t('partner.sameName', {}, state));
  const prev = p.name;
  p.name = v.name;
  ctx.events.push({ type: 'partnerNamed', name: p.name, prev, first: !prev, text: partnerText('partner.named', state) });
}
