// Wazo — title screen (GDD §5 E1): current decor at dawn, the bird on its perch
// if a game exists, HTML logo and buttons (Continuer / Commencer, Options).

import { TUNING } from '../data/tuning.js';
import { getBird, getVoice, snowCapLevel, windowWarmAlpha } from '../game/store.js';
import { BirdActor, anim } from './bird-actor.js';
import { drawDecor, drawForeground, drawPerch, drawNest, drawTint, decorDef } from './world.js';

export class TitleScene {
  /**
   * @param {object} app
   * @param {{ hasGame: boolean, onStart: () => void, onOptions: () => void }} opts
   */
  constructor(app, { hasGame, onStart, onOptions }) {
    this.app = app;
    this.opts = { hasGame, onStart, onOptions };
    this.time = 0;
    const state = app.session && app.session.state;
    this.played = !!(state && state.phase === 'play');
    this.decorId = this.played ? state.decor : 'bg.orchard';
    this.perchId = this.played ? state.perch : 'perch.branch';
    this.bird = null;
    if (this.played) {
      const look = getBird(state);
      this.bird = new BirdActor({ ramps: look.ramps, equip: look.equip, f0: getVoice(state).f0 });
      const p = decorDef(this.decorId).points.perch;
      this.bird.x = p.x;
      this.bird.y = p.y;
      this.bird.where = 'perch';
    }
    this.idle = 2500;
    this.nature = app.natureNow();
  }

  enter() {
    const ui = this.app.ui;
    ui.showHud(false);
    ui.showTitle({
      hasGame: this.opts.hasGame,
      onStart: this.opts.onStart,
      onOptions: this.opts.onOptions,
    });
  }

  exit() {
    this.app.ui.hideTitle();
  }

  pointer() {}

  rubTarget() {
    return false;
  }

  update(dt) {
    this.time += dt;
    if (!this.bird) return;
    this.bird.update(dt);
    this.idle -= dt;
    if (this.idle <= 0 && !this.bird.busy) {
      this.idle = 2500 + Math.random() * 3000;
      const r = Math.random();
      if (r < 0.5) this.bird.queue(anim('blink'));
      else if (r < 0.75) this.bird.queue(anim('preen'));
      else this.bird.flip = !this.bird.flip;
    }
  }

  render(ctx) {
    // v1.2: the decor of the day (season computed when the screen opens)
    const n = this.nature;
    const cap = snowCapLevel(n.p.snow);
    const warm = decorDef(this.decorId).indoor ? windowWarmAlpha(n) : 0;
    drawDecor(ctx, this.decorId, n, warm);
    if (this.played) drawNest(ctx, this.decorId, false, this.time, null, cap);
    drawPerch(ctx, this.decorId, this.perchId, this.time, cap);
    if (this.bird) this.bird.render(ctx);
    drawForeground(ctx, this.decorId, n, warm);
    drawTint(ctx, TUNING.time.tint.dawn);
  }
}
