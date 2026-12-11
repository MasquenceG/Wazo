// Wazo — a wild visitor in the main scene: flies in to one of the 4 points of the
// decor, idles and hops, sometimes moves to another point, then flies away.
// It never leaves while the player is observing it (finger held).

import { Animator } from '../core/animator.js';
import { getSprite } from '../core/assets.js';
import { drawShadow } from '../core/renderer.js';
import { drawAt } from './world.js';

const FLY_SPEED = 95;
const HOP_RANGE = 6; // px around its point (a random walk of hops would drift off narrow spots)
const ROOF_DY = 27; // birdhouse base -> top of its roof (prop.birdhouse 24x32, origin at the bottom)
const rnd = (a, b) => a + Math.random() * (b - a);

export class VisitorActor {
  /**
   * @param {{ id: string, point: number, pos?: {x, y}, staySec: number, still?: boolean }} pick from pickVisitor()
   *   point 4 = the birdhouse roof: `pos` is used and the visitor stays there.
   *   still: no flight to another point (Grand Concert).
   * @param {object} decor decor data (points.visitors, points.ground)
   */
  constructor(pick, decor) {
    this.id = pick.id;
    this.decor = decor;
    const list = decor.points.visitors;
    const own = pick.pos && (pick.point >= list.length || pick.birdhouse);
    // birdhouse: pos = base of prop.birdhouse (24x32); the feet land on its roof
    const roofDy = pick.birdhouse ? ROOF_DY : 0;
    this.points = own ? [{ x: pick.pos.x, y: pick.pos.y - roofDy }] : list;
    this.pointIndex = own ? 0 : pick.point % this.points.length;
    this.hopRange = roofDy ? 3 : HOP_RANGE;
    this.still = !!pick.still;
    this.stayMs = pick.staySec * 1000;
    this.sprite = getSprite(pick.id);
    this.anim = new Animator(this.sprite).play('fly');
    const target = this.points[this.pointIndex];
    const fromLeft = target.x > 90 ? Math.random() < 0.3 : Math.random() < 0.7;
    this.x = fromLeft ? -14 : 194;
    this.y = Math.max(30, target.y - rnd(70, 120));
    this.flip = !fromLeft;
    this.state = 'arriving';
    this.flight = this.makeFlight(target);
    this.timer = rnd(2500, 5000);
    this.held = false;
    this.gone = false;
    this.calledAt = -1;
  }

  makeFlight(target) {
    const d = Math.hypot(target.x - this.x, target.y - this.y);
    return { x0: this.x, y0: this.y, tx: target.x, ty: target.y, t: 0, dur: Math.max(600, (d / FLY_SPEED) * 1000) };
  }

  get grounded() {
    return this.state === 'staying';
  }

  /** Center of the body (ring, hits). */
  center() {
    return { x: this.x, y: this.y - 9 };
  }

  hit(x, y) {
    return x >= this.x - 12 && x <= this.x + 12 && y >= this.y - 22 && y <= this.y + 4;
  }

  /** Start leaving (unless observed). */
  leave() {
    if (this.state === 'leaving' || this.held) return;
    this.state = 'leaving';
    const toRight = this.x > 90;
    this.flip = !toRight;
    this.flight = { x0: this.x, y0: this.y, tx: toRight ? 200 : -20, ty: Math.max(-10, this.y - rnd(80, 130)), t: 0, dur: 1500 };
    this.anim.play('fly');
  }

  update(dt) {
    this.anim.update(dt);
    if (this.state === 'arriving' || this.state === 'leaving' || this.state === 'moving') {
      const f = this.flight;
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const e = 1 - (1 - k) * (1 - k);
      this.x = f.x0 + (f.tx - f.x0) * e;
      this.y = f.y0 + (f.ty - f.y0) * e - (this.state === 'moving' ? Math.sin(Math.PI * k) * 14 : 0);
      if (k >= 1) {
        if (this.state === 'leaving') {
          this.gone = true;
          return;
        }
        this.state = 'staying';
        this.anim.play('idle');
      }
      return;
    }
    // staying
    this.step(dt);
    if (!this.held) this.stayMs -= dt;
    if (this.stayMs <= 0 && !this.held) {
      this.leave();
      return;
    }
    if (this.held) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = rnd(2500, 6000);
    const r = Math.random();
    if (r < 0.55) {
      // little hop in place, staying near its point (branch, wire, stump: never floats off it)
      this.flip = Math.random() < 0.5;
      const dir = this.flip ? -1 : 1;
      const home = this.points[this.pointIndex];
      const nx = Math.max(home.x - this.hopRange, Math.min(home.x + this.hopRange, this.x + dir * rnd(3, 7)));
      this.anim.play('hop', { loop: false, onEnd: () => this.anim.play('idle') });
      this.hop = { x0: this.x, tx: nx, t: 0 };
    } else if (r < 0.75 && this.points.length > 1 && !this.still) {
      let next = Math.floor(Math.random() * this.points.length);
      if (next === this.pointIndex) next = (next + 1) % this.points.length;
      this.pointIndex = next;
      const tg = this.points[next];
      this.flip = tg.x < this.x;
      this.state = 'moving';
      this.flight = this.makeFlight(tg);
      this.anim.play('fly');
    } else {
      this.flip = !this.flip;
    }
  }

  /** Small horizontal slide during a hop. */
  step(dt) {
    if (!this.hop) return;
    this.hop.t += dt;
    const k = Math.min(1, this.hop.t / 200);
    this.x = this.hop.x0 + (this.hop.tx - this.hop.x0) * k;
    if (k >= 1) this.hop = null;
  }

  render(ctx) {
    if (this.state === 'staying') drawShadow(ctx, this.x, this.y, 10);
    drawAt(ctx, this.sprite, this.anim.frame, this.x, this.y, { flip: this.flip });
  }
}
