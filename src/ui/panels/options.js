// Wazo — Options (GDD §5 E10): volumes, vibration, save export / import, rename,
// il / elle, "add to home screen" tip, credits, restart (double confirmation).

import { audio } from '../../core/audio.js';
import { TUNING } from '../../data/tuning.js';
import { serialize, getProps, isUnlocked, getPartner, partnerText } from '../../game/store.js';
import { h, button } from '../dom.js';
import { tt } from '../texts-ui.js';
import { detectPlatform, isStandalone, homeTipKey } from '../platform.js';

const SLIDER_LABEL = { sfx: 'options.sound', ambience: 'options.ambience', music: 'options.music' };

function slider(c, key) {
  const { state, app } = c;
  const label = tt(SLIDER_LABEL[key], {}, state);
  const input = h('input', {
    type: 'range',
    min: '0',
    max: '100',
    step: '5',
    value: String(Math.round((state.settings[key] ?? TUNING.settings[key] ?? 1) * 100)),
    'aria-label': label,
  });
  input.addEventListener('change', () => {
    app.act({ type: 'setSetting', key, value: Number(input.value) / 100 }, { silent: true });
    if (key === 'sfx') audio.sfx('click');
    // music box: starts / stops with its slider (0 = off)
    if (key === 'music' && app.scene && app.scene.refreshAmbience) app.scene.refreshAmbience();
  });
  input.addEventListener('input', () => {
    app.previewVolume(key, Number(input.value) / 100);
  });
  return h('label', { class: 'opt-row' }, h('span', {}, label), input);
}

/** Music slider once the music box is owned; before, a hint once it is in the shop. */
function musicRow(c) {
  const { state } = c;
  if (getProps(state).musicbox) return slider(c, 'music');
  if (isUnlocked(state, 'musicbox')) return h('p', { class: 'help' }, tt('options.musicHint', {}, state));
  return null;
}

async function copyText(text, area) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (area) {
      area.focus();
      area.select();
      try {
        return document.execCommand('copy');
      } catch {
        return false;
      }
    }
    return false;
  }
}

function saveBlock(c) {
  const { state, app } = c;
  const mode = c.local.save || null;
  const row = h('div', { class: 'opt-buttons' },
    button(tt('options.export', {}, state), () => {
      c.local.save = mode === 'export' ? null : 'export';
      c.rerender();
    }, { cls: `small ${mode === 'export' ? 'on' : ''}` }),
    button(tt('options.import', {}, state), () => {
      c.local.save = mode === 'import' ? null : 'import';
      c.local.importMsg = null;
      c.rerender();
    }, { cls: `small ${mode === 'import' ? 'on' : ''}` }));
  let body = null;
  if (mode === 'export') {
    app.session.save();
    const text = serialize(state);
    const area = h('textarea', { class: 'save-text', readonly: true, rows: '4', spellcheck: 'false' });
    area.value = text;
    const copyBtn = button(tt('options.copy', {}, state), async () => {
      const ok = await copyText(text, area);
      copyBtn.querySelector('.btn-label').textContent = ok ? tt('options.copied', {}, state) : tt('options.copy', {}, state);
    }, { cls: 'small primary' });
    body = h('div', { class: 'save-box' }, h('p', { class: 'help' }, tt('options.exportHelp', {}, state)), area, copyBtn);
  } else if (mode === 'import') {
    const area = h('textarea', { class: 'save-text', rows: '4', spellcheck: 'false', placeholder: tt('options.importHelp', {}, state) });
    if (c.local.importText) area.value = c.local.importText;
    area.addEventListener('input', () => {
      c.local.importText = area.value;
    });
    area.addEventListener('focus', () => app.ui.setTyping(true));
    area.addEventListener('blur', () => app.ui.setTyping(false));
    const msg = c.local.importMsg ? h('p', { class: `msg ${c.local.importMsg.ok ? 'ok' : 'warn'}` }, c.local.importMsg.text) : null;
    body = h('div', { class: 'save-box' },
      h('p', { class: 'help' }, tt('options.importHelp', {}, state)),
      area,
      msg,
      button(tt('options.importButton'), () => {
        const text = area.value.trim();
        app.ui.confirm(tt('options.importConfirm', {}, state), () => {
          const res = app.importSave(text);
          c.local.importMsg = res.ok ? { ok: true, text: tt('options.importDone', {}, app.session.state) } : { ok: false, text: `${res.message} ${tt('save.untouched', {}, state)}` };
          if (res.ok) c.local.importText = '';
          c.rerender();
        });
      }, { cls: 'small primary', disabled: false }));
  }
  return h('section', { class: 'opt-section' }, h('h3', {}, tt('options.save', {}, state)), row, body);
}

function renameBlock(c) {
  const { state, app } = c;
  const input = h('input', { type: 'text', class: 'name-input small', maxlength: String(TUNING.name.maxLen), value: state.bird.name, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' });
  input.addEventListener('focus', () => app.ui.setTyping(true));
  input.addEventListener('blur', () => app.ui.setTyping(false));
  const msg = c.local.renameMsg ? h('p', { class: 'msg warn' }, c.local.renameMsg) : null;
  const submit = () => {
    if (input.value.trim() === state.bird.name) return;
    const events = app.act({ type: 'rename', name: input.value });
    const refused = events.find((e) => e.type === 'refused');
    c.local.renameMsg = refused ? refused.text || tt('names.invalid', {}, state) : null;
    input.blur();
    c.rerender();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
  const pronoun = state.bird.pronoun;
  return h('section', { class: 'opt-section' },
    h('h3', {}, tt('options.rename', {}, state)),
    h('div', { class: 'opt-inline' }, input, button(tt('options.renameValidate'), submit, { cls: 'small' })),
    msg,
    h('h3', {}, tt('options.pronoun', {}, state)),
    h('div', { class: 'opt-buttons' },
      ['il', 'elle'].map((p) => button(tt(p === 'il' ? 'onboarding.pronounIl' : 'onboarding.pronounElle', {}, state), () => {
        if (pronoun !== p) app.act({ type: 'setPronoun', pronoun: p });
      }, { cls: `small ${pronoun === p ? 'on' : ''}` }))));
}

/** v1.3: rename the partner once it has settled. */
function partnerBlock(c) {
  const { state, app } = c;
  const p = getPartner(state);
  if (!p.here || !p.named) return null;
  const input = h('input', { type: 'text', class: 'name-input small', maxlength: String(TUNING.name.maxLen), value: p.name, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' });
  input.addEventListener('focus', () => app.ui.setTyping(true));
  input.addEventListener('blur', () => app.ui.setTyping(false));
  const submit = () => {
    if (input.value.trim() === p.name) return;
    const refused = app.act({ type: 'namePartner', name: input.value }).find((e) => e.type === 'refused');
    c.local.partnerMsg = refused ? refused.text || tt('names.invalid', {}, state) : null;
    input.blur();
    c.rerender();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
  return h('section', { class: 'opt-section' },
    h('h3', {}, partnerText('partner.rename', state)),
    h('div', { class: 'opt-inline' }, input, button(tt('options.renameValidate'), submit, { cls: 'small' })),
    c.local.partnerMsg ? h('p', { class: 'msg warn' }, c.local.partnerMsg) : null);
}

export const optionsPanel = {
  id: 'options',
  cls: 'tall',
  title: (c) => tt('options.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const platform = detectPlatform(navigator.userAgent, { maxTouchPoints: navigator.maxTouchPoints, platform: navigator.platform });
    const tip = tt(homeTipKey(platform, isStandalone(window)), {}, state);
    const playing = state && state.phase !== 'egg';
    const parts = [];
    if (state) {
      parts.push(h('section', { class: 'opt-section' },
        slider(c, 'sfx'),
        slider(c, 'ambience'),
        state.phase === 'play' ? musicRow(c) : null,
        h('label', { class: 'opt-row' },
          h('span', {}, tt('options.vibrate', {}, state)),
          h('input', {
            type: 'checkbox',
            checked: state.settings.vibrate ? true : null,
            onchange: (e) => {
              app.act({ type: 'setSetting', key: 'vibrate', value: e.target.checked }, { silent: true });
              if (e.target.checked) audio.vibrate(20);
            },
          }))));
    }
    if (playing) {
      parts.push(saveBlock(c));
      if (state.bird.name) parts.push(renameBlock(c));
      if (state.phase === 'play') parts.push(partnerBlock(c));
    } else {
      parts.push(h('p', { class: 'help' }, tt('options.noGame')));
    }
    parts.push(h('section', { class: 'opt-section' }, h('p', { class: 'tip' }, tip)));
    parts.push(h('section', { class: 'opt-section' }, h('h3', {}, tt('options.credits', {}, state)), h('p', { class: 'help' }, tt('options.creditsText', {}, state))));
    if (playing) {
      parts.push(h('section', { class: 'opt-section danger' },
        button(tt('options.reset', {}, state), () => {
          app.ui.confirm(tt('options.resetConfirm1', {}, state), () => {
            app.ui.confirm(tt('options.resetConfirm2', {}, state), () => app.resetGame(), { yes: tt('options.resetYes', {}, state), danger: true });
          }, { yes: tt('ui.next', {}, state) });
        }, { cls: 'small danger' }),
        h('p', { class: 'help' }, tt('options.resetBackup'))));
    }
    return h('div', { class: 'options vscroll' }, parts);
  },
};
