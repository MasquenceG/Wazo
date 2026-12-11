// Wazo — Play drawer (GDD §4.3, §4.4, §5 E6): feather game, tricks, mini-games.
// Mini-games come from the dynamic registry: missing game -> greyed "Bientôt".
// v1.1: each card offers Normal / Défi (greyed "Niveau N" while locked), the record
// of each mode (pairs: fewest moves) and the medal won.

import { audio } from '../../core/audio.js';
import { getPlayMenu } from '../../game/store.js';
import { loadMinigames, minigamesLoaded } from '../../scenes/minigames-registry.js';
import { h, spriteImg, pixelImg, button, medalChip } from '../dom.js';
import { tt } from '../texts-ui.js';

const MG_ICON = { berries: 'item.raspberry', echo: 'fx.note', hide: 'mg.pot', pairs: 'mg.card' };

/** Record line of a mode (null = no record yet). Pure. */
export function recordText(g, hard, state) {
  const rec = hard ? g.hard && g.hard.record : g.record;
  if (!rec) return null;
  if (g.lowerIsBetter) return tt(hard ? 'play.recordHardMoves' : 'play.recordMoves', { record: rec }, state);
  return tt(hard ? 'play.recordHard' : 'play.record', { record: rec }, state);
}

export const playPanel = {
  id: 'play',
  title: (c) => tt('play.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const menu = getPlayMenu(state, app.session.now());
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
        }, { cls: `chip ${tr.combo ? 'combo' : ''}`, icon: tr.combo ? pixelImg('note', { size: 8 }) : null }))));

    const games = menu.minigames.map((g) => {
      const mod = registry[g.id];
      const soon = !g.locked && !mod;
      const icon = MG_ICON[g.id] ? spriteImg(MG_ICON[g.id], { size: 16 }) : null;
      const start = (mode) => () => {
        audio.sfx('click');
        app.startMinigame(g.id, mode);
      };
      let actions;
      if (g.locked) {
        actions = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('play.locked', { level: g.level }, state));
      } else if (soon) {
        actions = h('span', { class: 'lock-label soon' }, tt('play.soon'));
      } else {
        const hard = g.hard.locked
          ? h('span', { class: 'lock-label mode-locked', title: g.hard.name }, pixelImg('lock', { size: 8 }), `${tt('play.hard', {}, state)} · ${tt('play.locked', { level: g.hard.level }, state)}`)
          : button(tt('play.hard', {}, state), start('hard'), { cls: 'small mode-hard', title: g.hard.name });
        actions = h('div', { class: 'mg-actions' }, button(tt('play.normal', {}, state), start('normal'), { cls: 'primary small' }), hard);
      }
      const normalRec = recordText(g, false, state);
      const hardRec = g.hard.locked ? null : recordText(g, true, state);
      return h('div', { class: `mg-card ${g.locked || soon ? 'disabled' : ''}`, title: soon ? tt('play.soonText') : null },
        h('div', { class: 'mg-icon' }, icon),
        h('div', { class: 'mg-info' },
          h('div', { class: 'mg-name' },
            h('b', {}, tt(`minigames.${g.id}.name`, {}, state)),
            g.medal ? medalChip(g.medal, tt(`play.medal.${g.medal}`, {}, state)) : null),
          // never played yet: its rules (texts.js) rather than "no record"
          h('small', {}, normalRec || tt(`minigames.${g.id}.rules`, {}, state)),
          hardRec ? h('small', {}, hardRec) : null,
          actions));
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
