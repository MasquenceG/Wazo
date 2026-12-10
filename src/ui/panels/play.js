// Wazo — Play drawer (GDD §4.3, §4.4): feather game, tricks, mini-games.
// Mini-games come from the dynamic registry: missing game -> greyed "Bientôt".

import { audio } from '../../core/audio.js';
import { getPlayMenu } from '../../game/store.js';
import { loadMinigames, minigamesLoaded } from '../../scenes/minigames-registry.js';
import { h, spriteImg, pixelImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';

const MG_ICON = { berries: 'item.raspberry', echo: 'fx.note', hide: 'mg.pot' };

export const playPanel = {
  id: 'play',
  title: (c) => tt('play.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const menu = getPlayMenu(state);
    const registry = minigamesLoaded();
    if (!c.local.loading) {
      c.local.loading = true;
      loadMinigames().then(() => c.rerender());
    }
    const feather = h('div', { class: 'play-feather card-row' },
      button(tt('play.feather', {}, state), () => {
        audio.sfx('click');
        app.do('startFeather');
      }, { icon: pixelImg('feather', { size: 12 }), cls: 'primary' }),
      h('p', { class: 'help' }, tt('play.featherHelp', {}, state)));

    const tricks = h('div', { class: 'chips' },
      menu.tricks.map((tr) => (tr.locked
        ? h('span', { class: 'chip locked' }, pixelImg('lock', { size: 8 }), `${tr.name} · ${tt('play.locked', { level: tr.level }, state)}`)
        : button(tr.name, () => {
          app.do('doTrick', tr.id);
          app.ui.closeDrawer();
        }, { cls: 'chip' }))));

    const games = menu.minigames.map((g) => {
      const mod = registry[g.id];
      const soon = !g.locked && !mod;
      const icon = MG_ICON[g.id] ? spriteImg(MG_ICON[g.id], { size: 16 }) : null;
      let action;
      if (g.locked) action = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('play.locked', { level: g.level }, state));
      else if (soon) action = h('span', { class: 'lock-label soon' }, tt('play.soon'));
      else action = button(tt('play.launch', {}, state), () => {
        audio.sfx('click');
        app.startMinigame(g.id);
      }, { cls: 'primary small' });
      return h('div', { class: `mg-card ${g.locked || soon ? 'disabled' : ''}`, title: soon ? tt('play.soonText') : null },
        h('div', { class: 'mg-icon' }, icon),
        h('div', { class: 'mg-info' },
          h('b', {}, tt(`minigames.${g.id}.name`, {}, state)),
          // never played yet: its rules (texts.js) rather than "no record"
          h('small', {}, g.record ? tt('play.record', { record: g.record }, state) : tt(`minigames.${g.id}.rules`, {}, state))),
        action);
    });
    const left = menu.fullGamesLeft;
    return h('div', { class: 'play' },
      feather,
      h('h3', {}, tt('play.tricks', {}, state)),
      tricks,
      h('h3', {}, tt('play.minigames', {}, state)),
      h('div', { class: 'mg-list' }, games),
      h('p', { class: 'help' }, left > 0 ? tt('play.fullGamesLeft', { n: left }, state) : tt('play.fullGamesNone', {}, state)),
    );
  },
};
