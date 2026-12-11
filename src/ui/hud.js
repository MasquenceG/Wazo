// Wazo — top bar (mood + name, heart + level + progress, seeds, wishes, options)
// and bottom bar (Soins, Jouer, Balade, Style, Boutique, Carnet) — GDD §5.

import { spriteDataURL } from '../core/assets.js';
import { getMood, getLevelProgress, getQuests } from '../game/store.js';
import { h, pixelImg, spriteImg } from './dom.js';
import { tt } from './texts-ui.js';
import { formatCount } from './format.js';

export const BOTTOM = [
  { id: 'care', frame: 'care', label: 'ui.bottomBar.care' },
  { id: 'play', frame: 'play', label: 'ui.bottomBar.play' },
  { id: 'walk', frame: 'walk', label: 'ui.bottomBar.walk' },
  { id: 'style', frame: 'style', label: 'ui.bottomBar.style' },
  { id: 'shop', frame: 'shop', label: 'ui.bottomBar.shop' },
  { id: 'carnet', frame: 'book', label: 'ui.bottomBar.carnet' },
];

/**
 * @param {{ top: HTMLElement, bottom: HTMLElement }} els
 * @param {{ onOpen(name: string): void, onOptions(): void, onMood(): void }} handlers
 */
export function createHud(els, handlers) {
  const moodImg = h('img', { class: 'px-img', alt: '', draggable: 'false' });
  const name = h('span', { class: 'hud-name-text' });
  const level = h('b', { class: 'hud-level-text' });
  const barFill = h('i');
  const levelChip = h('div', { class: 'hud-chip hud-level' }, h('span', { class: 'heart-num' }, spriteImg('ui.heart', { size: 12 }), level), h('span', { class: 'bar' }, barFill));
  const seeds = h('span', { class: 'hud-seeds-text' });
  const questsPill = h('b', { class: 'pill', hidden: true });
  const seedsBtn = h('button', { type: 'button', class: 'hud-chip hud-seeds', 'aria-label': tt('ui.topBar.seedsHint'), onclick: () => handlers.onOpen('shop') },
    spriteImg('ui.seed', { size: 12 }), seeds);
  els.top.append(
    h('button', { type: 'button', class: 'hud-chip hud-name', onclick: () => handlers.onMood() }, moodImg, name),
    levelChip,
    seedsBtn,
    h('button', { type: 'button', class: 'hud-icon hud-quests', 'aria-label': tt('ui.topBar.quests'), onclick: () => handlers.onOpen('quests') }, pixelImg('scroll', { size: 12 }), questsPill),
    h('button', { type: 'button', class: 'hud-icon hud-gear', 'aria-label': tt('ui.topBar.options'), onclick: () => handlers.onOptions() }, pixelImg('gear', { size: 12 })),
  );

  const buttons = {};
  for (const b of BOTTOM) {
    const dot = h('b', { class: 'dot', hidden: true });
    const el = h('button', { type: 'button', class: 'bottom-btn', dataset: { id: b.id }, onclick: () => handlers.onOpen(b.id) },
      spriteImg('ui.icons', { frame: b.frame, size: 16 }), h('span', { class: 'bottom-label' }, tt(b.label)), dot);
    buttons[b.id] = { el, dot };
    els.bottom.append(el);
  }

  let last = {};
  let seedsShown = null;

  return {
    buttons,
    /** Refresh from the state (cheap: only changed nodes are touched). */
    refresh(state, { badges = {}, open = null } = {}) {
      if (!state) return;
      const mood = getMood(state);
      const prog = getLevelProgress(state);
      const quests = getQuests(state);
      const moodUrl = spriteDataURL('ui.mood', mood.id);
      if (last.mood !== moodUrl) moodImg.src = moodUrl;
      if (last.name !== state.bird.name) name.textContent = state.bird.name;
      const lvl = String(prog.level);
      if (last.level !== lvl) {
        level.textContent = lvl;
        levelChip.title = tt('hud.level', { level: prog.level });
        levelChip.setAttribute('aria-label', tt('ui.level', { level: prog.level }));
      }
      const w = `${Math.round(prog.ratio * 100)}%`;
      if (last.bar !== w) barFill.style.width = w;
      if (seedsShown !== state.seeds) {
        if (seedsShown != null && state.seeds > seedsShown) {
          seedsBtn.classList.remove('bump');
          void seedsBtn.offsetWidth;
          seedsBtn.classList.add('bump');
        }
        seedsShown = state.seeds;
        seeds.textContent = formatCount(state.seeds);
      }
      const left = state.phase === 'play' ? quests.left + (quests.bonus === 'ready' ? 1 : 0) : 0;
      // v1.1: a new / won weekly challenge flags the wishes icon too
      const weeklyNews = state.phase === 'play' && !!badges.quests;
      questsPill.hidden = left <= 0 && !weeklyNews;
      if (left > 0) questsPill.textContent = quests.bonus === 'ready' && quests.left === 0 ? '!' : String(quests.left);
      else if (weeklyNews) questsPill.textContent = '!';
      for (const [id, b] of Object.entries(buttons)) {
        b.dot.hidden = !badges[id];
        b.el.classList.toggle('on', open === id);
      }
      last = { mood: moodUrl, name: state.bird.name, level: lvl, bar: w };
    },
  };
}
