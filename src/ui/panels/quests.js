// Wazo — "Envies du jour" (GDD §4.9): 3 wishes, progress, bonus, tomorrow teaser.

import { getQuests, getTomorrowTeaser } from '../../game/store.js';
import { h, pixelImg, spriteImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';

export const questsPanel = {
  id: 'quests',
  title: (c) => tt('quests.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const q = getQuests(state);
    const list = h('ul', { class: 'quests' },
      q.quests.map((x) => h('li', { class: `quest ${x.done ? 'done' : ''}` },
        h('span', { class: 'quest-check' }, x.done ? pixelImg('check', { size: 10 }) : pixelImg('scroll', { size: 10 })),
        h('span', { class: 'quest-text' }, x.text),
        h('small', { class: 'quest-progress' }, x.done ? tt('quests.done', {}, state) : tt('quests.progress', { progress: x.progress, target: x.target }, state)))));
    let bonus;
    if (q.bonus === 'ready') {
      bonus = button(tt('quests.claimBonus', {}, state), () => app.act({ type: 'claimQuestBonus' }), { cls: 'primary pulse', icon: spriteImg('ui.seed', { size: 8 }) });
    } else if (q.bonus === 'claimed') {
      bonus = h('p', { class: 'help' }, pixelImg('check', { size: 8 }), tt('quests.bonusClaimed', {}, state));
    } else {
      bonus = h('p', { class: 'help' }, tt('quests.bonus', {}, state));
    }
    return h('div', { class: 'quests-panel' },
      list,
      h('p', { class: 'help' }, tt('quests.reward', {}, state)),
      bonus,
      q.left === 0 ? h('p', { class: 'teaser' }, getTomorrowTeaser(state, app.session.now())) : null);
  },
};
