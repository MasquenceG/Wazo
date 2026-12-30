// Wazo — the game controller: screen, assets, gestures, loop, save, scenes, UI.
// `now` comes from the scene clock (Date.now + QA offset) and is passed to the logic.

import { TUNING } from '../data/tuning.js';
import { SPRITES } from '../data/sprites.js';
import { COLORS } from '../data/colors.js';
import { ACCESSORIES, SPECIALS, SUPPLIES } from '../data/items.js';
import { DECORS, PERCHES } from '../data/decors.js';
import { createScreen, clear } from '../core/renderer.js';
import { loadAssets } from '../core/assets.js';
import { loadWear } from '../core/wear.js';
import { configureSeasonal, getSeasonalSprite, prepareSeasonal, seasonRegions } from '../core/seasonal.js';
import { SEASON_KEY_COLORS, SEASON_LAYERS, SEASON_LAYER_ORDER } from '../data/seasons.js';
import { seasonState, seasonLabel } from '../game/store.js';
import { parseSeasonDate, doyToMmdd } from '../game/seasons.js';
import { createGestures } from '../core/input.js';
import { startLoop } from '../core/loop.js';
import { audio } from '../core/audio.js';
import { readSave, writeSave, requestPersist, SAVE_KEY } from '../core/storage.js';
import { createGame, loadGame, serialize, getProps, getVoice } from '../game/store.js';
import { addFriendshipPoints, raiseFriendshipTo } from '../game/friendship.js';
import { VISITOR_BY_ID } from '../game/catalog.js';
import { createUI } from '../ui/ui.js';
import { tt } from '../ui/texts-ui.js';
import { createClock, msToNextDay } from './clock.js';
import { createSession } from './session.js';
import { TitleScene } from './title-scene.js';
import { OnboardingScene } from './onboarding-scene.js';
import { MainScene } from './main-scene.js';
import { MinigameScene } from './minigame-scene.js';
import { loadMinigames } from './minigames-registry.js';

const BACKUP_KEY = 'wazo.save.bak';
const CHEAT_OFFSET_KEY = 'wazo.cheat.offset';
const ONBOARDING_PHASES = ['egg', 'robe', 'name', 'nest'];

function randomSeed() {
  if (globalThis.crypto && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

export class GameApp {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} uiRoot
   * @param {{ cheats?: boolean }} [opts]
   */
  constructor(canvas, uiRoot, { cheats = false } = {}) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.cheats = cheats;
    this.scene = null;
    this.session = null;
    this.mainScene = null;
    this.pending = [];
    this.quiet = 0;
    this.tickAcc = 0;
    this.pendingConcert = null; // Grand Concert announced outside the main scene
    this.musicOn = false;
    this.photoBusy = false;
    let offset = 0;
    if (cheats) {
      try {
        offset = Number(localStorage.getItem(CHEAT_OFFSET_KEY)) || 0;
      } catch {
        offset = 0;
      }
    }
    this.clock = createClock(() => Date.now(), offset);
    // v1.2 debug: date of the season rendering only (never saved), `?cheats=1&season=…`
    this.seasonOverride = null;
    if (cheats) {
      const forced = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('season');
      if (forced && parseSeasonDate(forced)) this.seasonOverride = forced;
    }
  }

  /** SeasonState of the game day (or of the forced debug date). */
  natureNow() {
    return seasonState(this.clock.now(), { date: this.seasonOverride });
  }

  // -- boot -------------------------------------------------------------------

  async boot() {
    this.installResizeGuard();
    this.screen = createScreen(this.canvas, { ui: this.uiRoot });
    this.ui = createUI(this.uiRoot, this);
    this.screen.onResize(() => this.updateSafeAreas());
    this.updateSafeAreas();
    this.ui.showLoading();
    clear(this.screen.ctx, '#2e1d26');
    await Promise.all([loadAssets(SPRITES, { base: './assets/' }), loadWear('./assets/')]);
    configureSeasonal({ keyColors: SEASON_KEY_COLORS, layers: SEASON_LAYERS, layerOrder: SEASON_LAYER_ORDER, regions: seasonRegions(DECORS) });
    audio.autoUnlock(window);

    this.gestures = createGestures(this.canvas, this.screen, TUNING.input, {
      rubTarget: (x, y) => !!(this.scene && this.scene.rubTarget && this.scene.rubTarget(x, y)),
    });
    this.gestures.on((evt) => {
      if (this.scene && this.scene.pointer) this.scene.pointer(evt);
    });
    this.loop = startLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
      onResume: () => {
        if (this.session) this.session.tick();
      },
    });
    const onHide = () => {
      if (this.session) this.session.save();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onHide();
    });
    window.addEventListener('pagehide', onHide);
    // Two tabs: the 'storage' event only fires in the OTHER tabs. The first tab
    // that sees someone else write the save stops writing (no lost progress) and
    // offers to reload, which resumes from the newest save.
    window.addEventListener('storage', (e) => {
      if (e.key !== SAVE_KEY || !this.session || this.elsewhere) return;
      this.elsewhere = true;
      this.session.freeze();
      this.loop.pause();
      this.ui.showElsewhere({ onReload: () => location.reload() });
    });
    loadMinigames();

    const raw = readSave();
    if (raw != null && raw !== '') {
      let loaded = null;
      try {
        loaded = loadGame(raw, this.clock.now());
      } catch (err) {
        this.onSaveError(err, raw);
        return;
      }
      this.startSession(loaded.state);
      this.session.save(); // the catch-up (reunion gift, new day) is now stored
      this.pending = loaded.events;
    }
    this.ui.hideScreen();
    if (this.cheats) this.installCheats();
    this.prepareSeasons();
    this.showTitle();
  }

  /**
   * v1.2: the version of the day of the decor shown first is painted now (≤ 120 ms), the
   * other decors and foregrounds in background tasks (Walk thumbnails, decor changes).
   */
  prepareSeasons() {
    const nature = this.natureNow();
    const first = this.session && this.session.state.phase === 'play' ? this.session.state.decor : 'bg.orchard';
    const firstDef = DECORS.find((d) => d.id === first) || DECORS[0];
    getSeasonalSprite(firstDef.id, nature);
    const rest = [firstDef.fg, ...DECORS.filter((d) => d.id !== firstDef.id).flatMap((d) => [d.id, d.fg])];
    prepareSeasonal(rest, nature);
    this.updateSeasonBadge();
  }

  /** Debug badge « Saison forcée : 15/01 » while a season date is forced. */
  updateSeasonBadge() {
    let el = document.getElementById('season-badge');
    if (!this.seasonOverride) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'season-badge';
      el.style.cssText = 'position:fixed;top:4px;left:4px;z-index:9999;padding:2px 6px;border-radius:4px;'
        + 'background:rgba(46,29,38,.75);color:#fff6e6;font:11px/1.3 system-ui,sans-serif;pointer-events:none';
      document.body.append(el);
    }
    el.textContent = `Saison forcée : ${seasonLabel(this.natureNow())}`;
  }

  /** Forces the season rendering date (null = real date) and refreshes the scene. */
  setSeasonOverride(date) {
    this.seasonOverride = date && parseSeasonDate(date) ? String(date) : null;
    this.updateSeasonBadge();
    if (this.scene && this.scene.refreshAmbience) this.scene.refreshAmbience(true);
    else if (this.scene) this.scene.nature = this.natureNow();
    return this.natureNow();
  }

  /** Mobile keyboard: no rescale while a text field is focused (renderer untouched). */
  installResizeGuard() {
    const guard = (e) => {
      if (this.ui && this.ui.typing) e.stopImmediatePropagation();
    };
    window.addEventListener('resize', guard);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', guard);
  }

  updateSafeAreas() {
    const r = this.screen.rect;
    const root = document.documentElement;
    root.style.setProperty('--ui-top', `${r.top}px`);
    root.style.setProperty('--ui-bottom', `${Math.max(0, window.innerHeight - r.top - r.height)}px`);
  }

  startSession(state) {
    this.session = createSession({ state, clock: this.clock });
    audio.setVolumes(state.settings || {});
    this.session.on((events) => this.onSessionEvents(events));
  }

  onSaveError(err, raw) {
    console.warn('Wazo: save unreadable', err);
    writeSave(raw, BACKUP_KEY); // never overwrite the main save here
    this.ui.showSaveError({
      message: err && err.message ? err.message : String(err),
      raw,
      onRetry: () => location.reload(),
      onRestart: () => {
        this.ui.hideScreen();
        this.newGame();
      },
    });
  }

  // -- scenes -----------------------------------------------------------------

  setScene(scene) {
    if (this.scene && this.scene.exit) this.scene.exit();
    if (this.gestures) this.gestures.cancel();
    this.scene = scene;
    if (scene instanceof MainScene) this.mainScene = scene;
    if (scene.enter) scene.enter();
  }

  showTitle() {
    this.setScene(new TitleScene(this, {
      hasGame: !!this.session,
      onStart: () => {
        this.ui.closeDrawer();
        if (this.session) this.enterGame();
        else this.newGame();
      },
      onOptions: () => this.ui.toggleDrawer('options'),
    }));
  }

  newGame() {
    const state = createGame({ now: this.clock.now(), seed: randomSeed() });
    if (this.session) {
      this.session.freeze();
      this.session.state = state;
      this.session = null;
    }
    this.startSession(state);
    this.session.save();
    this.pending = [];
    this.mainScene = null;
    this.ui.prefs.reset();
    this.setScene(new OnboardingScene(this));
  }

  enterGame() {
    const phase = this.session.state.phase;
    if (ONBOARDING_PHASES.includes(phase)) {
      this.setScene(new OnboardingScene(this));
    } else if (phase === 'tutorial') {
      this.setScene(new MainScene(this, { tutorial: true }));
    } else {
      this.setScene(new MainScene(this));
      this.flushPending();
    }
  }

  flushPending() {
    const events = this.pending;
    this.pending = [];
    if (events.length) setTimeout(() => this.session.dispatch(events), 700);
  }

  /** End of the first session (trust popup closed). */
  onboardingFinished() {
    requestPersist();
  }

  /** @param {string} id @param {'normal'|'hard'} [mode] Défi = 'hard' */
  startMinigame(id, mode = 'normal') {
    loadMinigames().then((reg) => {
      const game = reg[id];
      if (!game) {
        this.ui.toast(this.ui.text('play.soonText'));
        return;
      }
      const main = this.mainScene;
      this.ui.closeDrawer();
      this.setScene(new MinigameScene(this, {
        id,
        mode,
        game,
        onExit: () => this.setScene(main || new MainScene(this)),
      }));
    });
  }

  /**
   * Music box (GDD §4.13): generative music while it is owned and its volume > 0;
   * cut at night (22 h - 7 h) and during the Grand Concert (`night` true).
   */
  refreshMusic(night = false, off = false) {
    const st = this.session && this.session.state;
    const A = TUNING.audio;
    const want = !off && !!st && st.phase === 'play' && !!getProps(st).musicbox && (st.settings.music ?? A.music) > 0 && !(night && A.musicNightOff);
    if (want === this.musicOn) return;
    this.musicOn = want;
    if (!want) {
      audio.music(null);
      return;
    }
    audio.music({
      f0: getVoice(st).f0,
      noteMs: A.musicNoteMs,
      phraseNotes: A.musicPhraseNotes,
      restSec: A.musicRestSec,
      pitchDiv: A.musicPitchDiv,
    });
  }

  // -- actions ------------------------------------------------------------------

  /** Player action through the logic (events dispatched to scene + UI). */
  act(action) {
    if (!this.session) return [];
    return this.session.act(action);
  }

  /** Call a scene method if the current scene has it (UI -> scene). */
  do(method, ...args) {
    const s = this.scene;
    if (s && typeof s[method] === 'function') return s[method](...args);
    return undefined;
  }

  /** Run fn with the UI feedback muted (the scene still gets the events). */
  quietly(fn) {
    this.quiet += 1;
    try {
      return fn();
    } finally {
      this.quiet -= 1;
    }
  }

  onSessionEvents(events) {
    // Day 90 reached outside the main scene (mini-game, title): the concert waits for it.
    if (!(this.scene instanceof MainScene)) {
      const concert = events.find((e) => e.type === 'concert');
      if (concert) this.pendingConcert = concert;
    }
    if (this.scene && this.scene.onEvents) {
      try {
        this.scene.onEvents(events);
      } catch (err) {
        console.error(err);
      }
    }
    const phase = this.session.state.phase;
    if (this.quiet > 0 || ONBOARDING_PHASES.includes(phase)) this.ui.refresh();
    else this.ui.onEvents(events);
  }

  previewVolume(key, value) {
    audio.setVolumes({ [key]: value });
  }

  /** Options > Import: replaces the game only if the text is valid. */
  importSave(text) {
    let loaded;
    try {
      loaded = loadGame(text, this.clock.now());
    } catch (err) {
      return { ok: false, message: err && err.message ? err.message : String(err) };
    }
    const prev = serialize(this.session.state);
    writeSave(prev, BACKUP_KEY);
    this.session.state = loaded.state;
    this.session.save();
    audio.setVolumes(loaded.state.settings || {});
    this.pending = loaded.events.filter((e) => e.type !== 'welcome');
    this.mainScene = null;
    this.ui.closeDrawer();
    this.enterGame();
    this.ui.toast(tt('options.importDone', {}, this.session.state));
    return { ok: true };
  }

  /** Options > Restart (after the double confirmation). The old game is kept as backup. */
  resetGame() {
    if (this.session) writeSave(serialize(this.session.state), BACKUP_KEY);
    this.ui.closeDrawer();
    this.newGame();
  }

  // -- loop ---------------------------------------------------------------------

  update(dt) {
    if (this.scene) this.scene.update(dt);
    if (this.session) {
      this.tickAcc += dt;
      if (this.tickAcc >= TUNING.needs.tickSec * 1000) {
        this.tickAcc = 0;
        this.session.tick();
      }
    }
  }

  render() {
    this.screen.drawFrame((ctx) => {
      if (this.scene) this.scene.render(ctx);
      else clear(ctx, '#2e1d26');
    });
  }

  // -- QA cheats (?cheats=1) -------------------------------------------------------

  installCheats() {
    const app = this;
    const ensure = () => {
      if (!app.session) throw new Error('Pas de partie en cours');
      return app.session;
    };
    const ctxOf = (s) => ({ state: s.state, now: s.now(), events: [] });
    const saveOffset = () => {
      try {
        localStorage.setItem(CHEAT_OFFSET_KEY, String(app.clock.offset));
      } catch {
        /* ignore */
      }
    };
    const cheats = {
      /** Add (or remove) seeds. */
      seeds(n = 100) {
        const s = ensure();
        s.state.seeds = Math.max(0, Math.floor(s.state.seeds + Number(n)));
        s.save();
        app.ui.refresh();
        return s.state.seeds;
      },
      /** Friendship points outside daily caps (level-ups, letters...). */
      friendship(n = 50) {
        const s = ensure();
        const ctx = ctxOf(s);
        addFriendshipPoints(ctx, Number(n), 'cheat');
        s.save();
        s.dispatch(ctx.events);
        return s.state.friendship;
      },
      /** Move the scene clock forward (hours), then tick. */
      advance(hours = 1) {
        const s = ensure();
        app.clock.advance(Number(hours) * 3600 * 1000);
        saveOffset();
        s.tick();
        if (app.scene && app.scene.refreshAmbience) app.scene.refreshAmbience(true);
        return new Date(s.now()).toString();
      },
      /** Jump to one minute after the next 4 h rollover. */
      newDay() {
        const s = ensure();
        return cheats.advance(msToNextDay(s.now()) / 3600000);
      },
      /** Reset the clock offset. */
      resetClock() {
        app.clock.offset = 0;
        saveOffset();
        if (app.session) app.session.tick();
        return new Date(app.clock.now()).toString();
      },
      /** A visitor right now in the main scene ('robin' or 'visitor.robin'). */
      visitor(id = 'visitor.robin') {
        const full = String(id).startsWith('visitor.') ? String(id) : `visitor.${id}`;
        if (!VISITOR_BY_ID.has(full)) return `inconnu : ${full}`;
        return app.do('forceVisitor', full) ? full : 'scène principale requise';
      },
      /**
       * Last level (20), 5000 seeds, every color / accessory / decor / perch, every special
       * object (music box, the 3 birdhouse steps) and supplies (bubble baths, feasts, seed packets).
       */
      unlockAll() {
        const s = ensure();
        const st = s.state;
        const ctx = ctxOf(s);
        raiseFriendshipTo(ctx, TUNING.friendship.levels[TUNING.friendship.levels.length - 1], 'cheat');
        st.seeds += 5000;
        for (const c of COLORS) if (!st.owned.colors.includes(c.id)) st.owned.colors.push(c.id);
        for (const a of ACCESSORIES) if (!st.owned.acc.includes(a.id)) st.owned.acc.push(a.id);
        for (const d of DECORS) if (!st.owned.decors.includes(d.id)) st.owned.decors.push(d.id);
        for (const p of PERCHES) if (!st.owned.perches.includes(p.id)) st.owned.perches.push(p.id);
        st.owned.feeder = true;
        st.owned.specials = st.owned.specials || [];
        for (const sp of SPECIALS) if (!st.owned.specials.includes(sp.id)) st.owned.specials.push(sp.id);
        st.supplies = st.supplies || {};
        for (const sup of SUPPLIES) st.supplies[sup.id] = Math.max(st.supplies[sup.id] || 0, 10);
        s.save();
        app.quietly(() => s.dispatch(ctx.events));
        app.ui.toast('Cheat : tout est débloqué');
        return 'ok';
      },
      /** v1.3: level 20 and the next visit of the partner right now (3 calls: it settles). */
      partner() {
        const s = ensure();
        const top = TUNING.friendship.levels[TUNING.friendship.levels.length - 1];
        s.state.friendship = Math.max(s.state.friendship, top);
        s.state.partner.lastDay = null;
        const life = app.scene && app.scene.partner;
        if (!life) return 'scène principale requise';
        if (life.visit) life.endVisit();
        if (life.actor) return 'déjà là';
        life.startVisit();
        return `visite ${s.state.partner.stage}`;
      },
      /** The raw save text. */
      save() {
        return serialize(ensure().state);
      },
      /**
       * v1.2: forces the date of the season rendering only ('01-15', '2027-01-15', 'winter'…;
       * null = real date). Never saved; clock, visitors and events unchanged.
       */
      season(date = null) {
        const n = app.setSeasonOverride(date);
        return `${seasonLabel(n)} (${n.season})${n.forced ? ' forcée' : ''}`;
      },
      /** Scrolls the year from the date shown, `daysPerSec` days a second; seasonTour(0) stops (keeps the date). */
      seasonTour(daysPerSec = 6) {
        if (app.seasonTourTimer) clearInterval(app.seasonTourTimer);
        app.seasonTourTimer = null;
        const rate = Number(daysPerSec);
        if (!(rate > 0)) return seasonLabel(app.natureNow());
        app.seasonTourTimer = setInterval(() => {
          app.setSeasonOverride(doyToMmdd(Math.floor(app.natureNow().doy) + 1));
        }, Math.max(16, 1000 / rate));
        return `tour : ${rate} jour(s) / s`;
      },
    };
    window.wazo = Object.assign(window.wazo || {}, { cheats, app });
    console.info('Wazo cheats: window.wazo.cheats', Object.keys(cheats));
  }
}
