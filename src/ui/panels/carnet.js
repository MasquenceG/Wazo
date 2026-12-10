// Wazo — bird book (GDD §4.7, §5 E9): species grid (silhouettes), species page
// (enlarged pixel sprite, anecdote, "Écouter"), treasures, souvenirs (days,
// calendar with feathers, favorite food, records, certificate, letters).

import { audio } from '../../core/audio.js';
import { getCarnet, getTreasures, getSouvenirs, getCalendar } from '../../game/store.js';
import { h, spriteImg, pixelImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';
import { formatDate } from '../format.js';
import { tabs } from './shared.js';

function speciesPage(c, sp, list) {
  const { state } = c;
  const known = sp.seen;
  // ◀ ▶ (GDD §5 E11): previous / next species of the grid, wrapping around
  const go = (d) => () => {
    audio.sfx('click');
    const i = list.findIndex((s) => s.id === sp.id);
    c.local.species = list[(i + d + list.length) % list.length].id;
    c.rerender();
  };
  return h('div', { class: 'species-page' },
    h('div', { class: 'species-head' },
      button(null, () => {
        audio.sfx('click');
        c.local.species = null;
        c.rerender();
      }, { icon: pixelImg('left', { size: 10 }), cls: 'icon-btn', title: tt('carnet.back') }),
      h('div', { class: 'species-titles' },
        h('b', {}, known ? sp.name : tt('carnet.unknown', {}, state)),
        known ? h('i', {}, sp.latin) : null)),
    h('div', { class: 'species-body' },
      h('div', { class: `species-art ${known ? '' : 'silhouette'}` }, spriteImg(sp.id, { frame: 'idle', size: 24, cls: 'big3' })),
      h('ul', { class: 'species-facts' },
        h('li', {}, tt('carnet.rarityLabel', { rarity: tt(`carnet.rarity.${sp.rarity}`) })),
        h('li', {}, tt('carnet.where', { decors: sp.decorNames.join(', ') }, state)),
        h('li', {}, tt('carnet.when', { season: sp.season }, state)),
        known ? h('li', {}, tt('carnet.observations', { n: sp.count }, state)) : null,
        known && sp.firstSeen ? h('li', {}, tt('carnet.firstSeen', { date: formatDate(sp.firstSeen) }, state)) : null,
        sp.stamp ? h('li', { class: 'stamp' }, pixelImg('feather', { size: 8 }), tt('carnet.stamped')) : null)),
    known ? h('p', { class: 'anecdote' }, sp.anecdote) : h('p', { class: 'anecdote muted' }, sp.hidden ? tt('carnet.secretHint', {}, state) : '…'),
    h('div', { class: 'species-nav' },
      button(null, go(-1), { icon: pixelImg('left', { size: 10 }), cls: 'icon-btn', title: tt('ui.previous') }),
      known ? button(tt('carnet.listen', {}, state), () => audio.visitorCall(sp.signature), { icon: pixelImg('note', { size: 10 }), cls: 'small' }) : h('span'),
      button(null, go(1), { icon: pixelImg('right', { size: 10 }), cls: 'icon-btn', title: tt('ui.next') })));
}

function birdsTab(c) {
  const { state } = c;
  const carnet = getCarnet(state);
  if (c.local.species) {
    const sp = carnet.species.find((s) => s.id === c.local.species);
    if (sp) return speciesPage(c, sp, carnet.species);
  }
  const grid = h('div', { class: 'species-grid' },
    carnet.species.map((sp) => h('button', {
      type: 'button',
      class: `species-cell ${sp.seen ? 'seen' : 'unseen'} ${sp.stamp ? 'stamped' : ''}`,
      title: sp.seen ? sp.name : tt('carnet.unknown', {}, state),
      onclick: () => {
        audio.sfx('click');
        c.local.species = sp.id;
        c.rerender();
      },
    },
    sp.hidden ? h('span', { class: 'qmark' }, '?') : spriteImg(sp.id, { frame: 'idle', size: 24, cls: sp.seen ? '' : 'silhouette' }),
    h('small', {}, sp.seen ? sp.name : tt('carnet.unknown', {}, state)))));
  return h('div', {}, h('p', { class: 'count' }, tt('carnet.count', { n: carnet.seenCount, total: carnet.total }, state)), grid);
}

function treasuresTab(c) {
  const { state, app } = c;
  const tr = getTreasures(state);
  return h('div', {},
    h('p', { class: 'count' }, `${tt('carnet.treasureBox', {}, state)} · ${tt('carnet.treasureCount', { n: tr.count }, state)}`),
    h('div', { class: 'species-grid treasures' },
      tr.items.map((x) => h('button', {
        type: 'button',
        class: `species-cell ${x.owned ? 'seen' : 'unseen'}`,
        title: x.owned ? x.name : tt('carnet.unknown', {}, state),
        onclick: () => {
          if (x.owned) app.ui.toast(`${x.name} : ${x.phrase}`, { long: true });
        },
      }, spriteImg(x.id, { size: 16, cls: x.owned ? '' : 'silhouette' }), h('small', {}, x.owned ? x.name : tt('carnet.unknown', {}, state))))));
}

function calendarBlock(c) {
  const { state, app } = c;
  const now = new Date(app.session.now());
  if (!c.local.month) c.local.month = { y: now.getFullYear(), m: now.getMonth() + 1 };
  const { y, m } = c.local.month;
  const cal = getCalendar(state, y, m);
  const shift = (d) => {
    let mm = m + d;
    let yy = y;
    if (mm < 1) {
      mm = 12;
      yy -= 1;
    } else if (mm > 12) {
      mm = 1;
      yy += 1;
    }
    c.local.month = { y: yy, m: mm };
    c.rerender();
  };
  const cells = [];
  for (let i = 0; i < cal.offset; i++) cells.push(h('span', { class: 'cal-cell empty' }));
  for (const d of cal.days) {
    cells.push(h('span', { class: `cal-cell ${d.played ? 'played' : ''}`, title: d.played ? tt('days.playedDay', {}, state) : null },
      d.played ? pixelImg('feather', { size: 8 }) : h('small', {}, String(d.day))));
  }
  return h('div', { class: 'calendar' },
    h('div', { class: 'cal-head' },
      button(null, () => shift(-1), { icon: pixelImg('left', { size: 8 }), cls: 'icon-btn tiny' }),
      h('b', {}, `${cal.monthName} ${y}`),
      button(null, () => shift(1), { icon: pixelImg('right', { size: 8 }), cls: 'icon-btn tiny' })),
    h('div', { class: 'cal-grid' },
      [0, 1, 2, 3, 4, 5, 6].map((i) => h('span', { class: 'cal-wd' }, tt('calendar.weekdays', { variant: i }, state))),
      cells),
    h('small', {}, tt('carnet.playedThisMonth', { n: cal.playedCount }, state)));
}

function souvenirsTab(c) {
  const { state, app } = c;
  const s = getSouvenirs(state);
  const rec = s.records || {};
  const letters = s.letters || [];
  return h('div', { class: 'souvenirs' },
    h('ul', { class: 'facts' },
      h('li', {}, pixelImg('feather', { size: 8 }), tt('carnet.souvenirs.daysTogether', { n: s.daysTogether }, state)),
      s.hatchedAt != null ? h('li', {}, spriteImg('egg', { size: 8, cls: 'tiny-sprite' }), tt('carnet.souvenirs.hatched', { date: formatDate(s.hatchedAt) }, state)) : null,
      h('li', {}, s.favorite ? tt('carnet.souvenirs.favorite', { food: s.favorite.name }, state) : tt('carnet.souvenirs.favoriteUnknown', {}, state))),
    calendarBlock(c),
    h('h3', {}, tt('carnet.souvenirs.records', {}, state)),
    h('ul', { class: 'facts' },
      h('li', {}, tt('carnet.souvenirs.recordBerries', { n: rec.berries || 0 }, state)),
      h('li', {}, tt('carnet.souvenirs.recordEcho', { n: rec.echo || 0 }, state)),
      h('li', {}, tt('carnet.souvenirs.recordHide', { n: rec.hide || 0 }, state))),
    s.titles.length ? h('div', {}, h('h3', {}, tt('carnet.titlesLabel')),h('p', {}, s.titles.map((id) => tt(`carnet.titles.${id}`, {}, state)).join(', '))) : null,
    s.certificateAt != null
      ? button(tt('carnet.souvenirs.certificate', {}, state), () => app.ui.popup({
        kind: 'certificate',
        title: tt('friendship.certificateTitle', {}, state),
        text: tt('friendship.certificate', { date: formatDate(s.certificateAt) }, state),
        lines: s.hatchedAt != null ? [tt('friendship.hatchedOn', { date: formatDate(s.hatchedAt) }, state)] : [],
      }), { icon: spriteImg('acc.neck.medal', { size: 16 }), cls: 'small' })
      : null,
    h('h3', {}, tt('carnet.souvenirs.letters', {}, state)),
    letters.length
      ? h('div', { class: 'letters' }, letters.map((l, i) => button(l.at != null ? formatDate(l.at) : `#${i + 1}`, () => app.ui.popup({ kind: 'letter', title: l.title, text: l.text, signature: l.signature }), { icon: spriteImg('fx.heart', { size: 8 }), cls: 'small letter-btn' })))
      : h('p', { class: 'help' }, tt('carnet.souvenirs.noLetters', {}, state)));
}

export const carnetPanel = {
  id: 'carnet',
  cls: 'tall',
  title: (c) => tt('carnet.title', {}, c.state),
  render(c) {
    const { state } = c;
    const list = ['birds', 'treasures', 'souvenirs'].map((id) => ({ id, label: tt(`carnet.tabs.${id}`, {}, state) }));
    const { el, current } = tabs(c, 'tab', list, 'birds');
    let body;
    if (current === 'treasures') body = treasuresTab(c);
    else if (current === 'souvenirs') body = souvenirsTab(c);
    else body = birdsTab(c);
    return h('div', { class: 'carnet' }, el, h('div', { class: 'vscroll' }, body));
  },
};
