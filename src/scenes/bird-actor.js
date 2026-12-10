// Wazo — the bird on screen: position, animations, accessories and a small task
// queue (fly, hop, play a tag, wait...). Decisions (AI, interactions) live in the
// scenes; this file only knows how to move and animate.

import { Animator } from '../core/animator.js';
import { getRecolored } from '../core/assets.js';
import { audio } from '../core/audio.js';
import { drawBird } from './world.js';

const HOP_STEP = 9; // px per hop on the ground
const HOP_MS = 280; // hop tag: 4 x 70 ms
const FLY_SPEED = 110; // px/s

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------------------
// Tasks: { start?(b), update(b, dt) -> done, end?(b), keep?: true (not interrupted) }

/** Play a tag once. */
export const anim = (tag, onStart = null) => ({
  start(b) {
    b.play(tag, false);
    if (onStart) onStart(b);
  },
  update(b) {
    return b.anim.done;
  },
});

/** Loop a tag for `ms`. */
export const loopFor = (tag, ms) => ({
  t: 0,
  start(b) {
    b.play(tag, true);
  },
  update(b, dt) {
    this.t += dt;
    return this.t >= ms;
  },
});

/** Rest (base animation) for `ms`. */
export const wait = (ms) => ({
  t: 0,
  start(b) {
    b.play(b.baseTag(), true);
  },
  update(b, dt) {
    this.t += dt;
    return this.t >= ms;
  },
});

/** Run a function. */
export const call = (fn) => ({
  update(b) {
    fn(b);
    return true;
  },
});

/** Turn towards x. */
export const face = (x) => call((b) => {
  if (Math.abs(x - b.x) > 1) b.flip = x < b.x;
});

/** Fly to a point (target read at start); `where` = 'perch' | 'ground' | 'free'. */
export function fly(getTarget, where) {
  return {
    keep: true,
    start(b) {
      const tg = typeof getTarget === 'function' ? getTarget() : getTarget;
      this.x0 = b.x;
      this.y0 = b.y;
      this.tx = tg.x;
      this.ty = tg.y;
      const d = Math.hypot(this.tx - this.x0, this.ty - this.y0);
      this.dur = clamp((d / FLY_SPEED) * 1000, 420, 1700);
      this.arc = Math.min(26, d * 0.3);
      this.t = 0;
      b.where = 'air';
      if (Math.abs(this.tx - this.x0) > 1) b.flip = this.tx < this.x0;
      b.play('fly', true);
      if (d > 4) audio.sfx('whoosh');
    },
    update(b, dt) {
      this.t += dt;
      const k = Math.min(1, this.t / this.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
      b.x = this.x0 + (this.tx - this.x0) * e;
      b.y = this.y0 + (this.ty - this.y0) * e - Math.sin(Math.PI * k) * this.arc;
      if (k < 1) return false;
      b.x = this.tx;
      b.y = this.ty;
      b.where = where;
      return true;
    },
  };
}

/** Hop along the ground to x (several hops). */
export function hopTo(tx) {
  return {
    start(b) {
      this.tx = tx;
      this.next(b);
    },
    next(b) {
      const d = this.tx - b.x;
      if (Math.abs(d) < 1) {
        this.finished = true;
        return;
      }
      b.flip = d < 0;
      this.from = b.x;
      this.to = b.x + Math.sign(d) * Math.min(HOP_STEP, Math.abs(d));
      this.t = 0;
      b.play('hop', false);
    },
    update(b, dt) {
      if (this.finished) return true;
      this.t += dt;
      b.x = this.from + (this.to - this.from) * Math.min(1, this.t / HOP_MS);
      if (b.anim.done) {
        b.x = this.to;
        this.next(b);
      }
      return !!this.finished;
    },
  };
}

// ---------------------------------------------------------------------------

export class BirdActor {
  /**
   * @param {{ ramps: object, equip: {head, neck}, f0?: number }} look
   */
  constructor({ ramps, equip, f0 = 2600 }) {
    this.sprite = getRecolored('bird', ramps);
    this.anim = new Animator(this.sprite).play('idle');
    this.equip = { head: null, neck: null, ...equip };
    this.f0 = f0;
    this.x = 90;
    this.y = 268;
    this.flip = false;
    this.where = 'ground'; // 'perch' | 'ground' | 'air' | 'free'
    this.sway = 0; // perch sway offset (set by the scene)
    this.tasks = [];
    this.task = null;
    this.mode = null; // null | 'sleep' | 'sulk' | 'pet' (rubbed / melting / cuddle)
    this.visible = true;
    this.lastBell = 0;
    this.clock = 0;
  }

  setLook(ramps, equip) {
    if (ramps) {
      this.sprite = getRecolored('bird', ramps);
      this.anim.setSprite(this.sprite);
    }
    if (equip) this.equip = { ...this.equip, ...equip };
  }

  setVoice(f0) {
    this.f0 = f0;
  }

  // -- tasks ----------------------------------------------------------------

  get busy() {
    return !!this.task || this.tasks.length > 0;
  }

  get flying() {
    return this.where === 'air';
  }

  queue(...tasks) {
    this.tasks.push(...tasks.filter(Boolean));
    return this;
  }

  /** Drop queued tasks (a flight in progress finishes). */
  interrupt() {
    this.tasks = [];
    if (this.task && !this.task.keep) this.task = null;
    return this;
  }

  // -- animation ------------------------------------------------------------

  baseTag() {
    if (this.mode === 'sleep') return 'sleep';
    if (this.mode === 'sulk') return 'sulk';
    if (this.mode === 'pet') return 'pet';
    return 'idle';
  }

  play(tag, loop = true) {
    if (loop && this.anim.tag === tag && this.anim.loop && !this.anim.done) return;
    this.anim.play(tag, { loop });
    if (tag === 'hop' && this.equip.neck === 'acc.neck.bell' && this.clock - this.lastBell > 450) {
      this.lastBell = this.clock;
      audio.sfx('bell');
    }
  }

  update(dt) {
    this.clock += dt;
    this.anim.update(dt);
    if (!this.task && this.tasks.length) {
      this.task = this.tasks.shift();
      if (this.task.start) this.task.start(this);
    }
    if (this.task) {
      if (this.task.update(this, dt)) {
        if (this.task.end) this.task.end(this);
        this.task = null;
        if (!this.tasks.length) this.play(this.baseTag(), true);
      }
      return;
    }
    const base = this.baseTag();
    if (this.anim.tag !== base || this.anim.done) this.play(base, true);
  }

  // -- geometry -------------------------------------------------------------

  get drawY() {
    return this.y + (this.where === 'perch' ? this.sway : 0);
  }

  /** Point on the body (feeding, petting, distances). */
  body() {
    return { x: this.x, y: this.drawY - 16 };
  }

  /** Head point (bubbles, feather catch). */
  head() {
    return { x: this.x + (this.flip ? -5 : 5), y: this.drawY - 28 };
  }

  /** Hit test of the body (generous for fingers). */
  hit(x, y, pad = 0) {
    const fy = this.drawY;
    return x >= this.x - 15 - pad && x <= this.x + 15 + pad && y >= fy - 36 - pad && y <= fy + 3 + pad;
  }

  /** Distance from a point to the body box. */
  distance(x, y) {
    const fy = this.drawY;
    const dx = Math.max(this.x - 14 - x, 0, x - (this.x + 14));
    const dy = Math.max(fy - 34 - y, 0, y - fy);
    return Math.hypot(dx, dy);
  }

  render(ctx, { shadowY = null } = {}) {
    if (!this.visible) return;
    const grounded = this.where === 'ground' || this.where === 'free';
    drawBird(ctx, this.sprite, this.anim.frame, this.x, this.drawY, {
      flip: this.flip,
      equip: this.equip,
      shadow: grounded || shadowY != null,
      shadowY: grounded ? null : shadowY,
    });
  }
}
