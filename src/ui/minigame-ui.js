// Wazo — HTML layer of the mini-games (Contract 3): HUD, pause, result card.

import { audio } from '../core/audio.js';
import { hideParams, quizParams } from '../game/store.js';
import { h, fill, button, pixelImg, spriteImg, medalChip, frenchSpacing } from './dom.js';
import { tt } from './texts-ui.js';
import { createMinigamePanel } from './minigame-panel.js';

/**
 * Lines of the result card (pure): score of the game, record of the played mode
 * (pairs: fewest moves), weekly bonus. ev = minigameResult event.
 */
export function resultLines(ev, state) {
  if (!ev) return [];
  const lines = [];
  if (ev.game === 'echo') lines.push(tt('minigames.scoreRounds', { n: ev.rounds ?? ev.score }, state));
  else if (ev.game === 'hide') lines.push(tt('minigames.scoreFound', { n: ev.found ?? ev.score, max: hideParams(ev.mode).rounds }, state));
  else if (ev.game === 'pairs') lines.push(ev.completed ? tt('minigames.pairs.end', { moves: ev.moves }, state) : tt('minigames.moves', { n: ev.moves }, state));
  else if (ev.game === 'quiz') lines.push(tt('minigames.quizResult', { n: ev.found, max: quizParams().questions }, state));
  else if (ev.game === 'cozy') lines.push(tt('minigames.cozyResult', { n: ev.rounds }, state), ev.moves ? tt('minigames.cozyHints', { n: ev.moves }, state) : tt('minigames.cozyNoHint', {}, state));
  else lines.push(tt('minigames.score', { score: ev.score }, state));
  if (ev.newRecord) lines.push(tt('minigames.newRecord', {}, state));
  else if (ev.record && ev.game === 'cozy') lines.push(tt('play.recordCozy', { record: ev.record }, state));
  else if (ev.record) lines.push(ev.game === 'pairs' ? tt('minigames.recordMoves', { record: ev.record }, state) : tt('minigames.record', { record: ev.record }, state));
  if (ev.bonusSeeds) lines.push(tt('minigames.bonusSeeds', { n: ev.bonusSeeds }, state));
  return lines;
}

/** Title line of the result card: the game, or its Défi name ("Averse", "Chœur"...). */
export function resultMode(ev, state) {
  if (!ev) return '';
  return ev.mode === 'hard' ? `${tt('play.hard', {}, state)} · ${tt(`minigames.${ev.game}.hardName`, {}, state)}` : tt(`minigames.${ev.game}.name`, {}, state);
}

/** @param {HTMLElement} layer */
export function createMinigameUI(layer, getState) {
  const left = h('span', { class: 'mg-hud-left' });
  const right = h('span', { class: 'mg-hud-right' });
  // left / right chips are hidden while empty (see setHud)
  const overlay = h('div', { class: 'mg-overlay', hidden: true });
  let handlers = {};
  const pauseBtn = h('button', { type: 'button', class: 'hud-icon mg-pause', 'aria-label': tt('minigames.pause'), onclick: () => handlers.onPause && handlers.onPause() }, pixelImg('pause', { size: 12 }));
  const hud = h('div', { class: 'mg-hud' }, h('div', { class: 'hud-chip' }, left), h('div', { class: 'hud-chip' }, right), pauseBtn);
  const message = h('div', { class: 'mg-message', hidden: true, 'aria-live': 'polite' });

  const panelLayer = h('div', { class: 'mg-panel-layer' });
  const panels = createMinigamePanel(panelLayer);

  function card(...children) {
    fill(overlay, h('div', { class: 'modal-backdrop' }, h('div', { class: 'popup card' }, ...children)));
    overlay.hidden = false;
  }

  return {
    show(hs) {
      handlers = hs;
      left.textContent = '';
      right.textContent = '';
      overlay.hidden = true;
      fill(overlay);
      message.hidden = true;
      message.textContent = '';
      panels.set(null);
      fill(layer, panelLayer, hud, message, overlay);
      hud.hidden = false;
      layer.hidden = false;
    },
    /** HUD of Contract 3: left / right chips, `msg` = short centred line ('' hides it). */
    setHud(l, r, msg = '') {
      const ls = l == null ? '' : frenchSpacing(l);
      const rs = r == null ? '' : frenchSpacing(r);
      const ms = msg == null ? '' : frenchSpacing(msg);
      if (left.textContent !== ls) left.textContent = ls;
      if (right.textContent !== rs) right.textContent = rs;
      left.parentNode.hidden = !ls;
      right.parentNode.hidden = !rs;
      if (message.textContent !== ms) message.textContent = ms;
      message.hidden = !ms;
    },
    /** v1.3 (Contract 3 host.setPanel): choices, clue card, button ; null = none. */
    setPanel(spec) {
      panels.set(spec);
    },
    showPause() {
      const state = getState();
      card(
        h('h2', { class: 'popup-title' }, tt('minigames.pause', {}, state)),
        h('div', { class: 'popup-actions' },
          button(tt('minigames.quit', {}, state), () => handlers.onQuit && handlers.onQuit()),
          button(tt('minigames.resume', {}, state), () => handlers.onResume && handlers.onResume(), { cls: 'primary' })));
    },
    hidePause() {
      overlay.hidden = true;
      fill(overlay);
    },
    /** ev = minigameResult event (or null if the logic refused). */
    showResult(ev, { onReplay, onBack }) {
      const state = getState();
      hud.hidden = true;
      message.hidden = true;
      panels.set(null);
      const lines = resultLines(ev, state);
      const medals = ev && ev.medals && ev.medals.length ? ev.medals : [];
      if (ev && (ev.newRecord || medals.length)) audio.sfx('levelUp');
      else audio.sfx('bell');
      card(
        h('h2', { class: 'popup-title' }, tt('minigames.resultTitle')),
        ev ? h('p', { class: 'result-mode' }, resultMode(ev, state)) : null,
        h('ul', { class: 'popup-lines' }, lines.map((l) => h('li', {}, l))),
        medals.length ? h('div', { class: 'rewards' }, medals.map((tier) => h('div', { class: 'reward' }, medalChip(tier), h('span', {}, tt(`play.medal.${tier}`, {}, state))))) : null,
        ev && ev.seeds ? h('div', { class: 'rewards' }, h('div', { class: 'reward' }, spriteImg('ui.seed', { size: 12 }), h('span', {}, tt('minigames.seeds', { n: ev.seeds }, state)))) : null,
        ev && ev.reduced ? h('p', { class: 'popup-text' }, ev.tiredText || tt('minigames.tired', {}, state)) : null,
        h('div', { class: 'popup-actions' },
          button(tt('minigames.back', {}, state), () => onBack()),
          button(tt('minigames.replay', {}, state), () => onReplay(), { cls: 'primary' })));
    },
    hide() {
      handlers = {};
      panels.set(null);
      fill(layer);
      layer.hidden = true;
    },
  };
}
