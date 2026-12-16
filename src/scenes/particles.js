// Wazo — light particle system (hearts, notes, crumbs, drops, season particles...).
// Particles are centered on (x, y), positions rounded at draw time.

import { getSprite } from '../core/assets.js';
import { drawSprite } from '../core/renderer.js';

const rnd = (a, b) => a + Math.random() * (b - a);

const KINDS = {
  heart: () => ({ sprite: 'fx.heart', vx: rnd(-4, 4), vy: rnd(-26, -18), life: 1300, sway: 5, swayHz: 1.5 }),
  note: () => ({ sprite: 'fx.note', vx: rnd(-3, 6), vy: rnd(-22, -14), life: 1400, sway: 4, swayHz: 1.2 }),
  zzz: () => ({ sprite: 'fx.zzz', vx: rnd(2, 6), vy: rnd(-10, -7), life: 1800, sway: 2, swayHz: 0.8 }),
  sparkle: () => ({ sprite: 'fx.sparkle', vx: 0, vy: 0, life: 480, animMs: 80 }),
  crumb: () => ({ color: Math.random() < 0.5 ? '#ecd29b' : '#d9a066', vx: rnd(-18, 18), vy: rnd(-30, -10), ay: 140, life: 650 }),
  drop: () => ({ sprite: 'fx.drop', vx: rnd(-26, 26), vy: rnd(-48, -24), ay: 150, life: 700 }),
  petal: () => ({ sprite: 'fx.petal', vx: rnd(4, 10), vy: rnd(12, 20), life: 22000, sway: 7, swayHz: 0.6, kill: 'ground' }),
  leaf: () => ({ sprite: 'fx.leaf', vx: rnd(-6, 8), vy: rnd(14, 22), life: 22000, sway: 9, swayHz: 0.5, kill: 'ground' }),
  snow: () => ({ sprite: 'fx.snow', vx: rnd(-3, 3), vy: rnd(10, 20), life: 30000, sway: 3, swayHz: 0.7, kill: 'ground' }),
  firefly: () => ({ sprite: 'fx.firefly', vx: rnd(-6, 6), vy: rnd(-4, 4), life: rnd(6000, 11000), wander: true, blink: true, glow: true }),
  floatHeart: () => ({ sprite: 'fx.heart', vx: rnd(-3, 3), vy: rnd(-12, -8), life: 9000, sway: 6, swayHz: 0.4, fadeIn: 600 }),
  fluff: () => ({ sprite: 'acc.head.fluff', vx: rnd(14, 22), vy: rnd(-26, -18), life: 2600, sway: 6, swayHz: 1 }),
  // v1.1: bubble bath (fx.bubble 6x6)
  bubble: () => ({ sprite: 'fx.bubble', vx: rnd(-4, 4), vy: rnd(-18, -10), life: rnd(1400, 2200), sway: 4, swayHz: 1.1 }),
  // v1.2 (GDD §4.9), no sprite: the bird's breath in the cold (3 px #ffffff α 0.7, forward 6 px,
  // up 4 px, spreading, gone in 0.9 s; pass vx: −6.7 when he faces left) and the steam of the bath
  breath: () => ({ color: '#ffffff', alpha0: 0.7, puff: true, vx: 6.7, vy: -4.4, life: 900 }),
  steam: () => ({ color: '#ffffff', alpha0: 0.5, vx: 0, vy: -rnd(8, 12), life: 1200, sway: 2, swayHz: rnd(0.6, 1) }),
};

export class Particles {
  constructor() {
    this.list = [];
    this.groundY = 300;
  }

  clear() {
    this.list.length = 0;
  }

  /** Add `n` particles of a kind around (x, y). extra overrides fields. */
  emit(kind, x, y, n = 1, extra = {}) {
    const make = KINDS[kind];
    if (!make) return;
    for (let i = 0; i < n; i++) {
      const p = { kind, x: x + (n > 1 ? rnd(-6, 6) : 0), y, t: 0, phase: Math.random() * Math.PI * 2, groundY: this.groundY + rnd(-14, 18), ...make(), ...extra };
      p.maxLife = p.life;
      this.list.push(p);
    }
  }

  count(kind) {
    let n = 0;
    for (const p of this.list) if (p.kind === kind) n++;
    return n;
  }

  update(dt) {
    const s = dt / 1000;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      p.life -= dt;
      if (p.wander) {
        p.vx += rnd(-20, 20) * s;
        p.vy += rnd(-20, 20) * s;
        p.vx = Math.max(-8, Math.min(8, p.vx));
        p.vy = Math.max(-6, Math.min(6, p.vy));
      }
      if (p.ay) p.vy += p.ay * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      const dead = p.life <= 0 || p.y > 330 || p.y < -20 || p.x < -20 || p.x > 200 || (p.kill === 'ground' && p.y > p.groundY);
      if (dead) this.list.splice(i, 1);
    }
  }

  /** layer: 'world' (before the tint) or 'glow' (after it: fireflies shine at night). */
  render(ctx, layer = 'world') {
    for (const p of this.list) {
      if (!!p.glow !== (layer === 'glow')) continue;
      let alpha = Math.min(1, p.life / 400);
      if (p.fadeIn) alpha = Math.min(alpha, p.t / p.fadeIn);
      if (p.blink) alpha *= 0.45 + 0.55 * Math.max(0, Math.sin(p.t / 260 + p.phase));
      const x = p.x + (p.sway ? Math.sin((p.t / 1000) * p.swayHz * Math.PI * 2 + p.phase) * p.sway : 0);
      if (p.color) {
        if (p.alpha0 != null) alpha = p.alpha0 * (p.puff ? Math.max(0, p.life / p.maxLife) : alpha);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.puff) {
          // 3 pixels that spread out (1 → 3 px apart) while the puff fades
          const k = 1 - Math.max(0, p.life / p.maxLife);
          const sp = 1 + Math.round(2 * k);
          const dir = p.vx < 0 ? -1 : 1;
          ctx.fillRect(Math.round(x), Math.round(p.y), 1, 1);
          ctx.fillRect(Math.round(x + dir * sp), Math.round(p.y - 1), 1, 1);
          ctx.fillRect(Math.round(x + dir * (sp - 1)), Math.round(p.y + sp - 1), 1, 1);
        } else {
          ctx.fillRect(Math.round(x), Math.round(p.y), 1, 1);
        }
        ctx.globalAlpha = 1;
        continue;
      }
      const sp = getSprite(p.sprite);
      let frame = p.animMs ? Math.floor(p.t / p.animMs) % sp.frames.length : 0;
      if (p.frameTag && sp.tags[p.frameTag]) frame = sp.tags[p.frameTag].from; // fx.leaf golden / russet (v1.2)
      drawSprite(ctx, sp, frame, Math.round(x - sp.frameW / 2), Math.round(p.y - sp.frameH / 2), { alpha });
    }
  }
}
