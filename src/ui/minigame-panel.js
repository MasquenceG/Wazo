// Wazo — HTML panel of the mini-games that need readable text or buttons (v1.3, Contract 3
// host.setPanel): names to choose from, a clue card, a button. Used by the real scene
// (minigame-ui.js) and by the test bench. The games never touch the DOM themselves.

import { h, fill, button } from './dom.js';

/** CSS length from the top of the 180x320 world. */
const worldY = (y) => `calc(var(--wy) + var(--px) * ${y})`;
const px = (n) => `calc(var(--px) * ${n})`;

/**
 * @param {HTMLElement} layer full-size layer (position: absolute or fixed, pointer-events: none)
 * @returns {{ set(spec|null): void, el: HTMLElement }}
 *
 * spec = {
 *   card:  { x, y, w, h, lines: [{ label, text, italic? }] } | null   text over a card drawn in the canvas (logical px)
 *   panel: { top, left = 6, right = 6,                                logical px ; goes down to the bottom of the screen
 *            title, tone: 'good' | 'soft' | null,                     short line above the choices
 *            choices: [{ id, label, state: 'good' | 'bad' | null }],  state set: no longer a button
 *            note, button: { id, label, primary = true, disabled = false } } | null
 *   onPick(id)                                                        a choice or the button was pressed
 * }
 */
export function createMinigamePanel(layer) {
  const el = h('div', { class: 'mg-panels' });
  layer.append(el);
  return {
    el,
    set(spec) {
      if (!spec) {
        fill(el);
        return;
      }
      const pick = (id) => () => spec.onPick && spec.onPick(id);
      const { card, panel } = spec;
      fill(
        el,
        card
          ? h('div', { class: 'mg-clues', style: { left: px(card.x), top: worldY(card.y), width: px(card.w), height: px(card.h) } },
            card.lines.map((l) => h('p', {}, h('small', {}, l.label), l.italic ? h('i', {}, l.text) : h('span', {}, l.text))))
          : null,
        panel
          ? h('div', { class: 'mg-panel', style: { left: px(panel.left ?? 6), right: px(panel.right ?? 6), top: worldY(panel.top) } },
            panel.title ? h('p', { class: `mg-panel-title ${panel.tone || ''}`, 'aria-live': 'polite' }, panel.title) : null,
            (panel.choices || []).map((c) => (c.state
              ? h('div', { class: `mg-choice ${c.state}` }, c.label)
              : button(c.label, pick(c.id), { cls: 'mg-choice' }))),
            panel.note ? h('p', { class: 'mg-panel-note' }, panel.note) : null,
            panel.button ? button(panel.button.label, pick(panel.button.id), { cls: panel.button.primary === false ? '' : 'confirm', disabled: !!panel.button.disabled }) : null)
          : null,
      );
    },
  };
}
