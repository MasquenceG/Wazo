// Wazo — small building blocks shared by the drawers.

import { audio } from '../../core/audio.js';
import { h, button, spriteImg } from '../dom.js';
import { tt } from '../texts-ui.js';

/**
 * Two-tap purchase button: "Acheter — 120" then "Confirmer" (GDD §4.5).
 * The pending confirmation lives in c.local.confirm and expires after 4 s.
 */
export function confirmButton(c, key, label, onConfirm, { disabled = false, seeds = false } = {}) {
  const pending = c.local.confirm === key;
  const icon = seeds && !pending ? spriteImg('ui.seed', { size: 8 }) : null;
  return button(pending ? tt('shop.confirm', {}, c.state) : label, () => {
    if (c.local.confirm === key) {
      c.local.confirm = null;
      clearTimeout(c.local.confirmTimer);
      onConfirm();
      c.rerender();
      return;
    }
    audio.sfx('click');
    c.local.confirm = key;
    clearTimeout(c.local.confirmTimer);
    c.local.confirmTimer = setTimeout(() => {
      if (c.local.confirm === key) {
        c.local.confirm = null;
        c.rerender();
      }
    }, 4000);
    c.rerender();
  }, { cls: `small ${pending ? 'primary confirm' : ''}`, disabled, icon });
}

/** Tab strip; the current tab is kept in c.local[key]. */
export function tabs(c, key, list, fallback) {
  const current = c.local[key] || fallback;
  const el = h('div', { class: 'tabs', role: 'tablist' },
    list.map((tab) => h('button', {
      type: 'button',
      role: 'tab',
      class: `tab ${tab.id === current ? 'on' : ''}`,
      'aria-selected': tab.id === current ? 'true' : 'false',
      onclick: () => {
        if (c.local[key] === tab.id) return;
        audio.sfx('click');
        c.local[key] = tab.id;
        c.local.confirm = null;
        c.local.scroll = 0;
        c.rerender();
      },
    }, tab.label)));
  return { el, current };
}
