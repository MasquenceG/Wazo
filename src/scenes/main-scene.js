// Wazo — main scene (GDD §4.2, §4.7, §5 E4): decor, perch, nest, bath, feeder,
// the bird and its autonomous life, visitors, particles, day/night veil, need
// bubbles and every direct interaction. Also hosts the end of the onboarding
// (feed / pet / whistle tutorial, GDD §2 steps 7-10) with `tutorial: true`.

import { TUNING } from '../data/tuning.js';
import { getSprite } from '../core/assets.js';
import { audio } from '../core/audio.js';
import { drawSprite } from '../core/renderer.js';
import { getBird, getMood, getAmbience, getNeedBubble, pickVisitor, isUnlocked, getVoice, getFeeder } from '../game/store.js';
import { VISITOR_BY_ID, TRICK_BY_ID } from '../game/catalog.js';
import { BirdActor, anim, loopFor, call, face, fly, hopTo } from './bird-actor.js';
import { VisitorActor } from './visitor-actor.js';
import { Particles } from './particles.js';
import {
  drawDecor, drawForeground, drawPerch, drawNest, drawFeeder, drawTint, drawAt, decorDef, perchSway, tagFrame, W,
} from './world.js';
import { drawHand, drawRing, needIcon } from './mini-art.js';
import { tt } from '../ui/texts-ui.js';
import { minutesLeft } from '../ui/format.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GROUND_TAP_Y = 206; // taps below this line call the bird to the ground

export class MainScene {
  /**
   * @param {object} app
   * @param {{ tutorial?: boolean }} [opts]
   */
  constructor(app, { tutorial = false } = {}) {
    this.app = app;
    this.session = app.session;
    this.time = 0;
    this.timers = [];
    this.particles = new Particles();
    this.visitor = null;
    this.visitorCheck = (this.state.carnet['visitor.robin'] ? 20 : 12) * 1000;
    this.lastInteraction = 0;
    this.groundSince = 0;
    this.idleTimer = rnd(3000, 6000);
    this.trickRoll = 60000;
    this.bubble = { next: 6000, until: 0, need: null };
    this.emitAcc = 0;
    this.heartsAcc = 0;
    this.starTimer = rnd(4000, 9000);
    this.stars = [];
    this.rub = null;
    this.press = null;
    this.observe = null;
    this.cuddle = null;
    this.feather = null;
    this.bath = null;
    this.whistling = false;
    this.transition = null;
    this.reunionUntil = 0;
    this.tutorial = tutorial ? { step: 'feed', pets: 0, t: 0 } : null;
    this.feederEl = null;
    this.hintShown = false;
    this.setDecor(this.state.decor);
    const look = getBird(this.state);
    this.bird = new BirdActor({ ramps: look.ramps, equip: look.equip, f0: getVoice(this.state).f0 });
    this.placeOnPerch();
    this.refreshAmbience(true);
  }

  get state() {
    return this.session.state;
  }

  get now() {
    return this.session.now();
  }

  // -- lifecycle --------------------------------------------------------------

  enter() {
    const ui = this.app.ui;
    this.feederEl = ui.worldLabel('feeder-timer');
    if (this.tutorial) {
      ui.showHud(false);
      this.startTutorialStep('feed');
    } else {
      ui.showHud(true);
    }
    this.refreshAmbience(true);
  }

  exit() {
    if (this.feederEl) this.feederEl.remove();
    this.app.ui.banner(null);
    audio.ambience(null);
  }

  later(ms, fn) {
    this.timers.push({ at: this.time + ms, fn });
  }

  setDecor(id) {
    this.decorId = id;
    this.decor = decorDef(id);
    this.particles.groundY = this.decor.points.ground.y;
  }

  perchPoint() {
    return this.decor.points.perch;
  }

  groundY() {
    return this.decor.points.ground.y;
  }

  clampGroundX(x) {
    const g = this.decor.points.ground;
    return clamp(Math.round(x), g.xMin, g.xMax);
  }

  placeOnPerch() {
    const p = this.perchPoint();
    this.bird.interrupt();
    this.bird.x = p.x;
    this.bird.y = p.y;
    this.bird.where = 'perch';
    this.bird.flip = false;
  }

  goPerch() {
    if (this.bird.where === 'perch') return;
    this.bird.queue(fly(() => this.perchPoint(), 'perch'));
  }

  goGround(x) {
    const tx = this.clampGroundX(x);
    if (this.bird.where !== 'ground') this.bird.queue(fly({ x: tx, y: this.groundY() }, 'ground'));
    else this.bird.queue(hopTo(tx));
    this.bird.queue(call(() => {
      this.groundSince = this.time;
    }));
    this.groundSince = this.time;
  }

  /** Any interaction: resets the sleep timer and wakes him up (yawning). */
  poke() {
    this.lastInteraction = this.time;
    if (this.bird.mode === 'sleep') {
      this.bird.mode = null;
      this.bird.interrupt();
      this.bird.queue(anim('yawn', () => audio.voice('yawn', this.bird.f0)));
      return true;
    }
    return false;
  }

  refreshLook() {
    const look = getBird(this.state);
    this.bird.setLook(look.ramps, look.equip);
    this.bird.setVoice(getVoice(this.state).f0);
  }

  refreshAmbience(force = false) {
    const amb = getAmbience(this.state, this.now);
    const prev = this.amb;
    this.amb = amb;
    if (force || !prev || prev.ambience !== amb.ambience || prev.night !== amb.night || prev.season !== amb.season) {
      audio.ambience(amb.ambience, { night: amb.night, season: amb.season });
    }
  }

  // -- tutorial (GDD §2 steps 7-10) -------------------------------------------

  startTutorialStep(step) {
    const tut = this.tutorial;
    if (!tut) return;
    tut.step = step;
    tut.t = 0;
    const ui = this.app.ui;
    if (step === 'feed') {
      ui.openDrawer('care', { tutorial: 'feed' });
      ui.banner(tt('onboarding.hungry', {}, this.state));
    } else if (step === 'pet') {
      ui.openDrawer('care', { tutorial: 'pet' });
      ui.banner(tt('onboarding.pet', {}, this.state));
    } else if (step === 'whistle') {
      ui.openDrawer('care', { tutorial: 'whistle' });
      ui.banner(tt('onboarding.whistle', {}, this.state));
    } else if (step === 'done') {
      ui.banner(null);
    }
  }

  finishTutorial() {
    const ui = this.app.ui;
    ui.closeDrawer();
    ui.banner(null);
    const events = this.app.quietly(() => this.session.act({ type: 'finishOnboarding' }));
    const done = events.find((e) => e.type === 'onboardingDone');
    const level = events.find((e) => e.type === 'levelUp');
    this.celebrate(16);
    audio.sfx('levelUp');
    ui.popup({
      kind: 'level',
      title: done ? done.text : tt('onboarding.trust', {}, this.state),
      text: tt('onboarding.trustGifts', {}, this.state),
      lines: level ? [tt('friendship.levelTitle', { level: level.level }, this.state), ...level.labels] : [],
      rewards: done ? this.app.ui.rewardViews(done.rewards) : [],
      onClose: () => {
        this.tutorial = null;
        ui.showHud(true);
        ui.refresh();
        this.visitorCheck = 9000;
        this.app.onboardingFinished();
      },
    });
  }

  // -- events from the game ---------------------------------------------------

  onEvents(events) {
    const b = this.bird;
    const head = b.head();
    for (const ev of events) {
      switch (ev.type) {
        case 'pet': {
          this.particles.emit('heart', head.x, head.y - 4);
          if (ev.melt && this.rub && !this.rub.melted) {
            this.rub.melted = true;
            audio.voice('trill', b.f0);
            this.particles.emit('heart', head.x, head.y - 6, 4);
            this.app.ui.toast(tt('care.melt', {}, this.state));
          } else if (ev.tickle && this.rub && !this.rub.tickled) {
            this.rub.tickled = true;
            b.queue(anim('hop'));
            audio.voice('chirp', b.f0 * 1.15);
            this.app.ui.toast(tt('care.tickle', {}, this.state));
          } else if (Math.random() < 0.3) {
            audio.voice('piou', b.f0 * 1.05);
          }
          if (this.reunionUntil) this.party();
          if (this.tutorial && this.tutorial.step === 'pet') {
            this.tutorial.pets += 1;
            if (this.tutorial.pets >= TUNING.onboarding.petsNeeded) {
              this.startTutorialStep('done');
              this.later(700, () => this.startTutorialStep('whistle'));
            }
          }
          break;
        }
        case 'feed': {
          b.interrupt();
          const crumbs = () => this.particles.emit('crumb', b.x + (b.flip ? -8 : 8), b.drawY - 14, 5);
          b.queue(call(crumbs), loopFor('eat', 3 * 440), call(crumbs));
          if (ev.favorite) {
            b.queue(anim('happy', () => audio.voice('trill', b.f0)), call(() => this.particles.emit('note', head.x, head.y - 4, 3)));
          }
          audio.sfx('pop');
          if (this.tutorial && this.tutorial.step === 'feed') {
            this.startTutorialStep('done');
            this.later(1600, () => this.startTutorialStep('pet'));
          }
          break;
        }
        case 'bath':
          this.runBath(true);
          break;
        case 'whistle':
          this.answerWhistle(ev);
          break;
        case 'featherCatch':
          if (this.feather) {
            this.feather.catches = ev.catches;
            this.feather.cool = 1300;
            this.feather.y = Math.max(60, this.feather.y - 36);
          }
          b.interrupt();
          b.queue(anim('happy'));
          audio.voice('trill', b.f0);
          this.particles.emit('sparkle', head.x, head.y);
          this.particles.emit('heart', head.x, head.y - 4, 2);
          break;
        case 'trick':
          b.interrupt();
          b.queue(anim(ev.anim, () => audio.voice('chirp', b.f0)), call(() => this.particles.emit('note', head.x, head.y, 2)));
          break;
        case 'reconcile':
          b.mode = null;
          b.queue(anim('happy'));
          this.particles.emit('heart', head.x, head.y, 5);
          break;
        case 'levelUp':
          this.celebrate(12);
          b.interrupt();
          b.queue(anim('happy', () => audio.voice('trill', b.f0)));
          break;
        case 'molt':
          b.interrupt();
          b.queue(
            anim('shake'),
            call(() => {
              if (ev.fluffFlew) this.particles.emit('fluff', head.x, head.y - 6);
              this.refreshLook();
            }),
            anim('shake'),
          );
          break;
        case 'reunion':
          this.reunionUntil = this.time + (ev.partyAfterSec || 10) * 1000;
          break;
        case 'nestFind': {
          const n = this.decor.points.nest;
          this.particles.emit('sparkle', n.x, n.y - 10, 4);
          break;
        }
        case 'questDone':
          if (!b.busy && b.mode !== 'sleep') b.queue(anim('happy'));
          break;
        case 'allQuestsDone':
          b.interrupt();
          b.queue(anim('yawn', () => audio.voice('yawn', b.f0)));
          break;
        case 'observed':
          if (this.visitor) {
            const c = this.visitor.center();
            this.particles.emit('sparkle', c.x, c.y - 4, 3);
          }
          if (!b.busy && b.mode !== 'sleep') b.queue(anim('happy', () => audio.voice('chirp', b.f0)));
          break;
        case 'colorChanged':
        case 'equipped':
        case 'renamed':
          this.refreshLook();
          if (ev.type !== 'renamed' && !b.busy) {
            this.particles.emit('sparkle', head.x, head.y, 2);
            b.queue(anim('happy'));
          }
          break;
        case 'decorChanged':
          if (ev.decor !== this.decorId) this.startTransition(ev.decor);
          break;
        case 'feederFilled': {
          const f = this.decor.points.feeder;
          this.particles.emit('sparkle', f.x, f.y - 18, 3);
          this.visitorCheck = Math.min(this.visitorCheck, 8000);
          break;
        }
        case 'wish':
          audio.sfx('bell');
          break;
        case 'refused':
          if (ev.action === 'feed' && ev.reason === 'full') {
            b.interrupt();
            b.queue(face(b.x - 10), anim('blink'), face(b.x + 10), anim('blink'));
            audio.voice('sulk', b.f0);
          } else if (ev.action === 'bath' && ev.reason === 'clean') {
            this.runBath(false);
          }
          break;
        case 'newDay':
        case 'eventStart':
        case 'feederEmpty':
          this.refreshAmbience();
          break;
        default:
          break;
      }
    }
  }

  celebrate(n = 10) {
    for (let i = 0; i < n; i++) this.particles.emit('heart', rnd(20, 160), rnd(150, 300), 1, { vy: rnd(-40, -22), life: 1800 });
  }

  party() {
    this.reunionUntil = 0;
    const b = this.bird;
    b.mode = null;
    b.interrupt();
    b.queue(anim('happy', () => audio.voice('trill', b.f0)), anim('happy'));
    this.celebrate(14);
  }

  // -- actions from the UI ----------------------------------------------------

  /** Food dropped from the care tray at a logical point: 'eaten' | 'refused' | 'miss'. */
  dropFood(food, x, y) {
    const b = this.bird;
    if (this.feather || this.bath || b.flying || this.transition) return 'miss';
    if (b.distance(x, y) > TUNING.food.dropRadiusPx) return 'miss';
    this.poke();
    const events = this.session.act({ type: 'feed', food });
    return events.some((e) => e.type === 'feed') ? 'eaten' : 'refused';
  }

  startBath() {
    if (this.bath || this.feather || this.bird.flying || this.transition) return;
    this.poke();
    this.app.ui.closeDrawer(); // the bath is on the ground, under the drawers
    this.session.act({ type: 'bath' });
  }

  /** A drawer opens over the lower part of the scene: the bird goes back to its perch. */
  onDrawerOpen() {
    const b = this.bird;
    if (this.feather || this.bath || this.tutorial || this.transition) return;
    if (b.where === 'ground' || b.where === 'free') {
      b.interrupt();
      this.goPerch();
    }
  }

  runBath(ok) {
    const b = this.bird;
    const p = this.decor.points.bath;
    this.bath = { x: p.x, y: p.y, alpha: 0, leaving: false };
    b.interrupt();
    b.queue(fly({ x: p.x, y: p.y - 3 }, 'free'));
    if (ok) {
      b.queue(
        {
          t: 0,
          drop: 0,
          start(bb) {
            bb.play('bathe', true);
            audio.sfx('splash');
          },
          update: (bb, dt) => {
            const task = bb.task;
            task.t += dt;
            task.drop -= dt;
            if (task.drop <= 0) {
              task.drop = 220;
              this.particles.emit('drop', bb.x, bb.drawY - 6, 2);
            }
            if (task.t > 2000 && !task.splashed) {
              task.splashed = true;
              audio.sfx('splash');
            }
            return task.t >= TUNING.bath.batheSec * 1000;
          },
        },
        anim('shake', () => this.particles.emit('drop', b.x, b.drawY - 14, 6)),
        anim('shake', () => this.particles.emit('drop', b.x, b.drawY - 14, 4)),
      );
    } else {
      b.queue(anim('hop', () => this.particles.emit('drop', b.x, b.drawY - 2, 2)), anim('shake'));
    }
    b.queue(
      call(() => {
        if (this.bath) this.bath.leaving = true;
      }),
      fly({ x: this.clampGroundX(p.x - 18), y: this.groundY() }, 'ground'),
      call(() => {
        this.groundSince = this.time;
      }),
    );
  }

  whistle() {
    if (this.whistling || this.feather || this.transition) return;
    this.poke();
    this.whistling = true;
    const notes = [1047, 1319, 1568];
    notes.forEach((hz, i) => this.later(i * 190, () => {
      audio.note(hz, 170, { wave: 'sine', gain: 0.18 });
      this.particles.emit('note', 70 + i * 20, 296, 1, { vy: -30 });
    }));
    this.later(760, () => {
      const events = this.session.act({ type: 'whistle' }) || [];
      if (!events.some((e) => e.type === 'whistle')) this.whistling = false;
    });
  }

  answerWhistle(ev) {
    const b = this.bird;
    let notes;
    if (ev.ownSong && ev.song) {
      notes = ev.song.map((n) => [n.degree, n.ms]);
    } else {
      const n = 3 + Math.floor(Math.random() * 2);
      notes = [];
      for (let i = 0; i < n; i++) notes.push([Math.floor(Math.random() * 5), 140 + Math.floor(Math.random() * 3) * 40]);
    }
    const ms = notes.reduce((s, n) => s + n[1], 0);
    // Safety net: an interrupt (level-up, tap…) may drop the queued reset below.
    this.later(Math.max(420, ms) + 1200, () => {
      this.whistling = false;
      if (this.tutorial && this.tutorial.step === 'whistle') {
        this.startTutorialStep('done');
        this.later(500, () => this.finishTutorial());
      }
    });
    b.interrupt();
    b.queue(
      call((bb) => {
        audio.melody(notes, bb.f0);
        const hd = bb.head();
        this.particles.emit('note', hd.x, hd.y - 2, ev.ownSong ? 4 : 2);
      }),
      loopFor('sing', Math.max(420, ms)),
      call(() => {
        this.whistling = false;
        if (this.tutorial && this.tutorial.step === 'whistle') {
          this.startTutorialStep('done');
          this.later(500, () => this.finishTutorial());
        }
      }),
    );
  }

  startFeather() {
    if (this.feather || this.bath || this.transition || this.tutorial) return;
    this.poke();
    this.app.ui.closeDrawer();
    const b = this.bird;
    this.feather = { x: 90, y: 220, t: 0, near: 0, cool: 0, catches: 0, chase: 0 };
    b.interrupt();
    this.goGround(b.x);
    audio.sfx('whoosh');
  }

  endFeather() {
    if (!this.feather) return;
    this.feather = null;
    this.session.act({ type: 'featherEnd' });
    this.groundSince = this.time;
  }

  doTrick(id) {
    if (!TRICK_BY_ID.has(id) || this.feather || this.transition) return;
    this.poke();
    this.session.act({ type: 'trick', trick: id });
  }

  changeDecor(id) {
    if (this.transition || id === this.decorId) return;
    this.session.act({ type: 'setDecor', decor: id });
  }

  startTransition(to) {
    this.transition = { t: 0, dur: 900, to, switched: false };
    if (this.feather) this.endFeather();
    audio.sfx('whoosh');
  }

  /** QA cheat: a visitor right now. */
  forceVisitor(id) {
    if (!VISITOR_BY_ID.has(id)) return false;
    if (this.visitor) this.visitor = null;
    this.spawnVisitor({ id, point: Math.floor(Math.random() * 4), staySec: 40, guaranteed: true });
    return true;
  }

  // -- visitors ---------------------------------------------------------------

  spawnVisitor(pick) {
    this.visitor = new VisitorActor(pick, this.decor);
    this.visitorLanded = false;
  }

  onVisitorLanded() {
    const v = this.visitor;
    const def = VISITOR_BY_ID.get(v.id);
    if (def) audio.visitorCall(def.signature);
    const b = this.bird;
    if (!b.busy && b.mode !== 'sleep' && !this.rub && !this.feather) {
      b.queue(face(v.x), anim('blink'));
      this.later(900, () => audio.voice('chirp', b.f0));
    }
  }

  updateVisitors(dt) {
    if (this.tutorial || this.transition) return;
    if (!this.visitor) {
      this.visitorCheck -= dt;
      if (this.visitorCheck <= 0) {
        this.visitorCheck = TUNING.visitor.checkSec * 1000;
        const pick = pickVisitor(this.state, this.now, Math.random);
        if (pick) this.spawnVisitor(pick);
      }
      return;
    }
    const v = this.visitor;
    v.update(dt);
    if (!this.visitorLanded && v.state === 'staying') {
      this.visitorLanded = true;
      this.onVisitorLanded();
    }
    if (v.state === 'staying' && Math.random() < dt / 9000) {
      const def = VISITOR_BY_ID.get(v.id);
      if (def) audio.visitorCall(def.signature);
    }
    if (v.gone) {
      this.visitor = null;
      if (this.observe) this.observe = null;
    }
  }

  // -- input ------------------------------------------------------------------

  rubTarget(x, y) {
    return !this.feather && !this.transition && !this.bird.flying && this.bird.hit(x, y);
  }

  pointer(evt) {
    if (this.transition) return;
    if (this.feather) {
      if (evt.type === 'press' || evt.type === 'drag' || evt.type === 'dragstart' || evt.type === 'tap') {
        this.feather.x = clamp(evt.x, 8, 172);
        this.feather.y = clamp(evt.y, 40, 292);
      }
      return;
    }
    switch (evt.type) {
      case 'press':
        this.onPress(evt);
        break;
      case 'tap':
        this.onTap(evt);
        break;
      case 'rubstart':
        this.cancelCuddle(true);
        this.cancelObserve();
        this.poke();
        this.bird.interrupt();
        this.bird.mode = 'pet';
        this.rub = { acc: 0, streak: 0, lastT: evt.t, melted: false, tickled: false };
        break;
      case 'rub':
        this.onRub(evt);
        break;
      case 'rubend':
        if (this.rub) {
          const streak = this.rub.streak;
          this.rub = null;
          if (this.bird.mode === 'pet') this.bird.mode = null;
          if (streak > 0) this.bird.queue(anim('blink'));
        }
        break;
      case 'dragstart':
        this.cancelCuddle(true);
        if (this.observe && this.observe.visitor && !this.observe.visitor.hit(evt.x, evt.y)) this.cancelObserve();
        break;
      case 'drag':
        if (this.observe && this.observe.visitor && !this.observe.visitor.hit(evt.x, evt.y)) this.cancelObserve();
        break;
      case 'release':
        this.cancelObserve();
        this.cancelCuddle(false);
        this.press = null;
        break;
      default:
        break;
    }
  }

  onPress(evt) {
    const v = this.visitor;
    this.press = { x: evt.x, y: evt.y, t: this.time, onBird: false };
    if (v && !this.tutorial && (v.state === 'staying' || v.state === 'moving') && v.hit(evt.x, evt.y) && !v.observed) {
      this.observe = { visitor: v, t: 0 };
      v.held = true;
      return;
    }
    if (this.bird.hit(evt.x, evt.y) && !this.bird.flying) {
      this.press.onBird = true;
    }
  }

  cancelObserve() {
    if (!this.observe) return;
    if (this.observe.visitor) this.observe.visitor.held = false;
    this.observe = null;
  }

  cancelCuddle(fromMove) {
    if (this.press) this.press.onBird = false;
    if (!this.cuddle) return;
    const seconds = Math.max(0, (this.time - this.cuddle.start) / 1000);
    this.cuddle = null;
    if (this.bird.mode === 'pet' && !(fromMove && this.rub)) this.bird.mode = null;
    this.session.act({ type: 'cuddle', seconds });
  }

  onRub(evt) {
    const r = this.rub;
    if (!r) return;
    if (!evt.inside) {
      r.lastT = evt.t;
      return;
    }
    const d = Math.min(120, Math.max(0, evt.t - r.lastT));
    r.lastT = evt.t;
    r.acc += d;
    const per = TUNING.input.rubSecPerPet * 1000;
    while (r.acc >= per && this.rub) {
      r.acc -= per;
      r.streak += 1;
      this.session.act({ type: 'pet', streak: r.streak });
    }
  }

  onTap(evt) {
    const { x, y } = evt;
    const b = this.bird;
    const ui = this.app.ui;
    // shooting star (Perseids)
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      if (Math.hypot(s.x - x, s.y - y) <= 14) {
        this.stars.splice(i, 1);
        this.particles.emit('sparkle', s.x, s.y, 3);
        this.session.act({ type: 'wish' });
        return;
      }
    }
    if (this.visitor && this.visitor.hit(x, y)) {
      if (!this.visitor.observed) ui.toast(tt('visitors.observeHint', {}, this.state));
      return;
    }
    if (b.hit(x, y, 2)) {
      if (this.poke()) return;
      if (b.flying) return;
      b.interrupt();
      b.queue(anim('hop'));
      audio.voice('piou', b.f0);
      if (this.state.settings.vibrate) audio.vibrate(10);
      return;
    }
    if (!this.tutorial && this.hitNest(x, y)) {
      if (!this.state.daily.nestClaimed) {
        this.poke();
        this.session.act({ type: 'claimNest' });
      } else {
        ui.toast(tt('nest.empty', {}, this.state));
      }
      return;
    }
    if (!this.tutorial && this.state.owned.feeder && this.hitFeeder(x, y)) {
      ui.feederPopup();
      return;
    }
    if (ui.drawerOpen && !this.tutorial) {
      ui.closeDrawer();
      return;
    }
    if (this.tutorial) return;
    this.poke();
    if (y >= GROUND_TAP_Y && isUnlocked(this.state, 'callToFinger') && !this.bath) {
      if (b.mode === 'sleep') return;
      b.interrupt();
      this.goGround(x);
      audio.voice('chirp', b.f0);
    } else if (!b.busy && b.mode !== 'sleep') {
      b.queue(face(x), anim('blink'));
    }
  }

  hitNest(x, y) {
    const n = this.decor.points.nest;
    return x >= n.x - 18 && x <= n.x + 18 && y >= n.y - 24 && y <= n.y + 6;
  }

  hitFeeder(x, y) {
    const f = this.decor.points.feeder;
    return x >= f.x - 14 && x <= f.x + 14 && y >= f.y - 34 && y <= f.y + 4;
  }

  // -- update -----------------------------------------------------------------

  update(dt) {
    this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) {
      if (this.timers[i].at <= this.time) {
        const tm = this.timers.splice(i, 1)[0];
        tm.fn();
      }
    }
    if (Math.floor(this.time / 2000) !== Math.floor((this.time - dt) / 2000)) this.refreshAmbience();

    this.updateTransition(dt);
    this.updateMode();
    const b = this.bird;
    b.sway = perchSway(this.state.perch, this.time);
    b.update(dt);
    this.updateAI(dt);
    this.updateVisitors(dt);
    this.updateObserve(dt);
    this.updateCuddle(dt);
    this.updateFeather(dt);
    this.updateBath(dt);
    this.updateEmitters(dt);
    this.particles.update(dt);
    this.updateBubble();
    this.updateHints(dt);
    this.updateFeederLabel();
  }

  updateTransition(dt) {
    const tr = this.transition;
    if (!tr) return;
    tr.t += dt;
    if (!tr.switched && tr.t >= tr.dur / 2) {
      tr.switched = true;
      this.setDecor(tr.to);
      this.visitor = null;
      this.observe = null;
      this.bath = null;
      this.particles.clear();
      this.placeOnPerch();
      this.visitorCheck = 10000;
      this.refreshAmbience(true);
    }
    if (tr.t >= tr.dur) this.transition = null;
  }

  updateMode() {
    const b = this.bird;
    if (b.mode === 'sleep' || b.mode === 'pet' || this.rub || this.cuddle) return;
    const sulky = (getMood(this.state).id === 'sulky' && !this.state.flags.reconciled) || this.reunionUntil > 0;
    b.mode = sulky ? 'sulk' : null;
    if (this.reunionUntil && this.time >= this.reunionUntil) this.party();
  }

  updateAI(dt) {
    const b = this.bird;
    if (this.tutorial || this.transition || this.rub || this.cuddle || this.feather || this.bath) return;
    if (this.amb.night && b.mode !== 'sleep' && !b.busy && b.where !== 'air' && this.time - this.lastInteraction > TUNING.time.sleepIdleSec * 1000) {
      b.queue(anim('yawn', () => audio.voice('yawn', b.f0)), call((bb) => {
        bb.mode = 'sleep';
      }));
      return;
    }
    if (b.mode === 'sleep') {
      if (!this.amb.night) this.poke();
      else if (Math.random() < dt / 1400) this.particles.emit('zzz', b.head().x + 4, b.head().y);
      return;
    }
    if (b.busy) return;
    if (b.where === 'ground' && this.time - this.groundSince > TUNING.bird.callBackSec * 1000) {
      this.goPerch();
      return;
    }
    // radiant: spontaneous trick or song (10 % per minute)
    this.trickRoll -= dt;
    if (this.trickRoll <= 0) {
      this.trickRoll = 60000;
      if (getMood(this.state).id === 'radiant' && Math.random() < TUNING.mood.radiantTrickChancePerMin) {
        const known = [...TRICK_BY_ID.keys()].filter((id) => isUnlocked(this.state, `trick.${id}`));
        if (known.length && Math.random() < 0.6) b.queue(anim(known[Math.floor(Math.random() * known.length)]));
        else this.sing();
        return;
      }
    }
    this.idleTimer -= dt;
    if (this.idleTimer > 0) return;
    const { min, max } = TUNING.bird.idleActionSec;
    this.idleTimer = rnd(min, max) * 1000;
    if (b.mode === 'sulk') {
      if (Math.random() < 0.3) audio.voice('sulk', b.f0);
      return;
    }
    const w = { ...TUNING.bird.idleWeights };
    if (b.where !== 'ground') w.hop = 0;
    if (getMood(this.state).id !== 'radiant') w.sing = 0;
    const total = Object.values(w).reduce((s, v) => s + v, 0);
    let r = Math.random() * total;
    let pick = 'blink';
    for (const [k, v] of Object.entries(w)) {
      if (r < v) {
        pick = k;
        break;
      }
      r -= v;
    }
    if (pick === 'blink') b.queue(anim('blink'));
    else if (pick === 'preen') b.queue(anim('preen'));
    else if (pick === 'flip') {
      if (this.visitor && this.visitor.grounded) b.queue(face(this.visitor.x), anim('blink', () => audio.voice('chirp', b.f0)));
      else b.flip = !b.flip;
    } else if (pick === 'hop') b.queue(hopTo(this.clampGroundX(b.x + rnd(-26, 26))));
    else if (pick === 'sing') this.sing();
  }

  sing() {
    const b = this.bird;
    const notes = [];
    for (let i = 0; i < 4; i++) notes.push([Math.floor(Math.random() * 5), 160]);
    b.queue(call(() => {
      audio.melody(notes, b.f0);
      this.particles.emit('note', b.head().x, b.head().y, 2);
    }), loopFor('sing', 700));
  }

  updateObserve(dt) {
    const o = this.observe;
    if (!o) return;
    if (!this.visitor || o.visitor !== this.visitor) {
      this.observe = null;
      return;
    }
    o.t += dt;
    if (o.t >= TUNING.visitor.holdSec * 1000) {
      const v = o.visitor;
      v.held = false;
      v.observed = true;
      this.observe = null;
      v.anim.play('hop', { loop: false, onEnd: () => v.anim.play('idle') });
      this.session.act({ type: 'observe', species: v.id });
    }
  }

  updateCuddle(dt) {
    const p = this.press;
    if (!this.cuddle) {
      if (!p || !p.onBird || this.rub || this.feather || this.bird.flying) return;
      if (!isUnlocked(this.state, 'cuddle')) return;
      if (this.time - p.t < TUNING.cuddle.holdSec * 1000) return;
      this.poke();
      this.cuddle = { start: this.time, purr: 0, zzz: 0 };
      this.bird.interrupt();
      this.bird.mode = 'pet';
      return;
    }
    const c = this.cuddle;
    c.purr -= dt;
    c.zzz -= dt;
    const hd = this.bird.head();
    if (c.purr <= 0) {
      c.purr = 1700;
      audio.voice('trill', this.bird.f0 * 0.8);
    }
    if (c.zzz <= 0) {
      c.zzz = 1100;
      this.particles.emit('zzz', hd.x + 4, hd.y);
    }
  }

  updateFeather(dt) {
    const f = this.feather;
    if (!f) return;
    const F = TUNING.feather;
    f.t += dt;
    f.cool -= dt;
    const b = this.bird;
    if (b.where === 'ground' && !b.busy) {
      const tx = this.clampGroundX(f.x);
      const d = tx - b.x;
      if (Math.abs(d) > 5) b.queue(hopTo(b.x + Math.sign(d) * Math.min(9, Math.abs(d))));
      else if (Math.abs(f.x - b.x) > 2) b.flip = f.x < b.x;
    }
    const hd = b.head();
    const dist = Math.hypot(f.x - hd.x, f.y - hd.y);
    if (dist <= F.catchRadiusPx && f.cool <= 0 && b.where === 'ground') {
      f.near += dt;
      if (f.near >= F.catchHoldSec * 1000) {
        f.near = 0;
        this.session.act({ type: 'featherCatch' });
      }
    } else {
      f.near = Math.max(0, f.near - dt);
    }
    this.groundSince = this.time;
    if (!f.ending && (f.t >= F.maxSec * 1000 || f.catches >= F.maxCatches)) {
      f.ending = true;
      this.later(f.catches >= F.maxCatches ? 600 : 0, () => this.endFeather());
    }
  }

  updateBath(dt) {
    const bt = this.bath;
    if (!bt) return;
    bt.t = (bt.t || 0) + dt;
    // Safety net: if the bath sequence was interrupted, the basin goes away anyway.
    if (!bt.leaving && bt.t > 1000 && !this.bird.busy) bt.leaving = true;
    if (bt.leaving) {
      bt.alpha -= dt / 600;
      if (bt.alpha <= 0) this.bath = null;
    } else {
      bt.alpha = Math.min(1, bt.alpha + dt / 300);
    }
  }

  updateEmitters(dt) {
    const amb = this.amb;
    const p = this.particles;
    if (amb.particles === 'petals' || amb.particles === 'leaves') {
      this.emitAcc += dt;
      const every = (amb.particleEverySec || 2) * 1000;
      if (this.emitAcc >= every) {
        this.emitAcc = 0;
        p.emit(amb.particles === 'petals' ? 'petal' : 'leaf', rnd(-10, 160), -6);
      }
    } else if (amb.particles === 'snow') {
      this.emitAcc += dt;
      if (this.emitAcc >= 260 && p.count('snow') < 70) {
        this.emitAcc = 0;
        p.emit('snow', rnd(-6, 186), -4);
      }
    } else if (amb.particles === 'fireflies') {
      if (p.count('firefly') < 7 && Math.random() < dt / 700) p.emit('firefly', rnd(20, 160), rnd(160, 270));
    }
    if (amb.fx.includes('hearts')) {
      this.heartsAcc += dt;
      if (this.heartsAcc >= 2600) {
        this.heartsAcc = 0;
        p.emit('floatHeart', rnd(15, 165), 300);
      }
    }
    if (amb.fx.includes('shootingStars')) {
      this.starTimer -= dt;
      const P = TUNING.perseids.starEverySec;
      if (this.starTimer <= 0) {
        this.starTimer = rnd(P.min, P.max) * 1000;
        this.stars.push({ x: rnd(80, 200), y: rnd(24, 70), vx: -70, vy: 32, life: 2600 });
      }
    }
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      s.x += (s.vx * dt) / 1000;
      s.y += (s.vy * dt) / 1000;
      s.life -= dt;
      if (s.life <= 0) this.stars.splice(i, 1);
    }
    if (this.state.phase === 'play' && !this.state.daily.nestClaimed && Math.random() < dt / 1500) {
      const n = this.decor.points.nest;
      p.emit('sparkle', n.x + rnd(-12, 12), n.y - rnd(6, 18));
    }
  }

  updateBubble() {
    const bb = this.bubble;
    if (this.time < bb.until) return;
    if (this.tutorial || this.bird.mode === 'sleep' || this.bird.flying || this.feather || this.rub) return;
    if (this.time < bb.next) return;
    const nb = getNeedBubble(this.state);
    if (!nb) {
      bb.next = this.time + 5000;
      return;
    }
    bb.need = nb.need;
    bb.until = this.time + nb.durationSec * 1000;
    bb.next = this.time + nb.everySec * 1000;
    audio.voice('chirp', this.bird.f0 * 0.9);
  }

  updateHints() {
    if (this.tutorial) return;
    const v = this.visitor;
    const firstVisit = v && v.state === 'staying' && !Object.keys(this.state.carnet).length;
    if (firstVisit && !this.hintShown) {
      this.hintShown = true;
      this.app.ui.banner(tt('onboarding.firstVisitor', {}, this.state));
    } else if (!firstVisit && this.hintShown) {
      this.hintShown = false;
      this.app.ui.banner(null);
    }
  }

  updateFeederLabel() {
    const el = this.feederEl;
    if (!el) return;
    if (this.tutorial || this.transition || !this.state.owned.feeder) {
      el.hidden = true;
      return;
    }
    const f = getFeeder(this.state, this.now);
    if (!f.active) {
      el.hidden = true;
      return;
    }
    const p = this.decor.points.feeder;
    el.hidden = false;
    el.style.setProperty('--x', p.x);
    el.style.setProperty('--y', p.y - 34);
    const text = tt('feeder.remaining', { min: minutesLeft(f.until, this.now) }, this.state);
    if (el.textContent !== text) el.textContent = text;
  }

  // -- render -----------------------------------------------------------------

  render(ctx) {
    const t = this.time;
    const d = this.decor;
    const amb = this.amb;
    drawDecor(ctx, this.decorId);
    drawNest(ctx, this.decorId, this.state.phase === 'play' && !this.state.daily.nestClaimed, t);
    drawPerch(ctx, this.decorId, this.state.perch, t);
    // The feeder stands in front of the perch (at the Pond, both overlap).
    if (this.state.owned.feeder) drawFeeder(ctx, this.decorId, getFeeder(this.state, this.now).active);
    if (amb.fx.includes('pumpkin')) drawAt(ctx, getSprite('prop.pumpkin'), 0, d.points.pumpkin.x, d.points.pumpkin.y);
    if (amb.fx.includes('cake')) {
      const off = amb.fx.includes('pumpkin') ? 22 : 0;
      drawAt(ctx, getSprite('item.cake'), 0, d.points.pumpkin.x + off, d.points.pumpkin.y);
    }
    if (this.bath) {
      const s = getSprite('prop.bath');
      const frame = s.tags.idle ? s.tags.idle.from + (Math.floor(t / 400) % 2) : 0;
      drawAt(ctx, s, frame, this.bath.x, this.bath.y, { alpha: Math.max(0, this.bath.alpha) });
    }
    // visitor and bird sorted by feet y
    const v = this.visitor;
    const actors = [{ y: this.bird.drawY, draw: () => this.bird.render(ctx) }];
    if (v) actors.push({ y: v.y, draw: () => v.render(ctx) });
    actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
    if (this.feather) this.renderFeather(ctx);
    drawForeground(ctx, this.decorId);
    this.particles.render(ctx, 'world');
    drawTint(ctx, amb.tint);
    this.particles.render(ctx, 'glow');
    if (amb.fx.includes('garland')) {
      const g = getSprite('fx.garland');
      drawSprite(ctx, g, (g.tags.idle ? g.tags.idle.from : 0) + (Math.floor(t / 600) % Math.max(1, g.frames.length)), 0, 20);
    }
    for (const s of this.stars) drawSprite(ctx, getSprite('fx.star'), 0, Math.round(s.x - 8), Math.round(s.y - 4), { alpha: Math.min(1, s.life / 500) });
    this.renderBubble(ctx);
    if (this.observe && this.visitor) {
      const c = this.visitor.center();
      drawRing(ctx, c.x, c.y, 14, this.observe.t / (TUNING.visitor.holdSec * 1000));
    }
    this.renderHand(ctx);
    if (this.transition) {
      const tr = this.transition;
      const k = tr.t / tr.dur;
      const a = k < 0.5 ? k * 2 : (1 - k) * 2;
      ctx.fillStyle = `rgba(29, 20, 24, ${Math.max(0, Math.min(1, a))})`;
      ctx.fillRect(0, 0, W, 320);
    }
  }

  renderFeather(ctx) {
    const f = this.feather;
    const s = getSprite('prop.feather');
    const x = Math.round(f.x);
    const y = Math.round(f.y);
    ctx.fillStyle = '#6b4344';
    ctx.fillRect(x, 0, 1, Math.max(0, y - 7));
    drawSprite(ctx, s, 0, x - Math.floor(s.frameW / 2), y - Math.floor(s.frameH / 2));
    if (f.near > 0) drawRing(ctx, x, y, 9, f.near / (TUNING.feather.catchHoldSec * 1000));
  }

  renderBubble(ctx) {
    const bb = this.bubble;
    if (this.time >= bb.until || !bb.need || this.bird.mode === 'sleep' || this.bird.flying) return;
    const s = getSprite('ui.bubble');
    const hd = this.bird.head();
    const bx = Math.round(hd.x + (this.bird.flip ? -20 : 4));
    const by = Math.round(hd.y - 20);
    drawSprite(ctx, s, 0, bx, by);
    ctx.drawImage(needIcon(bb.need), bx + 4, by + 3);
  }

  renderHand(ctx) {
    const t = this.time;
    const tut = this.tutorial;
    if (tut && tut.step === 'feed') {
      const from = this.app.ui.anchorOf('food:item.seedmix');
      if (!from) return;
      const to = this.bird.body();
      const k = (t % 2200) / 1600;
      if (k > 1) return;
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
      drawHand(ctx, from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, 0.85);
    } else if (tut && tut.step === 'pet') {
      const c = this.bird.body();
      drawHand(ctx, c.x + Math.sin(t / 160) * 8, c.y - 2, 0.85);
    } else if (!tut && this.hintShown && this.visitor && !this.observe) {
      const c = this.visitor.center();
      drawHand(ctx, c.x, c.y + 4 + (Math.floor(t / 500) % 2) * 2, 0.85);
    }
  }
}
