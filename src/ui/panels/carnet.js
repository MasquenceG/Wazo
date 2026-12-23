// Wazo — bird book (GDD §4.7, §5 E9): species grid (silhouettes), species page
// (enlarged pixel sprite, anecdote, "Écouter"), treasures, souvenirs (days,
// calendar with feathers, favorite food, records, certificate, letters).
// v1.1: "Revient en {mois}" / visible now, two treasure shelves (tap = phrase and
// "Exposer près du nid"), Herbier tab (level 9), records of the 8 modes, medals,
// weekly challenges, "Revoir le Grand Concert".

import { audio } from '../../core/audio.js';
import { getCarnet, getTreasures, getSouvenirs, getCalendar, getPlanter, isUnlocked, getPartner, partnerText } from '../../game/store.js';
import { VISITOR_BY_ID } from '../../game/catalog.js';
import { h, spriteImg, pixelImg, button, medalChip } from '../dom.js';
import { tt } from '../texts-ui.js';
import { formatDate } from '../format.js';
import { tabs } from './shared.js';

/** Records of every game and mode (texts carnet.souvenirs.record*), only the modes played. Pure. */
export function recordLines(records, state) {
  const rec = records || {};
  const keys = [
    ['berries', 'recordBerries'], ['berriesHard', 'recordBerriesHard'],
    ['echo', 'recordEcho'], ['echoHard', 'recordEchoHard'],
    ['hide', 'recordHide'], ['hideHard', 'recordHideHard'],
    ['pairs', 'recordPairs'], ['pairsHard', 'recordPairsHard'],
    ['quiz', 'recordQuiz'], ['cozy', 'recordCozy'], ['voyage', 'recordVoyage'], // v1.3: no Défi mode
  ];
  // v1 modes always listed (0 = not played yet), v1.1 modes once a record exists
  return keys
    .filter(([k]) => ['berries', 'echo', 'hide'].includes(k) || rec[k])
    .map(([k, text]) => tt(`carnet.souvenirs.${text}`, { n: rec[k] || 0 }, state));
}

/** v1.3: "X vit avec Y depuis le…" once the partner has a name. */
function partnerLine(state) {
  const p = getPartner(state);
  return p.here && p.named ? h('li', {}, spriteImg('fx.heart', { size: 8, cls: 'tiny-sprite' }), partnerText('partner.since', state, { date: formatDate(p.since) })) : null;
}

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
        sp.backIn ? h('li', { class: 'back-in' }, sp.backIn) : null,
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
  const { state, app } = c;
  const carnet = getCarnet(state, app.session.now());
  if (c.local.species) {
    const sp = carnet.species.find((s) => s.id === c.local.species);
    if (sp) return speciesPage(c, sp, carnet.species);
  }
  const grid = h('div', { class: 'species-grid' },
    carnet.species.map((sp) => h('button', {
      type: 'button',
      // out of season: greyed a little, "Revient en {mois}" on its page
      class: `species-cell ${sp.seen ? 'seen' : 'unseen'} ${sp.stamp ? 'stamped' : ''} ${sp.inSeason === false ? 'off-season' : ''}`,
      title: sp.seen ? sp.name : tt('carnet.unknown', {}, state),
      onclick: () => {
        audio.sfx('click');
        c.local.species = sp.id;
        c.rerender();
      },
    },
    sp.hidden ? h('span', { class: 'qmark' }, '?') : spriteImg(sp.id, { frame: 'idle', size: 24, cls: sp.seen ? '' : 'silhouette' }),
    h('small', {}, sp.seen ? sp.name : tt('carnet.unknown', {}, state)))));
  return h('div', {},
    h('p', { class: 'count' }, tt('carnet.count', { n: carnet.seenCount, total: carnet.total }, state)),
    carnet.visibleNowText ? h('p', { class: 'help visible-now' }, carnet.visibleNowText) : null,
    grid);
}

function treasuresTab(c) {
  const { state, app } = c;
  const tr = getTreasures(state);
  const byId = new Map(tr.items.map((x) => [x.id, x]));
  const shelves = tr.shelves
    .map((s) => h('section', { class: `shelf ${s.complete ? 'complete' : ''}` },
      h('h3', {}, `${s.label} · ${tt('carnet.treasureCount', { n: s.count, total: s.total }, state)}`),
      h('div', { class: 'species-grid treasures' },
        s.ids.map((id) => {
          const x = byId.get(id);
          return h('button', {
            type: 'button',
            class: `species-cell ${x.owned ? 'seen' : 'unseen'} ${x.displayed ? 'displayed' : ''}`,
            title: x.owned ? x.name : tt('carnet.unknown', {}, state),
            onclick: () => {
              if (!x.owned) return;
              audio.sfx('click');
              app.ui.treasurePopup(id);
            },
          },
          spriteImg(id, { size: 16, cls: x.owned ? '' : 'silhouette' }),
          x.displayed ? h('span', { class: 'cell-badge', title: tt('display.shown', {}, state) }, pixelImg('check', { size: 6 })) : null,
          h('small', {}, x.owned ? x.name : tt('carnet.unknown', {}, state)));
        }))));
  return h('div', {},
    h('p', { class: 'count' }, `${tt('carnet.treasureBox', {}, state)} · ${tr.countText}`),
    tr.displaySlots ? h('p', { class: 'help' }, tt('display.hint', {}, state)) : null,
    shelves);
}

function herbierTab(c) {
  const { state, app } = c;
  const p = getPlanter(state, app.session.now());
  const pages = p.herbier.map((x) => h('div', { class: `herbier-page ${x.done ? 'done' : 'empty'}` },
    h('div', { class: 'herbier-art' }, spriteImg('prop.planter', { frame: x.done ? x.id : 'empty', size: 24 })),
    h('div', { class: 'herbier-text' },
      h('b', {}, x.done ? x.name : tt('carnet.unknown', {}, state)),
      h('small', {}, x.done ? x.fact : tt('garden.herbierEmpty', {}, state)),
      x.done && x.attracts.length
        ? h('small', { class: 'attracts' }, tt('garden.attracts', { species: x.attracts.map((id) => (VISITOR_BY_ID.get(id) || {}).name || id).join(', ') }, state))
        : null)));
  const complete = p.herbier.length > 0 && p.herbier.every((x) => x.done);
  return h('div', { class: 'herbier' },
    h('p', { class: 'count' }, `${tt('garden.herbierTitle', {}, state)} · ${p.herbierCountText}`),
    complete ? h('p', { class: 'help' }, tt('garden.herbierComplete', {}, state)) : null,
    h('div', { class: 'herbier-list' }, pages),
    button(tt('garden.title', {}, state), () => {
      app.ui.closeDrawer();
      app.ui.planterPopup();
    }, { icon: spriteImg('prop.planter', { frame: 'sprout', size: 12 }), cls: 'small' }));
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

function medalsBlock(s, state) {
  const played = s.medals.filter((m) => m.best);
  if (!played.length) return null;
  const chip = (tr) => (tr.won ? medalChip(tr.tier) : h('span', { class: 'medal medal-none', title: tr.label }, h('i')));
  const row = (m) => h('li', {},
    h('span', {}, tt(`minigames.${m.game}.name`, {}, state)),
    h('span', { class: 'medal-row' }, m.tiers.map(chip)));
  return h('div', {},
    h('h3', {}, tt('carnet.souvenirs.medals', {}, state)),
    h('ul', { class: 'facts medals-list' }, s.medals.map(row)));
}

function challengesBlock(s, state) {
  const won = s.challenges.filter((x) => x.won);
  if (!won.length) return null;
  return h('div', {},
    h('h3', {}, tt('carnet.souvenirs.challenges', {}, state)),
    h('div', { class: 'chips challenges' },
      s.challenges.map((x) => h('span', { class: `chip ${x.won ? 'won' : 'locked'}`, title: x.won ? null : tt('weekly.notYet', {}, state) },
        x.won ? pixelImg('check', { size: 8 }) : null,
        x.won && x.wins > 1 ? `${x.name} ×${x.wins}` : x.name))));
}

function souvenirsTab(c) {
  const { state, app } = c;
  const s = getSouvenirs(state, app.session.now());
  const letters = s.letters || [];
  return h('div', { class: 'souvenirs' },
    h('ul', { class: 'facts' },
      h('li', {}, pixelImg('feather', { size: 8 }), tt('carnet.souvenirs.daysTogether', { n: s.daysTogether }, state)),
      s.hatchedAt != null ? h('li', {}, spriteImg('egg', { size: 8, cls: 'tiny-sprite' }), tt('carnet.souvenirs.hatched', { date: formatDate(s.hatchedAt) }, state)) : null,
      h('li', {}, s.favorite ? tt('carnet.souvenirs.favorite', { food: s.favorite.name }, state) : tt('carnet.souvenirs.favoriteUnknown', {}, state)),
      partnerLine(state)),
    s.concert.available
      ? button(tt('concert.replay', {}, state), () => {
        audio.sfx('click');
        app.ui.closeDrawer();
        app.act({ type: 'replayConcert' });
      }, { icon: pixelImg('note', { size: 10 }), cls: 'small primary concert-btn' })
      : null,
    calendarBlock(c),
    h('h3', {}, tt('carnet.souvenirs.records', {}, state)),
    h('ul', { class: 'facts' }, recordLines(s.records, state).map((l) => h('li', {}, l))),
    medalsBlock(s, state),
    challengesBlock(s, state),
    s.titles.length ? h('div', {}, h('h3', {}, tt('carnet.titlesLabel')), h('p', {}, s.titles.map((id) => tt(`carnet.titles.${id}`, {}, state)).join(', '))) : null,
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
    // Herbier: with the planter (level 9)
    const ids = isUnlocked(state, 'planter') ? ['birds', 'treasures', 'herbier', 'souvenirs'] : ['birds', 'treasures', 'souvenirs'];
    const list = ids.map((id) => ({ id, label: tt(`carnet.tabs.${id}`, {}, state) }));
    const { el, current } = tabs(c, 'tab', list, 'birds');
    let body;
    if (current === 'treasures') body = treasuresTab(c);
    else if (current === 'herbier' && ids.includes('herbier')) body = herbierTab(c);
    else if (current === 'souvenirs') body = souvenirsTab(c);
    else body = birdsTab(c);
    return h('div', { class: 'carnet' }, el, h('div', { class: 'vscroll' }, body));
  },
};
