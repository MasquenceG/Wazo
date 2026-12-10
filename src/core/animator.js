/**
 * Plays the tags of a sprite (see assets.js getSprite):
 *   const a = new Animator(sprite).play('idle');
 *   a.update(dtMs); drawSprite(ctx, sprite, a.frame, x, y);
 * Directions follow Aseprite: forward, reverse (starts from `to`), pingpong
 * without repeating the ends (1,2,3,4,3,2,1,2...).
 */

const warned = new Set();

/**
 * Frame sequence of a tag.
 * Looping pingpong 0..3 → [0,1,2,3,2,1]; one-shot pingpong → [0,1,2,3,2,1,0].
 */
export function tagSequence(from, to, dir = 'forward', loop = true) {
  const fwd = [];
  for (let f = from; f <= to; f++) fwd.push(f);
  if (dir === 'reverse') return fwd.reverse();
  if (dir === 'pingpong' && fwd.length > 1) {
    const back = fwd.slice(0, -1).reverse(); // to-1 .. from
    return loop ? fwd.concat(back.slice(0, -1)) : fwd.concat(back);
  }
  return fwd;
}

export class Animator {
  constructor(sprite) {
    this.sprite = sprite;
    this.tag = null;
    this.frame = 0;
    this.done = false;
    this.loop = true;
    this.speed = 1;
    this.onEnd = null;
    this._seq = [0];
    this._i = 0;
    this._t = 0;
  }

  /** Swaps the sprite (e.g. recoloured version) keeping the current tag and position. */
  setSprite(sprite) {
    this.sprite = sprite;
    if (this.tag && sprite && sprite.tags && sprite.tags[this.tag]) {
      const i = this._i;
      const t = this._t;
      const { loop, onEnd, speed } = this;
      const done = this.done;
      this.play(this.tag, { loop, onEnd, speed });
      this._i = Math.min(i, this._seq.length - 1);
      this._t = t;
      this.frame = this._seq[this._i];
      this.done = done;
    }
    return this;
  }

  /**
   * Starts a tag from its first frame. Missing tag → `idle` (or frame 0) + console.warn once.
   * @param {string} tag
   * @param {{loop?:boolean, onEnd?:Function, speed?:number}} [opts]
   */
  play(tag, { loop = true, onEnd = null, speed = 1 } = {}) {
    const tags = (this.sprite && this.sprite.tags) || {};
    let def = tags[tag];
    if (!def) {
      const key = `${this.sprite && this.sprite.id}:${tag}`;
      if (!warned.has(key)) {
        warned.add(key);
        console.warn(`[animator] tag « ${tag} » absent de ${this.sprite && this.sprite.id} : repli sur idle`);
      }
      def = tags.idle || { from: 0, to: 0, dir: 'forward' };
    }
    this.tag = tag;
    this.loop = loop;
    this.onEnd = onEnd;
    this.speed = speed;
    this._seq = tagSequence(def.from, def.to, def.dir, loop);
    this._i = 0;
    this._t = 0;
    this.frame = this._seq[0];
    this.done = false;
    return this;
  }

  /** Index of the current frame inside the tag sequence. */
  get index() {
    return this._i;
  }

  frameMs(f) {
    const fr = this.sprite && this.sprite.frames && this.sprite.frames[f];
    return fr && fr.ms > 0 ? fr.ms : 100;
  }

  update(dtMs) {
    if (this.done || !this._seq.length) return this;
    this._t += dtMs * this.speed;
    let guard = 0;
    while (!this.done && guard++ < 1000) {
      const ms = this.frameMs(this.frame);
      if (this._t < ms) break;
      this._t -= ms;
      if (this._i + 1 < this._seq.length) {
        this._i++;
      } else if (this.loop) {
        this._i = 0;
      } else {
        this.done = true;
        this._t = 0;
        const cb = this.onEnd;
        this.onEnd = null;
        if (cb) cb(this);
        break;
      }
      this.frame = this._seq[this._i];
    }
    return this;
  }
}
