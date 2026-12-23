// Wazo — popups (one at a time, queued), toasts and the top banner.

import { h, fill, iconOf, button, spriteImg, frenchSpacing } from './dom.js';
import { tt } from './texts-ui.js';

const ICON_OF_KIND = {
  level: { sprite: 'ui.heart' },
  reunion: { sprite: 'ui.heart' },
  days: { sprite: 'ui.icons', frame: 'book' },
  nest: { sprite: 'prop.nest', frame: 'full' },
  letter: { sprite: 'fx.heart' },
  event: { sprite: 'fx.sparkle' },
  eventGift: { sprite: 'fx.sparkle' },
  certificate: { sprite: 'acc.neck.medal' },
  molt: { sprite: 'acc.head.fluff' },
  milestone: { sprite: 'ui.icons', frame: 'book' },
  collection: { sprite: 'treasure.key' },
  allQuests: { pixel: 'scroll' },
  questBonus: { pixel: 'scroll' },
  feeder: { sprite: 'prop.feeder', frame: 'full' },
  // v1.1
  intro: { sprite: 'fx.sparkle' },
  medal: { sprite: 'acc.neck.medal' },
  weekly: { pixel: 'scroll' },
  planter: { sprite: 'prop.planter', frame: 'empty' },
  bloom: { sprite: 'prop.planter', frame: 'sunflower' },
  birdhouse: { sprite: 'prop.birdhouse', frame: 'done' },
  photo: { pixel: 'camera' },
  partner: { sprite: 'fx.heart' },
};

/**
 * @param {{ modal: HTMLElement, toasts: HTMLElement, banner: HTMLElement }} layers
 */
export function createPopups(layers) {
  const queue = [];
  let current = null;
  const idle = [];

  let closeCurrent = () => {};

  function render(p) {
    const icon = p.species ? spriteImg(p.species, { frame: 'idle', size: 24, cls: 'big3' }) : iconOf(p.icon || ICON_OF_KIND[p.kind], 16);
    const close = () => {
      if (current !== p) return;
      current = null;
      layers.modal.hidden = true;
      fill(layers.modal);
      if (p.onClose) p.onClose();
      next();
    };
    closeCurrent = close;
    const buttons = (p.buttons || []).map((b) => button(b.label, () => {
      if (b.onClick) b.onClick();
      if (b.close !== false) close();
    }, { cls: b.primary ? 'primary' : '' }));
    if (!p.buttons || !p.buttons.some((b) => b.replacesOk)) buttons.push(button(p.okLabel || tt('ui.ok'), close, { cls: p.buttons && p.buttons.length ? '' : 'primary' }));
    const card = h('div', { class: `popup card kind-${p.kind || 'info'}`, role: 'dialog', 'aria-modal': 'true' },
      icon ? h('div', { class: 'popup-icon' }, icon) : null,
      p.title ? h('h2', { class: 'popup-title' }, p.title) : null,
      p.text ? h('p', { class: 'popup-text' }, p.text) : null,
      p.lines && p.lines.length ? h('ul', { class: 'popup-lines' }, p.lines.map((l) => h('li', {}, l))) : null,
      p.rewards && p.rewards.length
        ? h('div', { class: 'rewards' }, p.rewards.map((r) => h('div', { class: 'reward' }, iconOf(r.icon, 16), h('span', {}, r.label))))
        : null,
      p.signature ? h('p', { class: 'popup-signature' }, p.signature) : null,
      p.body || null,
      h('div', { class: 'popup-actions' }, buttons));
    fill(layers.modal, h('div', { class: 'modal-backdrop' }, card));
    layers.modal.hidden = false;
    const primary = card.querySelector('.btn.primary') || card.querySelector('.btn');
    if (primary) primary.focus({ preventScroll: true });
  }

  function next() {
    if (current) return;
    const p = queue.shift();
    if (!p) {
      while (idle.length) idle.shift()();
      return;
    }
    current = p;
    render(p);
  }

  let toastCount = 0;

  return {
    /** Queue a popup: { kind, title, text, lines, rewards, signature, buttons:[{label, onClick, primary, close}], onClose, species, icon } */
    show(p) {
      queue.push(p);
      next();
    },
    get open() {
      return !!current || queue.length > 0;
    },
    /** Close the popup on screen (buttons placed in its `body`). */
    closeCurrent() {
      closeCurrent();
    },
    /** Run fn once no popup is open or queued. */
    whenIdle(fn) {
      if (!current && !queue.length) fn();
      else idle.push(fn);
    },
    closeAll() {
      queue.length = 0;
      current = null;
      layers.modal.hidden = true;
      fill(layers.modal);
    },
    toast(text, { long = false } = {}) {
      if (!text) return;
      const el = h('div', { class: 'toast' }, text);
      layers.toasts.append(el);
      toastCount += 1;
      while (layers.toasts.children.length > 3) layers.toasts.firstChild.remove();
      setTimeout(() => el.classList.add('out'), long ? 4600 : 2600);
      setTimeout(() => el.remove(), long ? 5000 : 3000);
    },
    /** Banner text at the top (null hides it). */
    banner(text) {
      if (!text) {
        layers.banner.hidden = true;
        fill(layers.banner);
        return;
      }
      if (layers.banner.textContent === frenchSpacing(text) && !layers.banner.hidden) return;
      fill(layers.banner, h('div', { class: 'banner-text' }, text));
      layers.banner.hidden = false;
    },
  };
}
