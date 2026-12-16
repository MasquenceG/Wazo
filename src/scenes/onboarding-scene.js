// Wazo — first session, GDD §2 steps 2-6: prologue, warming the egg (heart that
// fills), hatching, robe, name (+ il/elle), nest back in the apple tree.
// Steps 7-10 (feed, pet, whistle, trust) run in MainScene with `tutorial: true`.

import { TUNING } from '../data/tuning.js';
import { ROBES } from '../data/colors.js';
import { getSprite } from '../core/assets.js';
import { Animator } from '../core/animator.js';
import { audio } from '../core/audio.js';
import { getBird, getVoice, getPeriod, snowCapLevel } from '../game/store.js';
import { paletteToRamps } from '../game/catalog.js';
import { BirdActor, anim, call, fly } from './bird-actor.js';
import { Particles } from './particles.js';
import { drawDecor, drawForeground, drawPerch, drawNest, drawTint, drawAt, decorDef, W } from './world.js';
import { drawHand, drawWarmHeart } from './mini-art.js';
import { MainScene } from './main-scene.js';
import { tt } from '../ui/texts-ui.js';

const EGG = { x: 92, y: 274 };
const NEST_GROUND = { x: 58, y: 290 };
const SNAP_PX = 26;

export class OnboardingScene {
  constructor(app) {
    this.app = app;
    this.session = app.session;
    this.time = 0;
    this.stepTime = 0;
    this.timers = [];
    this.particles = new Particles();
    this.decorId = 'bg.orchard';
    this.decor = decorDef(this.decorId);
    this.particles.groundY = this.decor.points.ground.y;
    this.egg = { anim: new Animator(getSprite('egg')).play('idle'), visible: true, wobble: false };
    this.nest = { x: NEST_GROUND.x, y: NEST_GROUND.y, placed: false, dragging: false, ox: 0, oy: 0 };
    this.hold = { active: false, ms: 0 };
    this.fade = 1;
    this.bird = null;
    this.step = null;
    this.nature = app.natureNow(); // v1.2: the Verger of the day
  }

  get state() {
    return this.session.state;
  }

  enter() {
    const ui = this.app.ui;
    ui.showHud(false);
    ui.closeDrawer();
    audio.ambience('orchard', { night: getPeriod(this.session.now()) === 'night', season: this.nature.season });
    const phase = this.state.phase;
    if (phase === 'egg') {
      this.goto('prologue');
    } else {
      this.fade = 0;
      this.makeBird(EGG.x);
      this.egg.visible = false;
      this.goto(phase === 'robe' ? 'robe' : phase === 'name' ? 'name' : 'nest');
    }
  }

  exit() {
    this.app.ui.banner(null);
    this.app.ui.hidePanel();
  }

  later(ms, fn) {
    this.timers.push({ at: this.time + ms, fn });
  }

  /** v1.2: the egg fell into the snow when there is snow on the ground (GDD §4.9). */
  prologueKey() {
    return this.nature.p.snow >= TUNING.season.prologueSnow ? 'onboarding.prologueSnow' : 'onboarding.prologue';
  }

  makeBird(x) {
    const look = getBird(this.state);
    this.bird = new BirdActor({ ramps: look.ramps, equip: look.equip, f0: getVoice(this.state).f0 });
    this.bird.x = x;
    this.bird.y = EGG.y;
    this.bird.where = 'ground';
  }

  goto(step) {
    this.step = step;
    this.stepTime = 0;
    const ui = this.app.ui;
    const st = this.state;
    switch (step) {
      case 'prologue':
        this.later(700, () => this.step === 'prologue' && ui.banner(tt(this.prologueKey(), { variant: 0 }, st)));
        this.later(4300, () => this.step === 'prologue' && ui.banner(tt(this.prologueKey(), { variant: 1 }, st)));
        this.later(7800, () => this.step === 'prologue' && this.goto('warm'));
        break;
      case 'warm':
        this.fade = 0;
        ui.banner(tt('onboarding.warm', {}, st));
        break;
      case 'robe': {
        ui.banner(null);
        const current = ROBES.findIndex((r) => r.id === st.bird.robe);
        ui.showRobePanel({
          index: Math.max(0, current),
          onPreview: (robe) => {
            this.bird.setLook(paletteToRamps(robe.palette));
            this.bird.queue(anim('blink'));
          },
          onConfirm: (robe) => {
            audio.sfx('click');
            this.session.act({ type: 'chooseRobe', robe: robe.id });
            ui.hidePanel();
            this.bird.queue(anim('happy', () => audio.voice('piou', this.bird.f0)));
            this.later(700, () => this.goto('name'));
          },
        });
        break;
      }
      case 'name':
        ui.banner(null);
        ui.showNamePanel({
          onSubmit: (name, pronoun) => this.submitName(name, pronoun),
        });
        break;
      case 'nest':
        ui.hidePanel();
        ui.banner(tt('onboarding.nest', {}, st));
        this.later(2600, () => this.step === 'nest' && !this.nest.placed && ui.banner(tt('onboarding.nestHint', {}, st)));
        break;
      default:
        break;
    }
  }

  submitName(name, pronoun) {
    const events = this.session.act({ type: 'setName', name, pronoun });
    const refused = events.find((e) => e.type === 'refused');
    if (refused) return refused.text || tt('names.invalid', {}, this.state);
    const named = events.find((e) => e.type === 'named');
    const ui = this.app.ui;
    ui.hidePanel();
    const b = this.bird;
    b.setVoice(named ? named.voice.f0 : getVoice(this.state).f0);
    ui.banner(named ? named.text : '');
    b.queue(
      call(() => audio.voice('piou', b.f0)),
      anim('blink'),
      call(() => {
        audio.melody([[0, 160], [2, 160], [4, 320]], b.f0);
        this.particles.emit('note', b.head().x, b.head().y, 3);
      }),
      anim('sing'),
      anim('happy'),
    );
    this.later(2600, () => this.goto('nest'));
    return null;
  }

  // -- input ----------------------------------------------------------------

  rubTarget() {
    return false;
  }

  hitEgg(x, y) {
    return Math.abs(x - EGG.x) <= 18 && y >= EGG.y - 28 && y <= EGG.y + 8;
  }

  hitNest(x, y) {
    return Math.abs(x - this.nest.x) <= 20 && y >= this.nest.y - 26 && y <= this.nest.y + 8;
  }

  pointer(evt) {
    const { type, x, y } = evt;
    if (this.step === 'prologue') {
      if (type === 'tap') {
        if (this.stepTime < 3800) {
          this.timers = [];
          this.fade = 0;
          this.app.ui.banner(tt(this.prologueKey(), { variant: 1 }, this.state));
          this.stepTime = 3800;
          this.later(2600, () => this.step === 'prologue' && this.goto('warm'));
        } else {
          this.timers = [];
          this.goto('warm');
        }
      }
      return;
    }
    if (this.step === 'warm') {
      if (type === 'press' && this.hitEgg(x, y)) {
        this.hold.active = true;
        audio.unlock();
      } else if ((type === 'drag' || type === 'dragstart') && this.hold.active && !this.hitEgg(x, y)) {
        this.stopHold();
      } else if (type === 'release') {
        this.stopHold();
      }
      return;
    }
    if (this.step === 'nest' && !this.nest.placed) {
      if (type === 'press' && this.hitNest(x, y)) {
        this.nest.dragging = true;
        this.nest.ox = this.nest.x - x;
        this.nest.oy = this.nest.y - y;
        audio.sfx('pop');
      } else if ((type === 'drag' || type === 'dragstart') && this.nest.dragging) {
        this.nest.x = Math.max(16, Math.min(164, x + this.nest.ox));
        this.nest.y = Math.max(40, Math.min(300, y + this.nest.oy));
      } else if (type === 'release' && this.nest.dragging) {
        this.nest.dragging = false;
        this.dropNest();
      }
    }
  }

  stopHold() {
    if (!this.hold.active) return;
    this.hold.active = false;
    const ms = TUNING.onboarding.hatchHoldSec * 1000;
    if (this.hold.ms > ms * 0.15 && this.hold.ms < ms) this.app.ui.banner(tt('onboarding.warmMore', {}, this.state));
  }

  dropNest() {
    const fork = this.decor.points.nest;
    if (Math.hypot(this.nest.x - fork.x, this.nest.y - fork.y) <= SNAP_PX) {
      this.nest.placed = true;
      this.nest.x = fork.x;
      this.nest.y = fork.y;
      audio.sfx('buy');
      this.particles.emit('sparkle', fork.x, fork.y - 10, 4);
      this.session.act({ type: 'placeNest' });
      const ui = this.app.ui;
      ui.banner(tt('onboarding.nestDone', {}, this.state));
      const b = this.bird;
      this.later(900, () => {
        b.queue(fly(() => this.decor.points.perch, 'perch'), anim('happy', () => audio.voice('piou', b.f0)));
      });
      this.later(3600, () => this.app.setScene(new MainScene(this.app, { tutorial: true })));
    } else {
      // falls back to the foot of the tree
      this.nestFall = { x0: this.nest.x, y0: this.nest.y, t: 0 };
      audio.sfx('error');
    }
  }

  // -- update / render --------------------------------------------------------

  update(dt) {
    this.time += dt;
    this.stepTime += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) {
      if (this.timers[i].at <= this.time) this.timers.splice(i, 1)[0].fn();
    }
    if (this.step === 'prologue') this.fade = Math.max(0, 1 - this.stepTime / 1500);
    this.egg.anim.update(dt);
    if (this.step === 'warm') this.updateWarm(dt);
    if (this.nestFall) {
      const f = this.nestFall;
      f.t += dt;
      const k = Math.min(1, f.t / 500);
      this.nest.x = f.x0 + (NEST_GROUND.x - f.x0) * k;
      this.nest.y = f.y0 + (NEST_GROUND.y - f.y0) * k * k;
      if (k >= 1) this.nestFall = null;
    }
    if (this.bird) this.bird.update(dt);
    this.particles.update(dt);
  }

  updateWarm(dt) {
    const need = TUNING.onboarding.hatchHoldSec * 1000;
    const egg = this.egg;
    if (this.hold.active && !this.hatching) {
      this.hold.ms = Math.min(need, this.hold.ms + dt);
      if (!egg.wobble) {
        egg.wobble = true;
        egg.anim.play('wobble');
      }
      if (Math.random() < dt / 500) this.particles.emit('heart', EGG.x + (Math.random() - 0.5) * 30, EGG.y - 26);
      if (this.hold.ms >= need) this.startHatch();
    } else if (egg.wobble && !this.hatching) {
      egg.wobble = false;
      egg.anim.play('idle');
    }
  }

  startHatch() {
    this.hatching = true;
    this.hold.active = false;
    this.app.ui.banner(null);
    const egg = this.egg;
    audio.sfx('pop');
    egg.anim.play('crack', {
      loop: false,
      onEnd: () => {
        audio.sfx('pop');
        egg.anim.play('hatch', {
          loop: false,
          onEnd: () => {
            this.session.act({ type: 'hatch' });
            this.egg.visible = false;
            this.makeBird(EGG.x);
            this.particles.emit('sparkle', EGG.x, EGG.y - 12, 5);
            this.particles.emit('heart', EGG.x, EGG.y - 30, 4);
            const b = this.bird;
            b.queue(anim('blink'), call(() => audio.voice('piou', b.f0)), anim('happy'), anim('blink'));
            this.app.ui.banner(tt('onboarding.hatched', {}, this.state));
            this.later(2400, () => this.goto('robe'));
          },
        });
      },
    });
  }

  render(ctx) {
    const cap = snowCapLevel(this.nature.p.snow);
    drawDecor(ctx, this.decorId, this.nature);
    drawPerch(ctx, this.decorId, 'perch.branch', 0, cap);
    if (this.nest.placed) drawNest(ctx, this.decorId, false, this.time, null, cap);
    if (this.step === 'warm' || this.hatching) {
      const need = TUNING.onboarding.hatchHoldSec * 1000;
      const fadeOut = this.egg.visible ? 1 : 0;
      if (fadeOut) drawWarmHeart(ctx, EGG.x, EGG.y - 13, this.hold.ms / need, this.hold.active || this.hold.ms > 0 ? 1 : 0.7);
    }
    if (this.egg.visible) drawAt(ctx, getSprite('egg'), this.egg.anim.frame, EGG.x, EGG.y);
    if (this.bird) this.bird.render(ctx);
    drawForeground(ctx, this.decorId, this.nature);
    // the fallen nest stays in front of the grass so that it can be seen and grabbed
    if (!this.nest.placed) {
      if (this.nest.dragging || this.nestFall) drawAt(ctx, getSprite('prop.nest'), 0, this.nest.x, this.nest.y);
      else this.drawOverturnedNest(ctx);
    }
    this.particles.render(ctx, 'world');
    const period = getPeriod(this.session.now());
    drawTint(ctx, TUNING.time.tint[period]);
    this.renderHand(ctx);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(29, 20, 24, ${this.fade})`;
      ctx.fillRect(0, 0, W, 320);
    }
  }

  drawOverturnedNest(ctx) {
    const s = getSprite('prop.nest');
    const o = s.origin || { x: 16, y: 21 };
    const x = Math.round(this.nest.x) - o.x;
    const y = Math.round(this.nest.y) - (s.frameH - o.y) - 2;
    if (!s.image) return;
    ctx.save();
    ctx.translate(x, y + s.frameH);
    ctx.scale(1, -1);
    ctx.drawImage(s.image, 0, 0, s.frameW, s.frameH, 0, 0, s.frameW, s.frameH);
    ctx.restore();
  }

  renderHand(ctx) {
    const t = this.stepTime;
    if (this.step === 'warm' && !this.hold.active && !this.hatching && t > 900) {
      drawHand(ctx, EGG.x + 2, EGG.y - 8 + (Math.floor(t / 450) % 2) * 2, 0.9);
    } else if (this.step === 'nest' && !this.nest.placed && !this.nest.dragging && !this.nestFall && t > 1200) {
      const fork = this.decor.points.nest;
      const k = (t % 2600) / 1900;
      if (k > 1) return;
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
      const x0 = NEST_GROUND.x;
      const y0 = NEST_GROUND.y - 8;
      drawHand(ctx, x0 + (fork.x - x0) * e, y0 + (fork.y - 8 - y0) * e, 0.85);
    }
  }
}
