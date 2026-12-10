// Wazo — text resolver t(key, vars, state). Pure; templates in src/data/texts.js.

import { TEXTS } from '../data/texts.js';

const VOWEL_START = /^[aeiouyàâäéèêëîïôöùûüœæ]/i;

function lookup(key) {
  let node = TEXTS;
  // Keys may contain dots inside a leaf (ex. 'unlocks.minigame.echo'): try the
  // longest existing prefix at each level.
  const parts = String(key).split('.');
  let i = 0;
  while (i < parts.length) {
    if (node == null || typeof node !== 'object') return undefined;
    let found = false;
    for (let j = parts.length; j > i; j--) {
      const k = parts.slice(i, j).join('.');
      if (Object.prototype.hasOwnProperty.call(node, k)) {
        node = node[k];
        i = j;
        found = true;
        break;
      }
    }
    if (!found) return undefined;
  }
  return node;
}

/** Does this text key exist? */
export function hasText(key) {
  return lookup(key) !== undefined;
}

/** Raw value of a key (string, array or object), undefined if missing. */
export function rawText(key) {
  return lookup(key);
}

/**
 * Fill a template (see the token list at the top of src/data/texts.js).
 * @param {string} template
 * @param {object} [vars]
 * @param {object} [state] game state (bird name and pronoun)
 */
export function format(template, vars = {}, state = null) {
  const pronoun = vars.pronoun ?? state?.bird?.pronoun ?? 'il';
  const fem = pronoun === 'elle';
  const name = vars.name ?? state?.bird?.name ?? '';
  return String(template).replace(/\{([^{}]+)\}/g, (match, inner) => {
    const colon = inner.indexOf(':');
    if (colon > 0 && inner.includes('|') && /^\w+$/.test(inner.slice(0, colon))) {
      const n = Math.abs(Number(vars[inner.slice(0, colon)]));
      const [sing, plur] = inner.slice(colon + 1).split('|');
      return n >= 2 ? plur : sing;
    }
    if (inner.includes('|')) {
      const [masc, femText] = inner.split('|');
      return fem ? femText : masc;
    }
    switch (inner) {
      case 'name':
      case 'Nom':
      case 'nom':
        return name;
      case 'il':
        return fem ? 'elle' : 'il';
      case 'Il':
        return fem ? 'Elle' : 'Il';
      case 'e':
        return fem ? 'e' : '';
      case 'le':
        return fem ? 'la' : 'le';
      case 'Le':
        return fem ? 'La' : 'Le';
      case 'de':
        return VOWEL_START.test(name) ? "d'" : 'de ';
      default:
        if (Object.prototype.hasOwnProperty.call(vars, inner) && vars[inner] != null) return String(vars[inner]);
        return match;
    }
  });
}

/**
 * Resolve a text key. Missing key -> the key itself (visible, never a crash).
 * Arrays: vars.variant picks the variant (default 0).
 * @param {string} key ex. 'onboarding.trust'
 * @param {object} [vars]
 * @param {object} [state]
 * @returns {string}
 */
export function t(key, vars = {}, state = null) {
  let raw = lookup(key);
  if (Array.isArray(raw)) {
    const n = raw.length;
    const v = Math.floor(Number(vars.variant) || 0);
    raw = raw[((v % n) + n) % n];
  }
  if (typeof raw !== 'string') return String(key);
  return format(raw, vars, state);
}
