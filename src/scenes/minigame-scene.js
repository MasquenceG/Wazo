// Wazo — mini-game host (ARCHITECTURE.md, Contract 3; GDD §4.4, §5 E7).
// Background = current decor darkened by 25 %, HTML HUD, pause (Reprendre /
// Quitter), result screen (score, record, seeds, "fatigue un peu", Rejouer / Retour).
// Rewards are computed only by src/game/ (action minigameEnd).

import { TUNING } from '../data/tuning.js';
import { FOODS } from '../data/items.js';
import { getSprite, getRecolored } from '../core/assets.js';
import { snowCapped } from '../core/seasonal.js';
import { audio } from '../core/audio.js';
import { getBird, getVoice, weeklyEffect, snowCapLevel, windowWarmAlpha } from '../game/store.js';
import { VISITOR_BY_ID, MINIGAME_BY_ID } from '../game/catalog.js';
import { localSnow } from '../game/climate.js';
import { drawDecor, drawBird, darken, decorDef, W, H } from './world.js';

/**
 * What the pairs game may show (Contract 3 host.collection): species observed (first met
 * first), treasures owned, foods (owned first, then the free / known ones). Pure.
 */
export function minigameCollection(state) {
  const species = Object.entries(state.carnet || {})
    .filter(([id]) => VISITOR_BY_ID.has(id))
    .sort(([, a], [, b]) => (a.firstSeen || 0) - (b.firstSeen || 0))
    .map(([id]) => id);
  const owned = FOODS.filter((f) => (state.foods || {})[f.id] > 0).map((f) => f.id);
  const foods = [...owned, ...FOODS.map((f) => f.id).filter((id) => !owned.includes(id))];
  return { species, treasures: (state.treasures || []).slice(), foods };
}

export class MinigameScene {
  /**
   * @param {object} app
   * @param {{ id: string, mode?: 'normal'|'hard', game: { create(host): object }, onExit: () => void }} opts
   */
  constructor(app, { id, mode = 'normal', game, onExit }) {
    this.app = app;
    this.id = id;
    const hasHard = !!(MINIGAME_BY_ID.get(id) || {}).hard; // v1.3 games: Normal only
    this.mode = hasHard && (mode === 'hard' || mode === 'challenge') ? 'hard' : 'normal';
    this.game = game;
    this.onExit = onExit;
    this.instance = null;
    this.paused = false;
    this.ended = false;
  }

  get state() {
    return this.app.session.state;
  }

  makeHost() {
    const scene = this;
    const look = getBird(this.state);
    const sprite = getRecolored('bird', look.ramps);
    // v1.2: the season of the day (background, snowy pots, winter snowflake), fixed for the game
    const season = this.app.natureNow();
    this.season = season;
    const snowCap = snowCapLevel(localSnow(season.p, decorDef(this.state.decor).climate));
    const indoor = !!decorDef(this.state.decor).indoor;
    return {
      id: this.id,
      // v1.1 (Contract 3): 'normal' | 'challenge' (Défi)
      mode: this.mode === 'hard' ? 'challenge' : 'normal',
      collection: minigameCollection(this.state),
      signature(speciesId) {
        const v = VISITOR_BY_ID.get(speciesId);
        return v ? v.signature : null;
      },
      weeklyEffect: weeklyEffect(this.state, this.app.session.now()),
      width: W,
      height: H,
      decor: this.state.decor, // current decor id (drawn by drawBackground; Cache-cache places its pots on it)
      season, // v1.2: SeasonState of the day (season.season: 'winter' → snowflakes in the berries game)
      snowCap: indoor ? 0 : snowCap, // snow cap level of the props (pots); none inside the Rebord
      drawBackground(ctx) {
        drawDecor(ctx, scene.state.decor, season, indoor ? windowWarmAlpha(season) : 0);
        darken(ctx, TUNING.minigame.backgroundDarken);
      },
      bird: { sprite, equip: { ...look.equip }, voiceF0: getVoice(this.state).f0, name: look.name, pronoun: look.pronoun },
      drawBird(ctx, footX, footY, frame, { flip = false, shadow = true } = {}) {
        drawBird(ctx, sprite, frame, footX, footY, { flip, equip: look.equip, shadow });
      },
      sprites: { getSprite, getRecolored, snowCapped },
      audio,
      tuning: TUNING,
      rand: Math.random,
      state: this.state,
      setHud({ left = '', right = '', message = '' } = {}) {
        scene.app.ui.minigame.setHud(left, right, message);
      },
      // v1.3: HTML choices / buttons under the HUD (src/ui/minigame-panel.js), null = none
      setPanel(spec) {
        scene.app.ui.minigame.setPanel(spec);
      },
      // v1.3: short vibration, if the player's setting allows it
      vibrate(ms) {
        if (scene.state.settings.vibrate) audio.vibrate(ms);
      },
      end(result = {}) {
        scene.finish(result);
      },
    };
  }

  start() {
    this.ended = false;
    this.paused = false;
    this.app.ui.minigame.show({
      onPause: () => this.pause(),
      onResume: () => this.resume(),
      onQuit: () => this.quit(),
    });
    try {
      this.instance = this.game.create(this.makeHost());
    } catch (err) {
      console.error(err);
      this.instance = null;
      this.quit();
    }
  }

  enter() {
    this.app.ui.showHud(false);
    this.app.ui.closeDrawer();
    this.app.ui.banner(null);
    // music box: halved during mini-games (GDD §4.13)
    audio.setMusicDuck(TUNING.audio.musicMinigameMult ?? 0.5);
    this.start();
    this.onVisibility = () => {
      if (document.hidden) this.pause();
    };
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  exit() {
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.destroyInstance();
    this.app.ui.minigame.hide();
    audio.setMusicDuck(1);
  }

  destroyInstance() {
    if (!this.instance) return;
    try {
      this.instance.destroy();
    } catch (err) {
      console.error(err);
    }
    this.instance = null;
  }

  pause() {
    if (this.paused || this.ended || !this.instance) return;
    this.paused = true;
    try {
      this.instance.pause();
    } catch (err) {
      console.error(err);
    }
    this.app.ui.minigame.showPause();
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.app.ui.minigame.hidePause();
    try {
      this.instance.resume();
    } catch (err) {
      console.error(err);
    }
  }

  /** Abandon: no gain, no loss (destroy() never calls end(): the scene reports it). */
  quit() {
    const wasRunning = !this.ended && !!this.instance;
    this.ended = true;
    this.destroyInstance();
    if (wasRunning) {
      this.app.quietly(() => this.app.session.act({
        type: 'minigameEnd',
        game: this.id,
        mode: this.mode,
        result: { completed: false, score: 0, rounds: 0, found: 0, moves: 0 },
      }));
      this.app.ui.toast(this.app.ui.text('minigames.abandoned'));
    }
    this.onExit();
  }

  finish(result) {
    if (this.ended) return;
    this.ended = true;
    // result.moves (pairs) is kept as is: the logic computes the record and medals from it
    const events = this.app.session.act({ type: 'minigameEnd', game: this.id, mode: this.mode, result });
    const ev = events.find((e) => e.type === 'minigameResult');
    this.app.ui.minigame.showResult(ev || null, {
      onReplay: () => {
        this.destroyInstance();
        this.start();
      },
      onBack: () => {
        this.destroyInstance();
        this.onExit();
      },
    });
  }

  rubTarget() {
    return false;
  }

  pointer(evt) {
    if (this.paused || this.ended || !this.instance) return;
    this.instance.pointer(evt);
  }

  update(dt) {
    if (this.paused || !this.instance) return;
    this.instance.update(dt);
  }

  render(ctx) {
    if (this.instance) {
      this.instance.render(ctx);
    } else {
      drawDecor(ctx, this.state.decor, this.season || null);
      darken(ctx, TUNING.minigame.backgroundDarken);
    }
  }
}
