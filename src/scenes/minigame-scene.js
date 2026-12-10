// Wazo — mini-game host (ARCHITECTURE.md, Contract 3; GDD §4.4, §5 E7).
// Background = current decor darkened by 25 %, HTML HUD, pause (Reprendre /
// Quitter), result screen (score, record, seeds, "fatigue un peu", Rejouer / Retour).
// Rewards are computed only by src/game/ (action minigameEnd).

import { TUNING } from '../data/tuning.js';
import { getSprite, getRecolored } from '../core/assets.js';
import { audio } from '../core/audio.js';
import { getBird, getVoice } from '../game/store.js';
import { drawDecor, drawBird, darken, W, H } from './world.js';

export class MinigameScene {
  /**
   * @param {object} app
   * @param {{ id: string, game: { create(host): object }, onExit: () => void }} opts
   */
  constructor(app, { id, game, onExit }) {
    this.app = app;
    this.id = id;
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
    return {
      id: this.id,
      width: W,
      height: H,
      drawBackground(ctx) {
        drawDecor(ctx, scene.state.decor);
        darken(ctx, TUNING.minigame.backgroundDarken);
      },
      bird: { sprite, equip: { ...look.equip }, voiceF0: getVoice(this.state).f0, name: look.name, pronoun: look.pronoun },
      drawBird(ctx, footX, footY, frame, { flip = false, shadow = true } = {}) {
        drawBird(ctx, sprite, frame, footX, footY, { flip, equip: look.equip, shadow });
      },
      sprites: { getSprite, getRecolored },
      audio,
      tuning: TUNING,
      rand: Math.random,
      state: this.state,
      setHud({ left = '', right = '', message = '' } = {}) {
        scene.app.ui.minigame.setHud(left, right, message);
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
      this.app.quietly(() => this.app.session.act({ type: 'minigameEnd', game: this.id, result: { completed: false, score: 0, rounds: 0, found: 0 } }));
      this.app.ui.toast(this.app.ui.text('minigames.abandoned'));
    }
    this.onExit();
  }

  finish(result) {
    if (this.ended) return;
    this.ended = true;
    const events = this.app.session.act({ type: 'minigameEnd', game: this.id, result });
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
      drawDecor(ctx, this.state.decor);
      darken(ctx, TUNING.minigame.backgroundDarken);
    }
  }
}
