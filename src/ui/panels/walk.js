// Wazo — Walk drawer (GDD §4.8, §5 E8): decor cards with a 60x60 crop of the
// decor, species seen there, price / level lock; plus the feeder when owned.

import { spriteDataURL } from '../../core/assets.js';
import { audio } from '../../core/audio.js';
import { getWalk, getFeeder } from '../../game/store.js';
import { h, spriteImg, pixelImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';
import { confirmButton } from './shared.js';

/** E15: seeds only -> direct fill; with feasts in stock -> the choice popup (seeds / feast). */
function feederAction(c, f) {
  const { state, app } = c;
  if (f.canFeast && !(f.active && f.kind === 'feast')) {
    return button(f.active ? tt('feeder.feast', { n: f.feasts }, state) : tt('feeder.fill', { cost: f.cost }, state), () => {
      audio.sfx('click');
      app.ui.feederPopup();
    }, { cls: 'small', icon: spriteImg('item.feast', { size: 12 }) });
  }
  if (f.active) return null;
  return button(tt('feeder.fill', { cost: f.cost }, state), () => app.act({ type: 'fillFeeder', kind: 'seed' }), { cls: 'small', disabled: state.seeds < f.cost });
}

export const walkPanel = {
  id: 'walk',
  title: (c) => tt('walk.title', {}, c.state),
  render(c) {
    const { state, app } = c;
    const nature = app.natureNow ? app.natureNow() : null; // v1.2: crops of the decor of the day
    const cards = getWalk(state).map((d) => {
      const thumb = h('div', {
        class: 'decor-thumb',
        style: { backgroundImage: `url(${spriteDataURL(d.id, 0, null, nature)})` },
      });
      thumb.style.setProperty('--tx', d.thumb.x);
      thumb.style.setProperty('--ty', d.thumb.y);
      let action;
      if (d.current) action = h('span', { class: 'here' }, tt('walk.here', {}, state));
      else if (d.owned) action = button(tt('walk.go', {}, state), () => {
        audio.sfx('click');
        app.ui.closeDrawer();
        app.do('changeDecor', d.id);
      }, { cls: 'primary small' });
      else if (d.locked) action = h('span', { class: 'lock-label' }, pixelImg('lock', { size: 8 }), tt('walk.locked', { level: d.level }, state));
      else action = confirmButton(c, `walk:${d.id}`, tt('walk.buy', { price: d.price }, state), () => app.act({ type: 'buy', id: d.id }), { disabled: state.seeds < d.price, seeds: true });
      return h('div', { class: `decor-card ${d.current ? 'current' : ''}` },
        thumb,
        h('b', {}, d.name),
        h('small', {}, tt('walk.speciesSeen', { n: d.speciesSeen, total: d.speciesTotal }, state)),
        action);
    });
    if (state.owned.feeder) {
      const f = getFeeder(state, app.session.now());
      cards.push(h('div', { class: 'decor-card feeder-card' },
        h('div', { class: 'decor-thumb icon' }, spriteImg('prop.feeder', { frame: f.active ? 'full' : 'empty', size: 24, cls: 'big2' })),
        h('b', {}, tt('walk.feederTitle')),
        h('small', {}, f.active ? tt('feeder.active', { min: f.remainingMin }, state) : tt('feeder.empty', {}, state)),
        feederAction(c, f)));
    }
    return h('div', { class: 'walk hscroll' }, cards);
  },
};
