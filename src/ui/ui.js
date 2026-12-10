// Wazo — HTML layer over the canvas (#ui): top / bottom bars, drawers (one at a
// time), popups / toasts / banner, onboarding cards, title, mini-game HUD,
// save-error screen. Sizes use the --px CSS variable set by the renderer.

import { audio } from '../core/audio.js';
import { getMood, getFeeder } from '../game/store.js';
import { h, fill, button, pixelImg } from './dom.js';
import { tt } from './texts-ui.js';
import { feedbackFor, rewardViews } from './feedback.js';
import { createPopups } from './popups.js';
import { createPrefs } from './prefs.js';
import { createHud } from './hud.js';
import { createMinigameUI } from './minigame-ui.js';
import { robePanel, namePanel } from './onboarding-panels.js';
import { carePanel } from './panels/care.js';
import { playPanel } from './panels/play.js';
import { walkPanel } from './panels/walk.js';
import { stylePanel } from './panels/style.js';
import { shopPanel } from './panels/shop.js';
import { carnetPanel } from './panels/carnet.js';
import { questsPanel } from './panels/quests.js';
import { optionsPanel } from './panels/options.js';

const PANELS = {
  care: carePanel,
  play: playPanel,
  walk: walkPanel,
  style: stylePanel,
  shop: shopPanel,
  carnet: carnetPanel,
  quests: questsPanel,
  options: optionsPanel,
};

/**
 * @param {HTMLElement} root the #ui element
 * @param {object} app game controller (session, screen, act, do, ...)
 */
export function createUI(root, app) {
  const L = {
    world: h('div', { class: 'world-labels' }),
    top: h('div', { class: 'hud-top', hidden: true }),
    banner: h('div', { class: 'banner', hidden: true, 'aria-live': 'polite' }),
    ob: h('div', { class: 'ob-layer', hidden: true }),
    drawer: h('div', { class: 'drawer', hidden: true }),
    bottom: h('div', { class: 'hud-bottom', hidden: true }),
    title: h('div', { class: 'title-layer', hidden: true }),
    mg: h('div', { class: 'mg-layer', hidden: true }),
    toasts: h('div', { class: 'toasts', 'aria-live': 'polite' }),
    modal: h('div', { class: 'modal', hidden: true }),
    screen: h('div', { class: 'screen-layer', hidden: true }),
  };
  root.classList.add('ui-root');
  fill(root, ...Object.values(L));
  // Phone held sideways: the screen gets too small for the HUD; css/style.css shows this hint then.
  document.body.append(h('div', { class: 'rotate-hint', 'aria-live': 'polite' }, h('p', {}, tt('boot.rotate'))));

  const prefs = createPrefs();
  const popups = createPopups({ modal: L.modal, toasts: L.toasts, banner: L.banner });
  const once = new Set();
  const state = () => app.session && app.session.state;

  let hudVisible = false;
  let drawer = null; // { name, panel, c }

  // Built on first use: its icons need the sprites (loaded after the UI exists).
  let hudInstance = null;
  const hudHandlers = {
    onOpen: (name) => {
      audio.sfx('click');
      ui.toggleDrawer(name);
    },
    onOptions: () => {
      audio.sfx('click');
      ui.toggleDrawer('options');
    },
    onMood: () => {
      const st = state();
      if (!st) return;
      ui.toast(`${st.bird.name} : ${tt(`mood.${getMood(st).id}`, {}, st)}`);
    },
  };
  const hud = {
    refresh(st, opts) {
      if (!hudInstance) hudInstance = createHud({ top: L.top, bottom: L.bottom }, hudHandlers);
      hudInstance.refresh(st, opts);
    },
  };

  function keepScroll(el) {
    const out = [];
    el.querySelectorAll('.vscroll, .hscroll').forEach((s, i) => out.push([i, s.scrollTop, s.scrollLeft]));
    return out;
  }

  function restoreScroll(el, saved) {
    const list = el.querySelectorAll('.vscroll, .hscroll');
    for (const [i, top, left] of saved) {
      if (list[i]) {
        list[i].scrollTop = top;
        list[i].scrollLeft = left;
      }
    }
  }

  function renderDrawer() {
    if (!drawer) return;
    const { panel, c } = drawer;
    const saved = keepScroll(L.drawer);
    const tutorial = c.opts && c.opts.tutorial;
    const head = h('div', { class: 'drawer-head' },
      h('h2', {}, panel.title(c)),
      tutorial ? null : h('button', { type: 'button', class: 'hud-icon drawer-close', 'aria-label': tt('ui.close', {}, c.state), onclick: () => ui.closeDrawer() }, pixelImg('close', { size: 10 })));
    let body;
    try {
      body = panel.render(c);
    } catch (err) {
      console.error(err);
      body = h('p', { class: 'help' }, '…');
    }
    L.drawer.className = `drawer drawer-${panel.id} ${panel.cls || ''}`;
    fill(L.drawer, head, h('div', { class: 'drawer-body' }, body));
    restoreScroll(L.drawer, saved);
  }

  const ui = {
    root,
    prefs,
    busy: false,
    typing: false,
    minigame: createMinigameUI(L.mg, state),

    text(key, vars = {}) {
      return tt(key, vars, state());
    },
    rewardViews(rewards) {
      return rewardViews(rewards, state());
    },

    // -- bars ---------------------------------------------------------------
    showHud(on) {
      hudVisible = !!on;
      L.top.hidden = !on;
      L.bottom.hidden = !on;
      root.classList.toggle('with-hud', !!on);
      ui.refresh();
    },
    refresh() {
      const st = state();
      if (!st) return;
      if (hudVisible) hud.refresh(st, { badges: prefs.badges, open: drawer ? drawer.name : null });
      if (drawer && !ui.busy) renderDrawer();
    },

    // -- drawers ------------------------------------------------------------
    get drawerOpen() {
      return !!drawer;
    },
    get drawerName() {
      return drawer ? drawer.name : null;
    },
    openDrawer(name, opts = {}) {
      const panel = PANELS[name];
      if (!panel || !state()) return;
      const sameTutorial = drawer && drawer.name === name && JSON.stringify(drawer.c.opts) === JSON.stringify(opts);
      if (sameTutorial) return;
      const c = {
        app,
        ui,
        opts,
        local: drawer && drawer.name === name ? drawer.c.local : {},
        get state() {
          return state();
        },
        rerender: () => {
          if (drawer && drawer.c === c) renderDrawer();
        },
      };
      drawer = { name, panel, c };
      app.do('onDrawerOpen', name);
      prefs.setBadge(name, false);
      L.drawer.hidden = false;
      root.classList.add('drawer-open');
      renderDrawer();
      if (hudVisible) hud.refresh(state(), { badges: prefs.badges, open: name });
    },
    toggleDrawer(name) {
      if (drawer && drawer.name === name) ui.closeDrawer();
      else ui.openDrawer(name);
    },
    closeDrawer() {
      if (!drawer) return;
      const was = drawer;
      drawer = null;
      L.drawer.hidden = true;
      fill(L.drawer);
      root.classList.remove('drawer-open');
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      if (hudVisible) hud.refresh(state(), { badges: prefs.badges, open: null });
      if (was.c.opts && was.c.opts.first) ui.toast(tt('onboarding.seeYouTomorrow', {}, state()), { long: true });
    },

    // -- popups / toasts / banner ---------------------------------------------
    popup(p) {
      popups.show(p);
    },
    get popupOpen() {
      return popups.open;
    },
    whenIdle(fn) {
      popups.whenIdle(fn);
    },
    toast(text, opts) {
      popups.toast(text, opts);
    },
    banner(text) {
      popups.banner(text);
    },
    confirm(text, onYes, { yes = null, danger = false } = {}) {
      const st = state();
      popups.show({
        kind: 'confirm',
        text,
        buttons: [
          { label: tt('ui.cancel', {}, st), replacesOk: true },
          { label: yes || tt('ui.confirm', {}, st), primary: !danger, onClick: onYes },
        ],
      });
    },
    feederPopup() {
      const st = state();
      const f = getFeeder(st, app.session.now());
      popups.show({
        kind: 'feeder',
        title: tt('feeder.title'),
        text: f.active ? tt('feeder.active', { min: f.remainingMin }, st) : tt('feeder.help'),
        buttons: f.active ? [] : [{ label: tt('feeder.fill', { cost: f.cost }, st), primary: true, onClick: () => app.act({ type: 'fillFeeder' }) }],
      });
    },

    /** Feedback of game events (popups, toasts, sounds, badges). */
    onEvents(events) {
      const st = state();
      if (!st) return;
      const now = app.session.now();
      for (const ev of events) {
        const fb = feedbackFor(ev, st, now);
        if (fb.once) {
          if (once.has(fb.once)) continue;
          once.add(fb.once);
        }
        if (fb.sfx) audio.sfx(fb.sfx);
        for (const b of fb.badges || []) if (!drawer || drawer.name !== b) prefs.setBadge(b, true);
        if (fb.toast) ui.toast(fb.toast, { long: !!fb.long });
        if (fb.popup) {
          const p = { ...fb.popup };
          if (p.claimEvent) {
            const id = p.claimEvent;
            p.buttons = [{ label: tt('events.claim', {}, st), primary: true, replacesOk: true, onClick: () => app.act({ type: 'claimEvent', id }) }];
          }
          if (p.claimBonus && st.daily.questBonus === 'ready') {
            p.buttons = [{ label: tt('quests.claimBonus', {}, st), primary: true, replacesOk: true, onClick: () => app.act({ type: 'claimQuestBonus' }) }];
          }
          if (ev.type === 'newSpecies' && ev.carnetCount === 1 && !prefs.tip('firstQuests')) {
            p.onClose = () => {
              prefs.setTip('firstQuests');
              ui.openDrawer('quests', { first: true });
            };
          }
          popups.show(p);
        }
        if (ev.type === 'settingChanged') audio.setVolumes(st.settings);
      }
      if (hudVisible) hud.refresh(st, { badges: prefs.badges, open: drawer ? drawer.name : null });
      const onlySettings = events.length && events.every((e) => e.type === 'settingChanged');
      if (drawer && !ui.busy && !onlySettings) renderDrawer();
    },

    // -- world-anchored labels --------------------------------------------------
    worldLabel(cls) {
      const el = h('div', { class: `world-label ${cls}`, hidden: true });
      L.world.append(el);
      return el;
    },
    /** Logical centre of an element marked data-anchor="name" (null if absent). */
    anchorOf(name) {
      const el = root.querySelector(`[data-anchor="${name}"]`);
      if (!el || !app.screen) return null;
      const r = el.getBoundingClientRect();
      if (!r.width) return null;
      return app.screen.toLogical(r.left + r.width / 2, r.top + r.height / 2);
    },

    // -- typing guard (mobile keyboard) -------------------------------------------
    setTyping(on) {
      ui.typing = !!on;
      root.classList.toggle('typing', !!on);
      if (!on) setTimeout(() => {
        if (!ui.typing && app.screen) app.screen.resize();
      }, 350);
    },

    // -- onboarding cards -------------------------------------------------------
    showRobePanel(opts) {
      L.ob.hidden = false;
      robePanel(L.ob, { state: state(), ...opts });
    },
    showNamePanel(opts) {
      L.ob.hidden = false;
      namePanel(L.ob, { state: state(), setTyping: ui.setTyping, ...opts });
      const input = L.ob.querySelector('input');
      if (input && !matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true });
    },
    hidePanel() {
      if (document.activeElement && L.ob.contains(document.activeElement)) document.activeElement.blur();
      L.ob.hidden = true;
      fill(L.ob);
    },

    // -- title -------------------------------------------------------------------
    showTitle({ hasGame, onStart, onOptions }) {
      const st = state();
      fill(L.title,
        h('div', { class: 'title-logo' },
          h('h1', {}, tt('app.title', {}, st)),
          h('p', {}, tt('app.tagline', {}, st))),
        h('div', { class: 'title-buttons' },
          button(hasGame ? tt('title.continue', {}, st) : tt('title.start', {}, st), () => {
            audio.unlock();
            audio.sfx('click');
            onStart();
          }, { cls: 'primary big' }),
          hasGame ? button(tt('title.options', {}, st), () => {
            audio.unlock();
            onOptions();
          }, { icon: pixelImg('gear', { size: 10 }), cls: 'small' }) : null));
      L.title.hidden = false;
    },
    hideTitle() {
      L.title.hidden = true;
      fill(L.title);
    },

    // -- full screens ---------------------------------------------------------------
    showLoading() {
      fill(L.screen, h('div', { class: 'loading' }, h('p', {}, tt('boot.loading'))));
      L.screen.hidden = false;
    },
    hideScreen() {
      L.screen.hidden = true;
      fill(L.screen);
    },
    /** Another tab wrote the save: this one stops saving until it is reloaded. */
    showElsewhere({ onReload }) {
      fill(L.screen, h('div', { class: 'loading' },
        h('p', {}, tt('boot.elsewhere')),
        button(tt('boot.reload'), onReload, { cls: 'primary' })));
      L.screen.hidden = false;
    },
    /**
     * The save cannot be read: nothing is overwritten; the raw text can be copied.
     * @param {{ message: string, raw: string, onRetry(): void, onRestart(): void }} o
     */
    showSaveError({ message, raw, onRetry, onRestart }) {
      const area = h('textarea', { class: 'save-text', readonly: true, rows: '5', spellcheck: 'false' });
      area.value = raw;
      const copyBtn = button(tt('saveError.copy'), async () => {
        let ok = false;
        try {
          await navigator.clipboard.writeText(raw);
          ok = true;
        } catch {
          area.focus();
          area.select();
          try {
            ok = document.execCommand('copy');
          } catch {
            ok = false;
          }
        }
        if (ok) copyBtn.querySelector('.btn-label').textContent = tt('saveError.copied');
      }, { cls: 'small primary' });
      fill(L.screen,
        h('div', { class: 'save-error card' },
          h('h2', {}, tt('saveError.title')),
          h('p', {}, tt('saveError.intro')),
          h('p', { class: 'help' }, tt('saveError.detail', { message })),
          h('p', { class: 'help' }, tt('saveError.exportHelp')),
          area,
          h('div', { class: 'opt-buttons' }, copyBtn, button(tt('saveError.retry'), onRetry, { cls: 'small' })),
          button(tt('saveError.restart'), () => {
            ui.confirm(tt('saveError.restartConfirm1'), () => {
              ui.confirm(tt('saveError.restartConfirm2'), onRestart, { yes: tt('saveError.restartYes'), danger: true });
            }, { yes: tt('ui.next') });
          }, { cls: 'small danger' })));
      L.screen.hidden = false;
    },
  };
  return ui;
}
