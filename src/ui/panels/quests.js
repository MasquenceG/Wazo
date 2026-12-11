// Wazo — "Envies du jour" (GDD §4.9): 3 wishes, progress, bonus, tomorrow teaser;
// v1.1 (E12): the weekly challenge (name, effect, goal, progress bar, days left).

import { getQuests, getTomorrowTeaser, getWeekly } from '../../game/store.js';
import { h, pixelImg, spriteImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';

function weeklyBlock(state, now) {
  const w = getWeekly(state, now);
  if (!w.unlocked || !w.active) return null;
  const ratio = w.target ? Math.min(1, w.progress / w.target) : 0;
  return h('section', { class: `weekly ${w.done ? 'done' : ''}` },
    h('h3', {}, tt('weekly.title', {}, state)),
    h('div', { class: 'weekly-card' },
      h('div', { class: 'weekly-head' },
        h('b', {}, w.name),
        h('small', { class: 'weekly-days' }, w.daysLeftText)),
      h('p', { class: 'weekly-effect' }, w.effectText),
      h('p', { class: 'weekly-goal' }, w.goalText),
      h('div', { class: 'weekly-progress' },
        h('span', { class: 'gauge-bar' }, h('i', { style: { width: `${Math.round(ratio * 100)}%` } })),
        h('small', { class: 'quest-progress' }, w.done
          ? h('span', {}, pixelImg('check', { size: 8 }), ` ${tt('weekly.doneBadge', {}, state)}`)
          : tt('weekly.progress', { progress: w.progress, target: w.target }, state)))));
}

export const questsPanel = {
  id: 'quests',
  title: (c) => tt('quests.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const now = app.session.now();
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
    return h('div', { class: 'quests-panel vscroll' },
      list,
      h('p', { class: 'help' }, tt('quests.reward', {}, state)),
      bonus,
      q.left === 0 ? h('p', { class: 'teaser' }, getTomorrowTeaser(state, now)) : null,
      weeklyBlock(state, now));
  },
};
