// Wazo — the partner in the main scene (docs/V1.3.md §4): its three visits, then its quiet
// life around the main bird. It only reads the scene, never blocks an action of the player,
// always gives way, and needs nothing. Rules: src/game/partner.js.

import { TUNING } from '../data/tuning.js';
import { audio } from '../core/audio.js';
import { getPartner, partnerVisitDue } from '../game/store.js';
import { BirdActor, anim, loopFor, call, face, fly, hopTo, wait } from './bird-actor.js';

const P = TUNING.partner;
const BACK_PX = 4; // stands a little behind the main bird
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Best x in [min, max]: as far as `room` px from every x of `avoid`, then as near as possible
 * to `from`. Pure (tested).
 */
export function freeSpot(min, max, avoid, from, room = 27) {
  let best = clamp(Math.round(from), min, max);
  let bestScore = -Infinity;
  for (let x = min; x <= max; x += 3) {
    const gap = avoid.reduce((g, a) => Math.min(g, Math.abs(a - x)), room);
    const score = gap - Math.abs(x - from) * 0.05;
    if (score > bestScore) {
      best = x;
      bestScore = score;
    }
  }
  return best;
}

export class PartnerLife {
  /** @param {object} scene the MainScene (bird and decor ready) */
  constructor(scene) {
    this.s = scene;
    this.actor = null;
    this.visit = null; // { stage, t, end, leaving }
    this.calm = 0;
    this.asked = false; // the naming popup is shown once per opening
    this.idle = rnd(P.idleSec.min, P.idleSec.max) * 1000;
    this.next = rnd(15, 30) * 1000; // first moment together soon after the opening
    if (getPartner(scene.state).here) this.settle();
  }

  get here() {
    return !!this.actor && !this.visit;
  }

  makeActor() {
    const look = getPartner(this.s.state);
    this.actor = new BirdActor({ ramps: look.ramps, equip: {}, f0: look.f0 });
    return this.actor;
  }

  groundY() {
    return this.s.groundY() - BACK_PX;
  }

  /** What stands on the ground now (x): the partner keeps clear of it. */
  obstacles() {
    const s = this.s;
    const pts = s.decor.points;
    const near = (p) => p && Math.abs(p.y - s.groundY()) < 34;
    const out = [pts.feeder, s.planterPos(), s.bath && pts.bath].filter(near).map((p) => p.x);
    if (s.bird.where === 'ground') out.push(s.bird.x);
    const visitors = [s.visitor, ...(s.concert ? s.concert.actors : [])];
    for (const v of visitors) if (v && !v.gone && near(v)) out.push(v.x);
    return out;
  }

  spot(from = 90) {
    const g = this.s.decor.points.ground;
    return freeSpot(g.xMin, g.xMax, this.obstacles(), from);
  }

  /** On the ground at once (opening, new decor). */
  settle() {
    const a = this.actor || this.makeActor();
    a.interrupt();
    a.task = null;
    a.mode = null;
    a.x = this.spot(this.s.perchPoint().x > 90 ? 50 : 130);
    a.y = this.groundY();
    a.where = 'ground';
    a.flip = this.s.bird.x < a.x;
  }

  /** The decor has just changed (black screen). */
  onDecor() {
    if (this.visit) this.endVisit();
    this.calm = 0;
    if (getPartner(this.s.state).here) this.settle();
    else this.actor = null;
  }

  /** The scene is busy with the player: no visit, no moment together. */
  get disturbed() {
    const s = this.s;
    const ui = s.app.ui;
    return !!(s.tutorial || s.transition || s.concert || s.concertQueued || s.bath || s.feather || s.rub || s.cuddle || s.molt || s.observe || s.whistling || s.reunionUntil || ui.popupOpen);
  }

  hearts(n = 1) {
    const hd = this.actor.head();
    this.s.particles.emit('heart', hd.x, hd.y - 4, n);
  }

  sing(notes) {
    const a = this.actor;
    a.queue(call(() => {
      audio.melody(notes, a.f0);
      this.s.particles.emit('note', a.head().x, a.head().y - 2, 2);
    }), loopFor('sing', 760));
  }

  // -- the three visits ---------------------------------------------------------

  startVisit() {
    const s = this.s;
    const ev = s.session.act({ type: 'partnerVisit' }).find((e) => e.type === 'partnerVisit');
    if (!ev) return;
    const a = this.makeActor();
    const b = s.bird;
    const fromLeft = b.x > 90;
    a.x = fromLeft ? -22 : 202;
    a.y = s.groundY() - 120;
    a.where = 'air';
    this.visit = { stage: ev.stage, t: 0, end: (ev.settled ? 9 : P.stagesSec[ev.stage]) * 1000, leaving: false };
    s.app.ui.banner(ev.text);
    s.saying = s.time + 7000;
    const g = s.decor.points.ground;
    const y = this.groundY();
    const tune = [[0, 150], [2, 150], [4, 220]];
    b.interrupt();
    if (ev.stage === 1) {
      a.queue(fly({ x: freeSpot(g.xMin, g.xMax, this.obstacles(), fromLeft ? g.xMin : g.xMax), y }, 'ground'), wait(700), face(b.x), anim('blink'));
      this.sing(tune);
      a.queue(wait(1400), anim('preen'), face(b.x), wait(600));
      this.sing([[4, 150], [2, 220]]);
      b.queue(wait(1700), face(a.x < 90 ? 0 : 180), anim('blink', () => s.voice('chirp', b.f0)));
    } else if (ev.stage === 2) {
      a.queue(fly({ x: freeSpot(g.xMin, g.xMax, this.obstacles(), 90), y }, 'ground'), wait(400), face(b.x));
      b.queue(wait(1800), call(() => s.melody(tune, b.f0)), loopFor('sing', 760), wait(1300), call(() => s.melody(tune, b.f0)), loopFor('sing', 760));
      a.queue(wait(900));
      this.sing(tune);
      a.queue(wait(1300));
      this.sing(tune);
      a.queue(anim('happy', () => this.hearts(1)), anim('preen'));
    } else {
      const bx = clamp(90, g.xMin, g.xMax);
      s.goGround(bx);
      const ax = this.besideX(bx);
      a.queue(wait(500), fly({ x: ax, y }, 'ground'), call(() => {
        a.flip = bx < a.x;
      }), anim('bow'), call(() => {
        s.particles.emit('fluff', a.head().x, a.head().y);
        this.hearts(2);
        b.queue(face(a.x), anim('happy', () => s.voice('trill', b.f0)), call(() => s.particles.emit('heart', b.head().x, b.head().y - 4, 3)));
      }), wait(900));
      this.sing(tune);
      a.queue(anim('happy'));
    }
  }

  updateVisit(dt) {
    const v = this.visit;
    v.t += dt;
    if (v.t < v.end) return;
    if (v.stage >= 3) {
      this.endVisit();
      return;
    }
    const a = this.actor;
    if (!v.leaving) {
      if (this.s.observe || a.flying) return;
      v.leaving = true;
      a.interrupt();
      const right = a.x > 90;
      a.queue(fly({ x: right ? 206 : -26, y: a.y - 130 }, 'free'), call(() => {
        v.gone = true;
      }));
    } else if (v.gone) this.endVisit();
  }

  endVisit() {
    const settled = this.visit && this.visit.stage >= 3;
    this.visit = null;
    this.calm = 0;
    if (!settled) this.actor = null;
  }

  // -- life together --------------------------------------------------------------

  /** x beside the main bird (at bx), inside the ground, on the freer side. */
  besideX(bx) {
    const g = this.s.decor.points.ground;
    const side = this.actor.x < bx ? -1 : 1;
    const x = bx + side * P.besidePx;
    return x >= g.xMin - 4 && x <= g.xMax + 4 ? x : bx - side * P.besidePx;
  }

  /** Place next to the main bird, or null (narrow perch, in flight). */
  beside() {
    const s = this.s;
    const b = s.bird;
    if (b.where === 'ground') return { x: this.besideX(b.x), y: this.groundY(), where: 'ground' };
    if (b.where === 'perch' && P.widePerches.includes(s.state.perch)) {
      const p = s.perchPoint();
      const side = p.x + P.besidePx + 14 <= 176 ? 1 : -1;
      return { x: p.x + side * P.besidePx, y: p.y, where: 'perch' };
    }
    return null;
  }

  goTo(at) {
    const a = this.actor;
    if (a.where === at.where && at.where === 'ground') a.queue(hopTo(Math.round(at.x)));
    else if (a.where !== at.where || Math.abs(a.x - at.x) > 2) a.queue(fly(at, at.where));
  }

  goHome() {
    this.goTo({ x: this.spot(this.actor.x), y: this.groundY(), where: 'ground' });
  }

  together() {
    const a = this.actor;
    const b = this.s.bird;
    let at = this.beside();
    const v = this.s.visitor;
    if (at && v && !v.gone && Math.abs(v.x - at.x) < 22 && Math.abs(v.y - at.y) < 34) at = null; // a visitor has the place
    a.interrupt();
    if (at) this.goTo(at);
    a.queue(call(() => {
      a.flip = b.x < a.x;
      // the main bird may have been called elsewhere meanwhile
      const close = !!at && Math.abs(a.x - b.x) <= P.besidePx + 6 && a.where === b.where;
      if (this.disturbed || b.busy || b.mode) return;
      this.moment(close);
    }), wait(5200), call(() => {
      if (a.where === 'perch' && a.mode !== 'sleep') this.goHome();
    }));
  }

  moment(close) {
    const s = this.s;
    const a = this.actor;
    const b = s.bird;
    const kind = close ? ['duet', 'preen', 'gift', 'snuggle'][Math.floor(Math.random() * 4)] : 'duet';
    b.queue(call(() => {
      b.flip = a.x < b.x;
    }));
    if (kind === 'duet') {
      const notes = [];
      for (let i = 0; i < 4; i++) notes.push([Math.floor(Math.random() * 5), 160]);
      b.queue(call(() => {
        s.melody(notes, b.f0);
        s.particles.emit('note', b.head().x, b.head().y - 2, 2);
      }), loopFor('sing', 700));
      s.later(860, () => {
        if (this.actor !== a || a.mode === 'sleep') return;
        audio.melody(notes, a.f0);
        s.particles.emit('note', a.head().x, a.head().y - 2, 2);
        if (!a.flying) a.play('sing', false);
      });
      return;
    }
    if (kind === 'preen') {
      a.play('preen', false);
      b.queue(loopFor('pet', 1400), anim('blink'));
    } else if (kind === 'gift') {
      a.play('bow', false);
      s.particles.emit('fluff', a.head().x, a.head().y);
      b.queue(anim('happy', () => s.voice('piou', b.f0)));
    } else {
      a.play('pet', false);
      b.queue(anim('pet'), anim('blink'));
    }
    s.later(500, () => {
      if (this.actor === a) this.hearts(1);
    });
  }

  updateLife(dt) {
    const s = this.s;
    const a = this.actor;
    const b = s.bird;
    // nap side by side with the main bird
    if (b.mode === 'sleep') {
      if (a.mode === 'sleep') {
        if (Math.random() < dt / 2200) s.particles.emit('zzz', a.head().x + 4, a.head().y);
        return;
      }
      if (a.busy) return;
      if (!this.napping) {
        this.napping = true;
        const at = this.beside();
        if (at) this.goTo(at);
        a.queue(face(b.x), anim('yawn'), call(() => {
          if (b.mode === 'sleep') a.mode = 'sleep';
        }));
      }
      return;
    }
    this.napping = false;
    if (a.mode === 'sleep') {
      a.mode = null;
      a.queue(anim('yawn'), wait(1500), call(() => this.goHome()));
      return;
    }
    if (a.busy) return;
    // gives way: bath, visitor, or the main bird itself coming down beside it
    if (a.where === 'ground') {
      const g = s.decor.points.ground;
      if (this.obstacles().some((x) => Math.abs(x - a.x) < 17)) {
        const x = this.spot(a.x);
        if (Math.abs(x - a.x) > 6) {
          a.queue(hopTo(clamp(x, g.xMin, g.xMax)));
          return;
        }
      }
    }
    if (this.disturbed) return;
    this.next -= dt;
    if (this.next <= 0 && !b.busy && !b.mode && b.where !== 'air' && !s.app.ui.drawerOpen) {
      this.next = rnd(P.interactSec.min, P.interactSec.max) * 1000;
      this.together();
      return;
    }
    this.idle -= dt;
    if (this.idle > 0) return;
    this.idle = rnd(P.idleSec.min, P.idleSec.max) * 1000;
    const r = Math.random();
    if (r < 0.35) a.queue(anim('blink'));
    else if (r < 0.55) a.queue(anim('preen'));
    else if (r < 0.7) a.queue(face(b.x), anim('blink'));
    else if (a.where === 'ground' && r < 0.85) a.queue(hopTo(this.spot(a.x + rnd(-40, 40))));
    else if (a.where === 'ground' && r < 0.95) a.queue(anim('eat')); // pecks at the ground
    else a.flip = !a.flip;
  }

  update(dt) {
    const s = this.s;
    if (s.tutorial || s.transition) return;
    const a = this.actor;
    if (a) {
      a.sway = s.bird.sway;
      a.update(dt);
    }
    if (this.visit) {
      this.updateVisit(dt);
      return;
    }
    if (a && !this.asked && !getPartner(s.state).named) {
      this.calm = this.disturbed || s.app.ui.drawerOpen ? 0 : this.calm + dt;
      if (this.calm > 1500) {
        this.asked = true;
        s.app.ui.partnerNamePopup();
      }
    }
    if (a) {
      this.updateLife(dt);
      return;
    }
    if (this.disturbed || s.app.ui.drawerOpen || s.bird.mode || s.bird.flying) {
      this.calm = 0;
      return;
    }
    this.calm += dt;
    if (this.calm < P.visitAfterSec * 1000) return;
    this.calm = 0;
    if (partnerVisitDue(s.state, s.now)) this.startVisit();
  }

  onEvents(events) {
    const s = this.s;
    const a = this.actor;
    if (!a) return;
    for (const ev of events) {
      if (ev.type === 'whistle' && a.mode !== 'sleep' && !this.visit) {
        s.later(1700, () => {
          if (this.actor !== a || a.mode === 'sleep') return;
          audio.voice('trill', a.f0);
          s.particles.emit('note', a.head().x, a.head().y - 2, 2);
        });
      } else if (ev.type === 'partnerNamed') {
        a.setVoice(getPartner(s.state).f0);
        a.interrupt();
        a.queue(anim('happy', () => audio.voice('trill', a.f0)));
        this.hearts(3);
      }
    }
  }

  /** A tap on it: it hops and chirps, nothing more. */
  tap(x, y) {
    const a = this.actor;
    if (!a || a.flying || !a.hit(x, y)) return false;
    if (a.mode === 'sleep') {
      this.s.particles.emit('zzz', a.head().x + 4, a.head().y);
      return true;
    }
    if (!a.busy) a.queue(anim('hop'));
    audio.voice('piou', a.f0);
    return true;
  }
}
