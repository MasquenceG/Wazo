// Wazo — Shop drawer (GDD §4.5, §5 E6): tabs, "Niveau N" locks, two-tap purchase.

import { spriteDataURL } from '../../core/assets.js';
import { getShop } from '../../game/store.js';
import { DECOR_BY_ID } from '../../game/catalog.js';
import { h, spriteImg, pixelImg, swatch } from '../dom.js';
import { tt } from '../texts-ui.js';
import { confirmButton, tabs } from './shared.js';

function itemIcon(it) {
  if (it.kind === 'color') return swatch(it.ramp, 'big');
  if (it.kind === 'decor') {
    const d = DECOR_BY_ID.get(it.id);
    const el = h('span', { class: 'decor-thumb mini', style: { backgroundImage: `url(${spriteDataURL(it.id)})` } });
    el.style.setProperty('--tx', d ? d.thumb.x + 14 : 0);
    el.style.setProperty('--ty', d ? d.thumb.y + 14 : 0);
    return el;
  }
  if (it.kind === 'perch') return spriteImg(it.id, { size: 32, cls: 'perch-icon' });
  return spriteImg(it.id, { size: 16 });
}

export const shopPanel = {
  id: 'shop',
  title: (c) => tt('shop.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const shop = getShop(state, app.session.now());
    if (!shop.open) return h('div', { class: 'empty-state' }, pixelImg('lock', { size: 12 }), h('p', {}, tt('shop.closed', {}, state)));
    const tabList = shop.tabs.map((tab) => ({ id: tab.id, label: tt(`shop.tabs.${tab.id}`, {}, state) }));
    const { el: tabEl, current } = tabs(c, 'tab', tabList, 'treats');
    const tab = shop.tabs.find((x) => x.id === current) || shop.tabs[0];
    const items = tab.items.map((it) => {
      let status;
      if (it.locked) status = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('shop.locked', { level: it.level }, state));
      else if (it.owned) status = h('span', { class: 'owned' }, pixelImg('check', { size: 8 }), tt('shop.owned', {}, state));
      else if (!it.available) status = h('span', { class: 'lock-label' }, tt('shop.unavailable', {}, state));
      else status = confirmButton(c, `buy:${it.id}`, tt('shop.buy', { price: it.price }, state), () => app.act({ type: 'buy', id: it.id }), { disabled: !it.affordable, seeds: true });
      return h('div', { class: `shop-item ${it.locked ? 'locked' : ''} ${it.owned ? 'is-owned' : ''}` },
        h('div', { class: 'shop-icon' }, itemIcon(it)),
        h('div', { class: 'shop-info' },
          h('b', {}, it.name),
          it.kind === 'food' && it.qty ? h('small', {}, tt('shop.inStock', { n: it.qty }, state)) : null,
          it.event ? h('small', { class: 'event' }, tt('shop.eventOnly', {}, state)) : null,
          !it.locked && !it.owned && it.available && !it.affordable ? h('small', { class: 'warn' }, tt('shop.notEnough', {}, state)) : null),
        status);
    });
    return h('div', { class: 'shop' },
      h('p', { class: 'shop-balance' }, spriteImg('ui.seed', { size: 12 }), tt('shop.balance', { n: state.seeds }, state)),
      tabEl,
      h('div', { class: 'shop-list vscroll' }, items));
  },
};
