// Wazo — main scene (GDD §4.2, §4.7, §5 E4): decor, perch, nest, bath, feeder,
// the bird and its autonomous life, visitors, particles, day/night veil, need
// bubbles and every direct interaction. Also hosts the end of the onboarding
// (feed / pet / whistle tutorial, GDD §2 steps 7-10) with `tutorial: true`.

import { TUNING } from '../data/tuning.js';
import { getSprite } from '../core/assets.js';
import { audio, signatureDuration, melodyDuration } from '../core/audio.js';
import { drawSprite } from '../core/renderer.js';
import {
  getBird, getMood, getAmbience, getNeedBubble, pickVisitor, isUnlocked, getVoice, getFeeder,
  getVisitorCheckSec, getProps, getTreasures, snowCapLevel,
} from '../game/store.js';
import { VISITOR_BY_ID, TRICK_BY_ID } from '../game/catalog.js';
import { BirdActor, anim, loopFor, call, face, fly, hopTo, wait } from './bird-actor.js';
import { VisitorActor } from './visitor-actor.js';
import { PartnerLife } from './partner-life.js';
import { Particles } from './particles.js';
import {
  drawDecor, drawForeground, drawPerch, drawNest, drawFeeder, drawTint, drawAt, decorDef, perchSway, tagFrame, W, propCap, propSprite,
} from './world.js';
import { prepareSeasonal, isSeasonalReady, seasonKey } from '../core/seasonal.js';
import { drawHand, drawRing, needIcon } from './mini-art.js';
import { tt } from '../ui/texts-ui.js';
import { minutesLeft } from '../ui/format.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GROUND_TAP_Y = 206; // taps below this line call the bird to the ground
const PLANTER_STAGE_TAG = ['seeded', 'sprout', 'bud']; // stage 3 = the plant id
const BIRDHOUSE_TAG = { 1: 'planks', 2: 'roof', 3: 'done' };
const BREATH_VOICES = ['piou', 'chirp', 'trill']; // calls that come with a breath puff in the cold (+ songs)

/** prop.planter tag of the planter prop ({ plant, stage } of getProps). */
export function planterTag(planter) {
  if (!planter || !planter.plant) return 'empty';
  return planter.stage >= 3 ? planter.plant : PLANTER_STAGE_TAG[planter.stage] || 'seeded';
}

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
    this.molt = null; // { ev, popup } until the shake is over (popup shown after it)
    this.concert = null; // Grand Concert in progress
    this.saying = 0; // banner of a displayed treasure's phrase (time it ends)
    this.setDecor(this.state.decor);
    const look = getBird(this.state);
    this.bird = new BirdActor({ ramps: look.ramps, equip: look.equip, f0: getVoice(this.state).f0 });
    this.placeOnPerch();
    this.partner = new PartnerLife(this); // v1.3: endgame, nobody before level 20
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
    // a concert announced while another scene was shown (mini-game, title)
    const pending = this.app.pendingConcert;
    if (pending && !this.tutorial) {
      this.app.pendingConcert = null;
      this.queueConcert(pending);
    }
  }

  exit() {
    if (this.feederEl) this.feederEl.remove();
    if (this.concert) this.endConcert(true);
    this.app.ui.banner(null);
    audio.ambience(null);
  }

  later(ms, fn) {
    this.timers.push({ at: this.time + ms, fn });
  }

  /** The bird's voice; in the cold a small puff of breath comes with each call (v1.2). */
  voice(kind, f0) {
    audio.voice(kind, f0);
    if (BREATH_VOICES.includes(kind)) this.breathe();
  }

  melody(notes, f0) {
    audio.melody(notes, f0);
    this.breathe();
  }

  /** Breath puff in front of the beak (outdoors, cold mornings; never asleep). */
  breathe() {
    const b = this.bird;
    if (!this.amb || !this.amb.breath || !b || b.mode === 'sleep' || this.transition) return;
    const hd = b.head();
    const dir = b.flip ? -1 : 1;
    this.particles.emit('breath', hd.x + dir * 6, hd.y + 2, 1, { vx: dir * 6.7 });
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
      this.bird.queue(anim('yawn', () => this.voice('yawn', this.bird.f0)));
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
    const amb = getAmbience(this.state, this.now, { seasonDate: this.app.seasonOverride || null });
    // Rebord de fenêtre: fine rain on the glass on snowy days
    amb.rain = amb.ambience === 'window' && amb.particles === 'snow';
    const prev = this.amb;
    this.amb = amb;
    this.refreshSeason();
    if (this.concert) return; // the concert cuts the ambience; restored at its end
    if (force || !prev || prev.ambience !== amb.ambience || prev.night !== amb.night || prev.season !== amb.season || prev.rain !== amb.rain) {
      audio.ambience(amb.ambience, { night: amb.night, season: amb.season, rain: amb.rain });
    }
    this.app.refreshMusic(amb.night);
  }

  /**
   * v1.2: the decor follows the nature of the day. When the key changes (4 h rollover, debug
   * date) or for a new decor, its version is prepared in background tasks; the previous one
   * stays shown until it is ready (no hitch, no transition).
   */
  refreshSeason() {
    const nature = this.amb.nature;
    const ids = [this.decorId, this.decor.fg];
    const want = `${this.decorId}|${seasonKey(nature)}`;
    if (this.shownKey === want) return;
    // new decor (walk: prepared at boot in the background, else painted once now) or already ready
    const sameDecor = this.shownKey && this.shownKey.startsWith(`${this.decorId}|`);
    if (!this.shownNature || !sameDecor || ids.every((id) => isSeasonalReady(id, nature))) {
      this.shownNature = nature;
      this.shownKey = want;
      return;
    }
    if (this.preparing === want) return;
    this.preparing = want;
    prepareSeasonal(ids, nature).then(() => {
      if (this.preparing !== want) return;
      this.preparing = null;
      if (`${this.decorId}|${seasonKey(this.amb.nature)}` !== want) return;
      this.shownNature = nature;
      this.shownKey = want;
    });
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
    this.partner.onEvents(events);
    const b = this.bird;
    const head = b.head();
    for (const ev of events) {
      switch (ev.type) {
        case 'pet': {
          this.particles.emit('heart', head.x, head.y - 4);
          if (ev.melt && this.rub && !this.rub.melted) {
            this.rub.melted = true;
            this.voice('trill', b.f0);
            this.particles.emit('heart', head.x, head.y - 6, 4);
            this.app.ui.toast(tt('care.melt', {}, this.state));
          } else if (ev.tickle && this.rub && !this.rub.tickled) {
            this.rub.tickled = true;
            b.queue(anim('hop'));
            this.voice('chirp', b.f0 * 1.15);
            this.app.ui.toast(tt('care.tickle', {}, this.state));
          } else if (Math.random() < 0.3) {
            this.voice('piou', b.f0 * 1.05);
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
            b.queue(anim('happy', () => this.voice('trill', b.f0)), call(() => this.particles.emit('note', head.x, head.y - 4, 3)));
          }
          audio.sfx('pop');
          if (this.tutorial && this.tutorial.step === 'feed') {
            this.startTutorialStep('done');
            this.later(1600, () => this.startTutorialStep('pet'));
          }
          break;
        }
        case 'bath':
          this.runBath(true, !!ev.bubbles);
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
          this.voice('trill', b.f0);
          this.particles.emit('sparkle', head.x, head.y);
          this.particles.emit('heart', head.x, head.y - 4, 2);
          break;
        case 'trick':
          this.playTrick(ev);
          break;
        case 'reconcile':
          b.mode = null;
          b.queue(anim('happy'));
          this.particles.emit('heart', head.x, head.y, 5);
          break;
        case 'levelUp':
          this.celebrate(12);
          b.interrupt();
          b.queue(anim('happy', () => this.voice('trill', b.f0)));
          break;
        case 'molt':
          // QA: the level popup hid the shake. The molt plays once no popup is open,
          // then its own popup comes (deferPopup).
          this.molt = { ev, popup: null };
          this.later(60, () => this.app.ui.whenIdle(() => this.playMolt()));
          break;
        case 'concert':
          this.queueConcert(ev);
          break;
        case 'watered': {
          const pl = this.planterPos();
          if (pl) {
            this.particles.emit('drop', pl.x, pl.y - 26, 6);
            if (ev.stage > ev.prevStage) this.later(500, () => this.particles.emit('sparkle', pl.x, pl.y - 14, 2));
          }
          break;
        }
        case 'sown':
        case 'bloom': {
          const pl = this.planterPos();
          if (pl) this.particles.emit('sparkle', pl.x, pl.y - 16, ev.type === 'bloom' ? 5 : 2);
          if (ev.type === 'bloom' && !b.busy && b.mode !== 'sleep') b.queue(anim('happy', () => this.voice('trill', b.f0)));
          break;
        }
        case 'birdhouse': {
          const bh = this.decor.points.birdhouse;
          if (bh && this.decorId === 'bg.orchard') this.particles.emit('sparkle', bh.x, bh.y - 16, 4);
          if (!b.busy && b.mode !== 'sleep') b.queue(anim('happy'));
          break;
        }
        case 'displayChanged':
          if (ev.id) {
            const n = this.decor.points.nest;
            this.particles.emit('sparkle', n.x + (ev.slot === 1 ? -TUNING.display.offsetX : TUNING.display.offsetX), n.y - 8, 2);
          }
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
          b.queue(anim('yawn', () => this.voice('yawn', b.f0)));
          break;
        case 'observed':
          if (this.visitor) {
            const c = this.visitor.center();
            this.particles.emit('sparkle', c.x, c.y - 4, 3);
          }
          if (!b.busy && b.mode !== 'sleep') b.queue(anim('happy', () => this.voice('chirp', b.f0)));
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
            this.voice('sulk', b.f0);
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

  /** A trick: its own tag, or the tags of a combo (concert: he sings his song; finale: chained). */
  playTrick(ev) {
    const b = this.bird;
    b.interrupt();
    const tags = ev.combo && ev.combo.length ? ev.combo : [ev.anim];
    const fx = ev.fx && ev.fx.length ? ev.fx : ['note'];
    const burst = (bb) => {
      const hd = bb.head();
      fx.forEach((k) => this.particles.emit(k, hd.x, hd.y - 2, 2));
    };
    if (ev.song && ev.song.length) {
      const notes = ev.song.map((n) => [n.degree, n.ms]);
      b.queue(call((bb) => this.melody(notes, bb.f0)));
    } else {
      b.queue(call((bb) => this.voice('chirp', bb.f0)));
    }
    tags.forEach((tag, i) => b.queue(anim(tag, i % 2 === 0 ? burst : null)));
    b.queue(call(burst));
  }

  /** First molt: two shakes, the fluff flies away, then the molt popup. */
  playMolt() {
    const m = this.molt;
    if (!m || m.playing) return;
    m.playing = true;
    const b = this.bird;
    if (b.mode === 'sleep') b.mode = null;
    b.interrupt();
    b.queue(
      anim('shake'),
      call((bb) => {
        const hd = bb.head();
        if (m.ev.fluffFlew) this.particles.emit('fluff', hd.x, hd.y - 6);
        this.refreshLook();
      }),
      anim('shake'),
      wait(400),
      call(() => this.finishMolt()),
    );
    this.later(5000, () => this.finishMolt()); // safety: an interrupt must not lose the popup
  }

  finishMolt() {
    const m = this.molt;
    if (!m) return;
    this.molt = null;
    this.refreshLook();
    if (m.popup) this.app.ui.popup(m.popup);
  }

  /** ui.onEvents asks whether the scene shows this popup itself, after its animation. */
  deferPopup(kind, popup) {
    if (kind === 'molt' && this.molt && !this.molt.popup) {
      this.molt.popup = popup;
      return true;
    }
    return false;
  }

  planterPos() {
    const pr = getProps(this.state).planter;
    return pr ? pr.pos : null;
  }

  // -- Grand Concert (GDD §4.9) -------------------------------------------------

  /** The concert starts once no popup is open (level-ups first), never mid-transition. */
  queueConcert(ev) {
    if (this.concert || this.concertQueued) return;
    this.concertQueued = true;
    const go = () => {
      if (this.transition || this.feather || this.bath) {
        this.later(500, go);
        return;
      }
      this.app.ui.whenIdle(() => {
        this.concertQueued = false;
        if (this.app.scene !== this) {
          this.app.pendingConcert = ev;
          return;
        }
        this.startConcert(ev);
      });
    };
    this.later(400, go);
  }

  /**
   * Up to 4 visitors arrive one by one on the 4 points and sing their call, then the
   * bird sings its melody; hearts, sparkles, happy + bow; the visitors fly away.
   * Dusk veil, ambience cut. Timeline: audio.sequence (arrivals follow onStep).
   */
  startConcert(ev) {
    const ui = this.app.ui;
    ui.closeDrawer();
    ui.showHud(false);
    ui.banner(ev.text);
    if (this.feather) this.endFeather();
    this.cancelObserve();
    this.visitor = null;
    audio.ambience(null);
    const b = this.bird;
    b.mode = null;
    b.interrupt();
    if (b.where !== 'perch') this.goPerch();
    const cast = (ev.cast || []).filter((id) => VISITOR_BY_ID.has(id)).slice(0, TUNING.visitor.concert.maxVisitors);
    const gapMs = (ev.arrivalGapSec || TUNING.visitor.concert.arrivalGapSec) * 1000;
    const FLY_MS = 1100;
    const items = [];
    let t = 700;
    let end = t;
    cast.forEach((id, i) => {
      const sig = VISITOR_BY_ID.get(id).signature;
      items.push({ wait: 0, at: t, arrive: i, id });
      items.push({ call: sig, at: t + FLY_MS, sing: i });
      end = t + FLY_MS + signatureDuration(sig);
      t = Math.max(t + gapMs, end - 500);
    });
    const voice = getVoice(this.state);
    const song = (voice.song || []).map((n) => [n.degree, n.ms]);
    const birdAt = end + 600;
    items.push({ melody: song, f0: voice.f0, at: birdAt, bird: true });
    items.push({ wait: 600, at: birdAt + melodyDuration(song) + 300, finale: true });
    const c = { ev, actors: [], veil: 0, songMs: melodyDuration(song) };
    this.concert = c;
    this.app.refreshMusic(false, true);
    c.seq = audio.sequence(items, { onStep: (i, item) => this.concertStep(c, item) });
    this.later(c.seq.totalMs + 12000, () => {
      if (this.concert === c) this.endConcert(); // safety
    });
  }

  concertStep(c, item) {
    if (this.concert !== c) return;
    const b = this.bird;
    if (item.arrive != null) {
      const pts = this.decor.points.visitors;
      c.actors.push(new VisitorActor({ id: item.id, point: item.arrive % pts.length, staySec: 999, still: true }, this.decor));
    } else if (item.sing != null) {
      const a = c.actors[item.sing];
      if (a) {
        const ce = a.center();
        this.particles.emit('note', ce.x, ce.y - 6, 3);
      }
    } else if (item.bird) {
      b.interrupt();
      b.queue(face(90), loopFor('sing', Math.max(600, c.songMs)));
      const n = 4;
      for (let i = 0; i < n; i++) {
        this.later((i * c.songMs) / n, () => {
          const hd = b.head();
          this.particles.emit('note', hd.x, hd.y - 2, 2);
        });
      }
    } else if (item.finale) {
      this.celebrate(16);
      const hd = b.head();
      this.particles.emit('sparkle', hd.x, hd.y - 4, 5);
      for (const a of c.actors) {
        const ce = a.center();
        this.particles.emit('heart', ce.x, ce.y - 6, 2);
      }
      this.voice('trill', b.f0);
      b.interrupt();
      b.queue(anim('happy'), anim('bow'), anim('happy'));
      this.later(1800, () => c.actors.forEach((a) => a.leave()));
      this.later(4200, () => {
        if (this.concert === c) this.endConcert();
      });
    }
  }

  endConcert(aborted = false) {
    const c = this.concert;
    if (!c) return;
    this.concert = null;
    if (aborted && c.seq) c.seq.stop();
    const ui = this.app.ui;
    ui.banner(null);
    if (!this.tutorial) ui.showHud(true);
    this.refreshAmbience(true);
    // the first concert is acknowledged (replay available from the Souvenirs)
    if (!aborted && !c.ev.replay && !this.state.flags.concertSeen) this.app.quietly(() => this.session.act({ type: 'concertSeen' }));
    ui.releaseHeld();
    this.visitorCheck = Math.max(this.visitorCheck, 15000);
  }

  updateConcert(dt) {
    const c = this.concert;
    if (!c) return;
    c.veil = Math.min(1, c.veil + dt / 900);
    for (const a of c.actors) a.update(dt);
  }

  party() {
    this.reunionUntil = 0;
    const b = this.bird;
    b.mode = null;
    b.interrupt();
    b.queue(anim('happy', () => this.voice('trill', b.f0)), anim('happy'));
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

  runBath(ok, bubbles = false) {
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
              // bubble bath (item.bubbles): fx.bubble float up from the bowl
              if (bubbles) this.particles.emit('bubble', bb.x + rnd(-12, 12), bb.drawY - 4, 2);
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
        this.melody(notes, bb.f0);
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
      this.later(900, () => this.voice('chirp', b.f0));
    }
  }

  updateVisitors(dt) {
    if (this.tutorial || this.transition || this.concert) return;
    if (!this.visitor) {
      this.visitorCheck -= dt;
      if (this.visitorCheck <= 0) {
        // 30 s during the welcome bonus (first 14 days), then 45 s
        this.visitorCheck = getVisitorCheckSec(this.state) * 1000;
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
    if (this.transition || this.concert) return;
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
      this.voice('piou', b.f0);
      if (this.state.settings.vibrate) audio.vibrate(10);
      return;
    }
    if (!this.tutorial && this.partner.tap(x, y)) return;
    // props first: the treasures shown sit on the edges of the nest
    if (!this.tutorial && this.tapProps(x, y)) return;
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
      this.voice('chirp', b.f0);
    } else if (!b.busy && b.mode !== 'sleep') {
      b.queue(face(x), anim('blink'));
    }
  }

  /** Taps on the v1.1 props: a treasure shown (its phrase in the banner), the planter (E14). */
  tapProps(x, y) {
    const ui = this.app.ui;
    const b = this.bird;
    const props = getProps(this.state);
    const shown = props.display.find((d) => Math.abs(d.pos.x - x) <= 7 && y >= d.pos.y - 14 && y <= d.pos.y + 3);
    if (shown) {
      const item = getTreasures(this.state).items.find((it) => it.id === shown.id);
      if (!item) return false;
      this.poke();
      ui.banner(`${this.state.bird.name} : « ${item.phrase} »`);
      this.saying = this.time + 4000;
      this.voice('chirp', b.f0);
      if (!b.busy && b.mode !== 'sleep') b.queue(face(shown.pos.x), anim('happy'));
      return true;
    }
    const pl = props.planter;
    if (pl && Math.abs(pl.pos.x - x) <= 13 && y >= pl.pos.y - 32 && y <= pl.pos.y + 4) {
      this.poke();
      ui.planterPopup();
      return true;
    }
    return false;
  }

  hitNest(x, y) {
    const n = this.decor.points.nest;
    return x >= n.x - 18 && x <= n.x + 18 && y >= n.y - 24 && y <= n.y + 6;
  }

  /** The whole sprite (24x32 on its base) with a finger's margin, roof and timer label included. */
  hitFeeder(x, y) {
    const f = this.decor.points.feeder;
    return x >= f.x - 17 && x <= f.x + 17 && y >= f.y - 46 && y <= f.y + 4;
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
    this.partner.update(dt);
    this.updateAI(dt);
    this.updateVisitors(dt);
    this.updateObserve(dt);
    this.updateCuddle(dt);
    this.updateFeather(dt);
    this.updateBath(dt);
    this.updateConcert(dt);
    this.updateEmitters(dt);
    this.particles.update(dt);
    this.updateBubble();
    this.updateHints(dt);
    this.updateFeederLabel();
    if (this.saying && this.time >= this.saying) {
      this.saying = 0;
      this.app.ui.banner(null);
    }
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
      this.partner.onDecor();
      this.visitorCheck = 10000;
      this.refreshAmbience(true);
    }
    if (tr.t >= tr.dur) this.transition = null;
  }

  updateMode() {
    const b = this.bird;
    // the Grand Concert is a party: never a sulking or sleeping bird on stage
    if (this.concert) {
      b.mode = null;
      return;
    }
    if (b.mode === 'sleep' || b.mode === 'pet' || this.rub || this.cuddle) return;
    const sulky = (getMood(this.state).id === 'sulky' && !this.state.flags.reconciled) || this.reunionUntil > 0;
    b.mode = sulky ? 'sulk' : null;
    if (this.reunionUntil && this.time >= this.reunionUntil) this.party();
  }

  updateAI(dt) {
    const b = this.bird;
    if (this.tutorial || this.transition || this.rub || this.cuddle || this.feather || this.bath || this.concert || this.molt) return;
    if (this.amb.night && b.mode !== 'sleep' && !b.busy && b.where !== 'air' && this.time - this.lastInteraction > TUNING.time.sleepIdleSec * 1000) {
      b.queue(anim('yawn', () => this.voice('yawn', b.f0)), call((bb) => {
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
        // combo tricks (concert, finale) have no tag of their own: only the simple ones here
        const known = [...TRICK_BY_ID.keys()].filter((id) => isUnlocked(this.state, `trick.${id}`) && !TRICK_BY_ID.get(id).combo);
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
      if (Math.random() < 0.3) this.voice('sulk', b.f0);
      return;
    }
    const w = { ...TUNING.bird.idleWeights };
    if (b.where !== 'ground') w.hop = 0;
    if (getMood(this.state).id !== 'radiant') w.sing = 0;
    if (!this.amb.puff) w.puff = 0; // v1.2: puffed up only outdoors in the cold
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
      if (this.visitor && this.visitor.grounded) b.queue(face(this.visitor.x), anim('blink', () => this.voice('chirp', b.f0)));
      else b.flip = !b.flip;
    } else if (pick === 'hop') b.queue(hopTo(this.clampGroundX(b.x + rnd(-26, 26))));
    else if (pick === 'sing') this.sing();
    else if (pick === 'puff') b.queue(anim('pet'), anim('pet'), anim('blink')); // fluffed up, eyes half closed: no hearts, no sound
  }

  sing() {
    const b = this.bird;
    const notes = [];
    for (let i = 0; i < 4; i++) notes.push([Math.floor(Math.random() * 5), 160]);
    b.queue(call(() => {
      this.melody(notes, b.f0);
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
      this.voice('trill', this.bird.f0 * 0.8);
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
    // Rebord de fenêtre: season particles stay behind the glass (die above particlesMaxY)
    const maxY = amb.particlesMaxY;
    const season = maxY != null ? () => ({ groundY: maxY - rnd(0, 24) }) : () => ({});
    if (amb.particles === 'petals' || amb.particles === 'leaves') {
      this.emitAcc += dt;
      const every = (amb.particleEverySec || 2) * 1000;
      if (this.emitAcc >= every) {
        this.emitAcc = 0;
        if (amb.particles === 'petals') p.emit('petal', rnd(-10, 160), -6, 1, season());
        else p.emit('leaf', rnd(-10, 160), -6, 1, { ...season(), frameTag: amb.leafStage });
      }
    } else if (amb.particles === 'snow') {
      this.emitAcc += dt;
      if (this.emitAcc >= 260 && p.count('snow') < 70) {
        this.emitAcc = 0;
        p.emit('snow', rnd(-6, 186), -4, 1, season());
      }
    } else if (amb.particles === 'fireflies') {
      const y0 = maxY != null ? 40 : 160;
      const y1 = maxY != null ? maxY - 10 : 270;
      if (p.count('firefly') < (amb.fireflyMax ?? 7) && Math.random() < dt / 700) p.emit('firefly', rnd(20, 160), rnd(y0, y1), 1, maxY != null ? { kill: 'ground', groundY: maxY } : {});
    }
    // v1.2: breath at rest every 4-7 s, steam over the bath (GDD §4.9)
    const B = TUNING.season.breath;
    this.breathAcc = (this.breathAcc ?? rnd(B.everySec[0], B.everySec[1]) * 1000) - dt;
    if (this.breathAcc <= 0) {
      this.breathAcc = rnd(B.everySec[0], B.everySec[1]) * 1000;
      if (!this.bird.flying && this.bird.where !== 'air') this.breathe();
    }
    if (amb.steam && this.bath && !this.bath.leaving) {
      this.steamAcc = (this.steamAcc || 0) + dt;
      if (this.steamAcc >= TUNING.season.steam.everyMs) {
        this.steamAcc = 0;
        p.emit('steam', this.bath.x + rnd(-8, 8), this.bath.y - 8);
      }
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
    if (this.tutorial || this.bird.mode === 'sleep' || this.bird.flying || this.feather || this.rub || this.concert) return;
    if (this.time < bb.next) return;
    const nb = getNeedBubble(this.state);
    if (!nb) {
      bb.next = this.time + 5000;
      return;
    }
    bb.need = nb.need;
    bb.until = this.time + nb.durationSec * 1000;
    bb.next = this.time + nb.everySec * 1000;
    this.voice('chirp', this.bird.f0 * 0.9);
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

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ photo?: boolean }} [opts] photo: the scene only (no need bubble, ring, hand, fade)
   */
  render(ctx, { photo = false } = {}) {
    const t = this.time;
    const d = this.decor;
    const amb = this.amb;
    // v1.1 props: planter, birdhouse (orchard), treasures shown by the nest
    const props = this.transition && !this.transition.switched ? null : getProps(this.state);
    // v1.2: the season shown (switches once the version of the day is prepared) and its snow caps
    const nature = this.shownNature || amb.nature;
    const cap = snowCapLevel(nature.p.snow);
    const warm = d.indoor ? amb.windowWarm : 0;
    const capOf = (id) => propCap(this.decorId, cap, id);
    drawDecor(ctx, this.decorId, nature, warm);
    if (props && props.birdhouse) {
      const s = propSprite('prop.birdhouse', capOf('prop.birdhouse'));
      drawAt(ctx, s, tagFrame(s, props.birdhouse.tag || BIRDHOUSE_TAG[props.birdhouse.step]), props.birdhouse.pos.x, props.birdhouse.pos.y);
    }
    drawNest(ctx, this.decorId, this.state.phase === 'play' && !this.state.daily.nestClaimed, t, null, cap);
    if (props) {
      for (const it of props.display) drawAt(ctx, getSprite(it.id), 0, it.pos.x, it.pos.y);
    }
    drawPerch(ctx, this.decorId, this.state.perch, t, cap);
    // The feeder stands in front of the perch (at the Pond, both overlap).
    if (this.state.owned.feeder) drawFeeder(ctx, this.decorId, getFeeder(this.state, this.now).active, cap);
    if (amb.fx.includes('pumpkin')) drawAt(ctx, propSprite('prop.pumpkin', capOf('prop.pumpkin')), 0, d.points.pumpkin.x, d.points.pumpkin.y);
    if (amb.fx.includes('cake')) {
      const off = amb.fx.includes('pumpkin') ? 22 : 0;
      drawAt(ctx, getSprite('item.cake'), 0, d.points.pumpkin.x + off, d.points.pumpkin.y);
    }
    if (this.bath) {
      const s = getSprite('prop.bath');
      const frame = s.tags.idle ? s.tags.idle.from + (Math.floor(t / 400) % 2) : 0;
      drawAt(ctx, s, frame, this.bath.x, this.bath.y, { alpha: Math.max(0, this.bath.alpha) });
    }
    // visitor(s), planter and bird sorted by feet y
    const v = this.visitor;
    const actors = [{ y: this.bird.drawY, draw: () => this.bird.render(ctx) }];
    const mate = this.partner.actor;
    if (mate) actors.push({ y: mate.drawY - 0.5, draw: () => mate.render(ctx) }); // behind the main bird when side by side
    if (v) actors.push({ y: v.y, draw: () => v.render(ctx) });
    if (this.concert) for (const a of this.concert.actors) if (!a.gone) actors.push({ y: a.y, draw: () => a.render(ctx) });
    if (props && props.planter) {
      const s = propSprite('prop.planter', capOf('prop.planter'));
      const pl = props.planter;
      actors.push({ y: pl.pos.y, draw: () => drawAt(ctx, s, tagFrame(s, planterTag(pl)), pl.pos.x, pl.pos.y) });
    }
    actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
    if (this.feather) this.renderFeather(ctx);
    drawForeground(ctx, this.decorId, nature, warm);
    this.particles.render(ctx, 'world');
    drawTint(ctx, amb.tint);
    if (this.concert) {
      const dusk = TUNING.time.tint.dusk;
      drawTint(ctx, { color: dusk.color, alpha: dusk.alpha * this.concert.veil });
    }
    this.particles.render(ctx, 'glow');
    if (amb.fx.includes('garland')) {
      const g = getSprite('fx.garland');
      drawSprite(ctx, g, (g.tags.idle ? g.tags.idle.from : 0) + (Math.floor(t / 600) % Math.max(1, g.frames.length)), 0, 20);
    }
    for (const s of this.stars) drawSprite(ctx, getSprite('fx.star'), 0, Math.round(s.x - 8), Math.round(s.y - 4), { alpha: Math.min(1, s.life / 500) });
    if (photo) return;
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
