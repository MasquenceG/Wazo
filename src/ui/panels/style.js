// Wazo — Style drawer (GDD §4.6, §5 E6): zone then swatch (live on the canvas
// bird), head / neck accessories, perch.

import { audio } from '../../core/audio.js';
import { getStyle, isUnlocked, unlockLevel } from '../../game/store.js';
import { h, spriteImg, pixelImg, swatch, button } from '../dom.js';
import { tt } from '../texts-ui.js';
import { takePhoto } from '../photo.js';
import { tabs } from './shared.js';

function colorsTab(c, st) {
  const { state, app } = c;
  const zone = c.local.zone || 'body';
  const zones = h('div', { class: 'zones' },
    st.zones.map((z) => {
      const col = st.colors.find((x) => x.id === st.palette[z]);
      return h('button', {
        type: 'button',
        class: `zone ${z === zone ? 'on' : ''}`,
        onclick: () => {
          audio.sfx('click');
          c.local.zone = z;
          c.rerender();
        },
      }, swatch(col ? col.ramp : []), h('span', {}, tt(`style.zones.${z}`, {}, state)));
    }));
  const owned = st.colors.filter((x) => x.owned);
  const swatches = h('div', { class: 'swatches' },
    owned.map((col) => h('button', {
      type: 'button',
      class: `swatch-btn ${st.palette[zone] === col.id ? 'on' : ''}`,
      title: col.name,
      'aria-label': col.name,
      onclick: () => {
        if (st.palette[zone] === col.id) return;
        audio.sfx('click');
        app.act({ type: 'setColor', zone, color: col.id });
      },
    }, swatch(col.ramp, 'big'))));
  return h('div', { class: 'style-colors' },
    zones,
    h('p', { class: 'help' }, tt('style.pickColor', { zone: tt(`style.zones.${zone}`, {}, state) })),
    swatches);
}

function accessoriesTab(c, st) {
  const { state, app } = c;
  if (!isUnlocked(state, 'accessories')) {
    return h('div', { class: 'empty-state' }, pixelImg('lock', { size: 12 }), h('p', {}, tt('play.locked', { level: unlockLevel('accessories') }, state)));
  }
  const rows = ['head', 'neck'].map((slot) => {
    const list = st.accessories.filter((a) => a.slot === slot && a.owned);
    const worn = list.find((a) => a.worn);
    return h('div', { class: 'acc-row' },
      h('h3', {}, tt(`style.slots.${slot}`, {}, state)),
      h('div', { class: 'acc-list' },
        h('button', {
          type: 'button',
          class: `acc-btn ${worn ? '' : 'on'}`,
          title: tt('style.none', {}, state),
          onclick: () => {
            if (!worn) return;
            audio.sfx('click');
            app.act({ type: 'equip', slot, id: null });
          },
        }, pixelImg('close', { size: 12 }), h('small', {}, tt('style.none', {}, state))),
        list.map((a) => h('button', {
          type: 'button',
          class: `acc-btn ${a.worn ? 'on' : ''}`,
          title: a.name,
          onclick: () => {
            audio.sfx('click');
            app.act({ type: 'equip', slot, id: a.worn ? null : a.id });
          },
        }, spriteImg(a.id, { size: 16 }), h('small', {}, a.worn ? tt('style.worn') : a.name)))));
  });
  return h('div', { class: 'style-acc' }, rows);
}

function perchTab(c, st) {
  const { state, app } = c;
  return h('div', { class: 'acc-list perches' },
    st.perches.filter((p) => p.owned).map((p) => h('button', {
      type: 'button',
      class: `acc-btn perch ${p.current ? 'on' : ''}`,
      onclick: () => {
        if (p.current) return;
        audio.sfx('click');
        app.act({ type: 'setPerch', perch: p.id });
      },
    }, spriteImg(p.id, { size: 32, cls: 'perch-icon' }), h('small', {}, p.current ? tt('style.installed') : p.name))),
    h('p', { class: 'help' }, tt('shop.title', {}, state) + ' → ' + tt('shop.tabs.decors', {}, state)));
}

export const stylePanel = {
  id: 'style',
  title: (c) => tt('style.title', {}, c.state),
  render(c) {
    const { state } = c;
    const st = getStyle(state);
    if (!st.open) return h('div', { class: 'empty-state' }, pixelImg('lock', { size: 12 }), h('p', {}, tt('style.locked', {}, state)));
    const list = ['colors', 'accessories', 'perch'].map((id) => ({ id, label: tt(`style.tabs.${id}`, {}, state) }));
    const { el, current } = tabs(c, 'tab', list, 'colors');
    let body;
    if (current === 'accessories') body = accessoriesTab(c, st);
    else if (current === 'perch') body = perchTab(c, st);
    else body = colorsTab(c, st);
    // v1.1 (level 14): photo mode, next to the tabs
    if (st.photo) {
      el.append(button(null, () => takePhoto(c.app), { icon: pixelImg('camera', { size: 12 }), cls: 'icon-btn tab-photo', title: tt('photo.button', {}, state) }));
    }
    return h('div', { class: 'style' }, el, h('div', { class: 'vscroll' }, body));
  },
};
