// Wazo — Shop drawer (GDD §4.5, §5 E6): tabs, "Niveau N" locks, two-tap purchase.
// v1.1: supplies (bubble bath, feast, seed packets) bought 1-99 at a time like foods,
// specials (music box, birdhouse steps: icon 'sprite:tag', previous step required),
// weekly discount (−50 %), event-only line with the event name.

import { spriteDataURL } from '../../core/assets.js';
import { audio } from '../../core/audio.js';
import { getShop } from '../../game/store.js';
import { DECOR_BY_ID } from '../../game/catalog.js';
import { h, spriteImg, pixelImg, swatch, button } from '../dom.js';
import { tt } from '../texts-ui.js';
import { parseIcon } from '../feedback.js';
import { confirmButton, tabs } from './shared.js';

const QTY_KINDS = new Set(['food', 'supply']);
const QTY_MAX = 99;

function itemIcon(it, nature = null) {
  if (it.kind === 'color') return swatch(it.ramp, 'big');
  if (it.kind === 'decor') {
    const d = DECOR_BY_ID.get(it.id);
    // v1.2: crop of the decor of the day
    const el = h('span', { class: 'decor-thumb mini', style: { backgroundImage: `url(${spriteDataURL(it.id, 0, null, nature)})` } });
    el.style.setProperty('--tx', d ? d.thumb.x + 14 : 0);
    el.style.setProperty('--ty', d ? d.thumb.y + 14 : 0);
    return el;
  }
  if (it.kind === 'perch') return spriteImg(it.id, { size: 32, cls: 'perch-icon' });
  const icon = parseIcon(it.icon);
  if (icon) return spriteImg(icon.sprite, { frame: icon.frame ?? 0, size: 16 });
  return spriteImg(it.id, { size: 16 });
}

/** − n + (1..99), kept in c.local.qty[id]. */
function qtyStepper(c, it) {
  const qty = (c.local.qty && c.local.qty[it.id]) || 1;
  const set = (n) => () => {
    audio.sfx('click');
    c.local.qty = { ...(c.local.qty || {}), [it.id]: Math.max(1, Math.min(QTY_MAX, n)) };
    c.local.confirm = null;
    c.rerender();
  };
  return h('span', { class: 'qty-stepper' },
    button('−', set(qty - 1), { cls: 'small icon-btn tiny', disabled: qty <= 1 }),
    h('b', { class: 'qty-value' }, `×${qty}`),
    button('+', set(qty + 1), { cls: 'small icon-btn tiny', disabled: qty >= QTY_MAX }));
}

export const shopPanel = {
  id: 'shop',
  cls: 'tall',
  title: (c) => tt('shop.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const shop = getShop(state, app.session.now());
    if (!shop.open) return h('div', { class: 'empty-state' }, pixelImg('lock', { size: 12 }), h('p', {}, tt('shop.closed', {}, state)));
    const tabList = shop.tabs.map((tab) => ({ id: tab.id, label: tt(`shop.tabs.${tab.id}`, {}, state) }));
    const { el: tabEl, current } = tabs(c, 'tab', tabList, 'treats');
    const tab = shop.tabs.find((x) => x.id === current) || shop.tabs[0];
    const items = tab.items.map((it) => {
      const byQty = QTY_KINDS.has(it.kind);
      const qty = byQty ? (c.local.qty && c.local.qty[it.id]) || 1 : 1;
      const total = it.price * qty;
      const open = !it.locked && !it.owned && it.available && it.requiresOk !== false;
      let status;
      if (it.locked) status = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('shop.locked', { level: it.level }, state));
      else if (it.owned) status = h('span', { class: 'owned' }, pixelImg('check', { size: 8 }), tt('shop.owned', {}, state));
      else if (!it.available) status = h('span', { class: 'lock-label' }, tt('shop.unavailable', {}, state));
      else if (it.requiresOk === false) status = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('shop.requiresPrevious', {}, state));
      else status = confirmButton(c, `buy:${it.id}`, tt('shop.buy', { price: total }, state), () => app.act(byQty ? { type: 'buy', id: it.id, qty } : { type: 'buy', id: it.id }), { disabled: state.seeds < total, seeds: true });
      return h('div', { class: `shop-item ${it.locked ? 'locked' : ''} ${it.owned ? 'is-owned' : ''}` },
        h('div', { class: 'shop-icon' }, itemIcon(it, app.natureNow ? app.natureNow() : null)),
        h('div', { class: 'shop-info' },
          h('b', {}, it.name),
          byQty && it.qty ? h('small', {}, tt('shop.inStock', { n: it.qty }, state)) : null,
          it.discount ? h('small', { class: 'discount' }, h('span', { class: 'badge-discount' }, tt('shop.discount', {}, state)), ' ', h('s', {}, String(it.basePrice))) : null,
          it.event ? h('small', { class: 'event' }, it.eventOnlyText || tt('shop.eventOnly', { event: it.eventName || it.event }, state)) : null,
          open && byQty ? qtyStepper(c, it) : null,
          open && state.seeds < total ? h('small', { class: 'warn' }, tt('shop.notEnough', {}, state)) : null),
        status);
    });
    return h('div', { class: 'shop' },
      h('p', { class: 'shop-balance' }, spriteImg('ui.seed', { size: 12 }), tt('shop.balance', { n: state.seeds }, state)),
      tabEl,
      h('div', { class: 'shop-list vscroll' }, items));
  },
};
