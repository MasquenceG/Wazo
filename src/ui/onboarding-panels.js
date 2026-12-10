// Wazo — HTML cards of the onboarding (GDD §2 steps 4-5): robe choice and name.
// Placed in the upper part of the screen: the hatchling stays visible on the grass.

import { ROBES } from '../data/colors.js';
import { TUNING } from '../data/tuning.js';
import { audio } from '../core/audio.js';
import { getNameIdea, validateName } from '../game/store.js';
import { COLOR_BY_ID } from '../game/catalog.js';
import { h, button, pixelImg, swatch } from './dom.js';
import { tt } from './texts-ui.js';

/**
 * @param {HTMLElement} host
 * @param {{ state: object, index: number, onPreview(robe): void, onConfirm(robe): void }} opts
 */
export function robePanel(host, { state, index, onPreview, onConfirm }) {
  let i = index;
  const nameEl = h('b', { class: 'robe-name' });
  const sw = h('div', { class: 'robe-swatches' });
  const update = () => {
    const robe = ROBES[i];
    nameEl.textContent = robe.name;
    sw.replaceChildren(...['body', 'wing', 'belly', 'accent'].map((z) => swatch((COLOR_BY_ID.get(robe.palette[z]) || {}).ramp || [])));
    onPreview(robe);
  };
  const step = (d) => {
    audio.sfx('click');
    i = (i + d + ROBES.length) % ROBES.length;
    update();
  };
  const card = h('div', { class: 'ob-card card' },
    h('h2', {}, tt('onboarding.robeTitle', {}, state)),
    h('div', { class: 'robe-picker' },
      button(null, () => step(-1), { icon: pixelImg('left', { size: 10 }), cls: 'icon-btn', title: tt('ui.previous', {}, state) }),
      h('div', { class: 'robe-center' }, nameEl, sw),
      button(null, () => step(1), { icon: pixelImg('right', { size: 10 }), cls: 'icon-btn', title: tt('ui.next', {}, state) })),
    button(tt('onboarding.robeConfirm', {}, state), () => onConfirm(ROBES[i]), { cls: 'primary wide' }));
  host.replaceChildren(card);
  update();
  return card;
}

/**
 * @param {HTMLElement} host
 * @param {{ state: object, onSubmit(name: string, pronoun: string): string|null, setTyping(on: boolean): void }} opts
 *   onSubmit returns an error text, or null when accepted.
 */
export function namePanel(host, { state, onSubmit, setTyping }) {
  let pronoun = state.bird.pronoun === 'elle' ? 'elle' : 'il';
  const input = h('input', {
    type: 'text',
    class: 'name-input',
    maxlength: String(TUNING.name.maxLen),
    placeholder: tt('onboarding.namePlaceholder', {}, state),
    autocomplete: 'off',
    autocapitalize: 'words',
    spellcheck: 'false',
    enterkeyhint: 'done',
    'aria-label': tt('onboarding.nameTitle', {}, state),
  });
  const msg = h('p', { class: 'msg help' }, tt('onboarding.nameRules', {}, state));
  const validate = button(tt('onboarding.nameValidate', {}, state), () => submit(), { cls: 'primary wide' });
  const refreshValid = () => {
    const ok = validateName(input.value).ok;
    validate.disabled = !ok;
  };
  const pronounBtns = ['il', 'elle'].map((p) => {
    const b = button(tt(p === 'il' ? 'onboarding.pronounIl' : 'onboarding.pronounElle', {}, state), () => {
      audio.sfx('click');
      pronoun = p;
      pronounBtns.forEach((x, k) => x.classList.toggle('on', ['il', 'elle'][k] === pronoun));
    }, { cls: `small ${pronoun === p ? 'on' : ''}` });
    return b;
  });
  function submit() {
    const v = validateName(input.value);
    if (!v.ok) {
      msg.textContent = tt('names.invalid', {}, state);
      msg.classList.add('warn');
      audio.sfx('error');
      return;
    }
    input.blur();
    const err = onSubmit(v.name, pronoun);
    if (err) {
      msg.textContent = err;
      msg.classList.add('warn');
    }
  }
  input.addEventListener('input', () => {
    msg.classList.remove('warn');
    msg.textContent = tt('onboarding.nameRules', {}, state);
    refreshValid();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
  input.addEventListener('focus', () => setTyping(true));
  input.addEventListener('blur', () => setTyping(false));
  const idea = button(tt('onboarding.nameIdea', {}, state), () => {
    audio.sfx('click');
    input.value = getNameIdea(Math.random, input.value);
    refreshValid();
    msg.classList.remove('warn');
  }, { cls: 'small' });
  const card = h('div', { class: 'ob-card card' },
    h('h2', {}, tt('onboarding.nameTitle', {}, state)),
    h('div', { class: 'name-row' }, input, idea),
    h('div', { class: 'pronoun-row' }, h('span', {}, tt('onboarding.pronounQuestion', {}, state)), pronounBtns),
    msg,
    validate);
  host.replaceChildren(card);
  refreshValid();
  return card;
}
