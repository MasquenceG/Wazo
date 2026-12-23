/**
 * Shared helpers of the mini-games (Contract 3, docs/ARCHITECTURE.md):
 * texts, HUD, dt-driven timeline (no setTimeout: pause = no update), particles,
 * bird actor (drawn through host.drawBird), 3-2-1 countdown, code-drawn pixel
 * sprites. Nothing here touches the DOM except an offscreen canvas for
 * code-drawn sprites (skipped under node).
 */
import { Animator } from '../core/animator.js';
import { drawSprite } from '../core/renderer.js';
import { t, hasText, format } from '../game/text.js';

export const MAX_DT = 100; // ms

/** dt in ms, clamped to [0, MAX_DT] (NaN → 0). */
export function clampDt(dtMs) {
  const dt = Number(dtMs);
  if (!(dt > 0)) return 0;
  return dt > MAX_DT ? MAX_DT : dt;
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** First frame of a tag (fixed-state sprites: mg.pot closed/lifted, mg.flower off/on). */
export function tagFrame(sprite, tag) {
  const def = sprite && sprite.tags && sprite.tags[tag];
  return def ? def.from : 0;
}

/** Does the sprite have this tag? (v1.1 tags such as bird `wave` may not be there yet.) */
export function hasTag(sprite, tag) {
  return !!(sprite && sprite.tags && sprite.tags[tag]);
}

// ---------------------------------------------------------------------------
// Texts
// ---------------------------------------------------------------------------

/**
 * Texts not (yet) in src/data/texts.js (keys relative to `minigames.`). A key
 * present in texts.js always wins, so the Dev Systèmes can move them there.
 */
export const FALLBACK_TEXTS = {
  count: '{n}…',
  go: "C'est parti !",
  'berries.gold': 'Graine dorée ! +{n}',
  'berries.streak': 'Série de {count} ! +{n}',
  'berries.dizzy': 'Ouille, ça tourne…',
  'berries.end': 'Quelle récolte !',
  'echo.listen': 'Écoute bien…',
  'echo.yourTurn': 'À toi !',
  'echo.good': 'Bravo !',
  'hide.watch': 'Regarde bien…',
  'hide.choose': 'Où est {name} ?',
  'hide.end': 'Bravo ! {found} / {max}',
  'hide.perfect': '{max} sur {max} ! Bravo !',
};

/**
 * Text resolver of a game: txt('echo.joker', vars) → minigames.echo.joker of
 * texts.js, else FALLBACK_TEXTS. {name} / pronoun come from host.bird (optional).
 */
export function makeText(host) {
  const bird = (host && host.bird) || {};
  const base = { name: bird.name || 'Wazo', pronoun: bird.pronoun || 'il' };
  return (key, vars = {}) => {
    const all = { ...base, ...vars };
    const full = `minigames.${key}`;
    if (hasText(full)) return t(full, all);
    const raw = FALLBACK_TEXTS[key];
    if (raw == null) return '';
    return format(raw, all);
  };
}

// ---------------------------------------------------------------------------
// HUD (host.setHud), deduplicated
// ---------------------------------------------------------------------------

/**
 * host.setHud({ left, right, message }) — `message` is an optional short centred
 * line (countdown, « Oups ! »…); '' hides it.
 */
export function createHud(host) {
  const cur = { left: '', right: '', message: '' };
  let msgMs = 0;
  const push = () => {
    if (host && typeof host.setHud === 'function') host.setHud({ ...cur });
  };
  const hud = {
    set(fields) {
      let changed = false;
      for (const k of ['left', 'right', 'message']) {
        if (fields[k] === undefined) continue;
        const v = fields[k] == null ? '' : String(fields[k]);
        if (cur[k] !== v) {
          cur[k] = v;
          changed = true;
        }
      }
      if (changed) push();
    },
    /** Shows a message; ms > 0 → cleared after ms of game time, 0 → stays. */
    say(message, ms = 0) {
      msgMs = ms > 0 ? ms : 0;
      hud.set({ message });
    },
    update(dt) {
      if (msgMs > 0) {
        msgMs -= dt;
        if (msgMs <= 0) {
          msgMs = 0;
          hud.set({ message: '' });
        }
      }
    },
    get current() {
      return { ...cur };
    },
  };
  return hud;
}

// ---------------------------------------------------------------------------
// Timeline: delayed calls in game time (paused when update is not called)
// ---------------------------------------------------------------------------

export function createTimeline() {
  let now = 0;
  let seq = 0;
  let items = [];
  return {
    after(ms, fn) {
      items.push({ at: now + Math.max(0, ms), fn, id: ++seq });
      return seq;
    },
    cancel(id) {
      items = items.filter((i) => i.id !== id);
    },
    clear() {
      items = [];
    },
    update(dt) {
      now += dt;
      for (let guard = 0; guard < 1000; guard++) {
        let best = -1;
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.at > now) continue;
          if (best < 0 || it.at < items[best].at || (it.at === items[best].at && it.id < items[best].id)) best = i;
        }
        if (best < 0) break;
        const [it] = items.splice(best, 1);
        it.fn();
      }
    },
    get pending() {
      return items.length;
    },
    get now() {
      return now;
    },
  };
}

// ---------------------------------------------------------------------------
// Particles (fx.heart, fx.note, fx.sparkle, dust)
// ---------------------------------------------------------------------------

export function createParticles(host) {
  const list = [];
  const rand = () => host.rand();
  const get = (id) => host.sprites.getSprite(id);

  function spawn(p) {
    const part = { x: 0, y: 0, vx: 0, vy: 0, ay: 0, life: 1000, age: 0, fade: 350, flip: false, frame: 0, anim: null, sprite: null, color: null, size: 1, ...p };
    list.push(part);
    return part;
  }

  function animated(id) {
    const sprite = get(id);
    const tags = Object.keys(sprite.tags || {});
    if (!tags.length) return { sprite, anim: null };
    const tag = tags[0];
    const def = sprite.tags[tag];
    return { sprite, anim: def.to > def.from ? new Animator(sprite).play(tag) : null };
  }

  return {
    spawn,
    hearts(x, y, n = 3) {
      const sprite = get('fx.heart');
      for (let i = 0; i < n; i++) {
        spawn({ sprite, x: x + (rand() * 16 - 8), y: y + (rand() * 6 - 3), vx: rand() * 16 - 8, vy: -22 - rand() * 16, life: 1100 + rand() * 400, sway: rand() * 6 });
      }
    },
    sparkles(x, y, n = 4, spread = 10) {
      for (let i = 0; i < n; i++) {
        const { sprite, anim } = animated('fx.sparkle');
        const a = rand() * Math.PI * 2;
        const r = rand() * spread;
        spawn({ sprite, anim, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14 - 6, life: 500 + rand() * 300, fade: 200 });
      }
    },
    note(x, y, dir = 1) {
      spawn({ sprite: get('fx.note'), x, y, vx: dir * (6 + rand() * 6), vy: -26 - rand() * 8, life: 900, fade: 300, sway: 4 });
    },
    dust(x, y, n = 6, color = '#efe1c0') {
      for (let i = 0; i < n; i++) {
        const a = Math.PI + rand() * Math.PI; // upward half
        spawn({ color, size: rand() < 0.4 ? 2 : 1, x: x + (rand() * 16 - 8), y, vx: Math.cos(a) * (12 + rand() * 18), vy: Math.sin(a) * (8 + rand() * 12), ay: 40, life: 380 + rand() * 200, fade: 200 });
      }
    },
    /** Sparkles turning around a point (dizzy bird): returns nothing, they live `ms`. */
    orbit(x, y, n = 3, ms = 800) {
      for (let i = 0; i < n; i++) {
        const { sprite, anim } = animated('fx.sparkle');
        spawn({ sprite, anim, cx: x, cy: y, orbitA: (i / n) * Math.PI * 2, x, y, life: ms, fade: 150 });
      }
    },
    update(dt) {
      const s = dt / 1000;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life) {
          list.splice(i, 1);
          continue;
        }
        if (p.orbitA != null) {
          p.orbitA += s * 7;
          p.x = p.cx + Math.cos(p.orbitA) * 9;
          p.y = p.cy + Math.sin(p.orbitA) * 3;
        } else {
          p.vy += p.ay * s;
          // sway ≈ amplitude in px of a gentle side-to-side drift
          p.x += p.vx * s + (p.sway ? Math.cos(p.age / 160) * p.sway * 6 * s : 0);
          p.y += p.vy * s;
        }
        if (p.anim) {
          p.anim.update(dt);
          p.frame = p.anim.frame;
        }
      }
    },
    render(ctx) {
      for (const p of list) {
        const alpha = clamp((p.life - p.age) / p.fade, 0, 1);
        if (p.sprite) {
          drawSprite(ctx, p.sprite, p.frame, Math.round(p.x - p.sprite.frameW / 2), Math.round(p.y - p.sprite.frameH / 2), { alpha, flip: p.flip });
        } else if (p.color) {
          const prev = ctx.globalAlpha;
          ctx.globalAlpha = prev * alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          ctx.globalAlpha = prev;
        }
      }
    },
    clear() {
      list.length = 0;
    },
    get count() {
      return list.length;
    },
  };
}

// ---------------------------------------------------------------------------
// Bird actor (host.bird.sprite + host.drawBird)
// ---------------------------------------------------------------------------

/**
 * play(tag, { loop, then, speed, onEnd }): one-shot by default, then back to
 * `then` (default 'idle', looped). loop(tag): looped tag (no restart if already on it).
 * Idle: blinks now and then.
 */
export function createBird(host, { x = 90, y = 200, flip = false } = {}) {
  const anim = new Animator(host.bird.sprite).play('idle');
  let blinkMs = 1500 + host.rand() * 2500;
  const bird = {
    x,
    y,
    flip,
    visible: true,
    shadow: true,
    anim,
    get tag() {
      return anim.tag;
    },
    play(tag, { loop = false, then = 'idle', speed = 1, onEnd = null } = {}) {
      anim.play(tag, {
        loop,
        speed,
        onEnd: loop ? null : () => {
          if (onEnd) onEnd();
          if (then && anim.tag === tag && anim.done) anim.play(then, { loop: true });
        },
      });
      return bird;
    },
    loop(tag, speed = 1) {
      if (anim.tag !== tag || anim.done || !anim.loop) anim.play(tag, { loop: true, speed });
      return bird;
    },
    update(dt) {
      if (host.bird.sprite && anim.sprite !== host.bird.sprite) anim.setSprite(host.bird.sprite);
      anim.update(dt);
      if (anim.tag === 'idle') {
        blinkMs -= dt;
        if (blinkMs <= 0) {
          blinkMs = 2200 + host.rand() * 2800;
          bird.play('blink');
        }
      }
    },
    draw(ctx, { shadow = bird.shadow, dy = 0 } = {}) {
      if (!bird.visible) return;
      host.drawBird(ctx, Math.round(bird.x), Math.round(bird.y + dy), anim.frame, { flip: bird.flip, shadow });
    },
  };
  return bird;
}

// ---------------------------------------------------------------------------
// 3-2-1 countdown: HUD message + pentatonic ticks + 3 icons that pop
// ---------------------------------------------------------------------------

const COUNT_HZ = [523, 587, 659, 784];
export const COUNT_STEP_MS = 800;

export function createCountdown(host, { hud, text, fx, icon = 'fx.heart', x = 90, y = 150, onDone }) {
  const tl = createTimeline();
  const sprite = host.sprites.getSprite(icon);
  let left = 0; // icons still shown
  let running = false;
  let done = false;

  function step(i) {
    if (i < 3) {
      hud.say(text('count', { n: 3 - i }));
      host.audio.note(COUNT_HZ[i], 120, { wave: 'triangle', gain: 0.18 });
      if (i > 0) {
        left = 3 - i;
        fx.sparkles(x + (left - 1) * 16, y, 3, 4);
      }
    } else {
      left = 0;
      running = false;
      done = true;
      fx.sparkles(x - 16, y, 3, 4);
      host.audio.note(COUNT_HZ[3], 260, { wave: 'triangle', gain: 0.2 });
      hud.say(text('go'), 900);
      if (onDone) onDone();
    }
  }

  return {
    start() {
      running = true;
      done = false;
      left = 3;
      tl.clear();
      step(0);
      for (let i = 1; i <= 3; i++) tl.after(i * COUNT_STEP_MS, () => step(i));
    },
    update(dt) {
      if (running) tl.update(dt);
    },
    render(ctx) {
      if (!running || !left) return;
      const w = sprite.frameW;
      for (let i = 0; i < left; i++) {
        const cx = x + (i - 1) * 16;
        const bob = Math.round(Math.sin(tl.now / 140 + i) * 1);
        drawSprite(ctx, sprite, 0, Math.round(cx - w / 2), Math.round(y - sprite.frameH / 2 + bob));
      }
    },
    get running() {
      return running;
    },
    get done() {
      return done;
    },
  };
}

// ---------------------------------------------------------------------------
// Code-drawn pixel sprites (when the registry has no sprite for it)
// ---------------------------------------------------------------------------

/** Sprite-like object { frameW, frameH, frames, tags, image } from text rows. */
export function pixelSprite(rows, palette, id = 'code') {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  let image = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cx = c.getContext('2d');
    rows.forEach((row, py) => {
      [...row].forEach((ch, px) => {
        const col = palette[ch];
        if (col) {
          cx.fillStyle = col;
          cx.fillRect(px, py, 1, 1);
        }
      });
    });
    image = c;
  }
  return { id, frameW: w, frameH: h, frames: [{ ms: 1000 }], tags: {}, image };
}

/**
 * Off-screen drawing kept as a one-frame sprite: paint(ctx) runs once. Under node
 * (no document) nothing is painted and drawSprite draws nothing.
 */
export function paintedSprite(w, h, paint, id = 'code') {
  let image = null;
  if (typeof document !== 'undefined' && document.createElement) {
    image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    const cx = image.getContext('2d');
    cx.imageSmoothingEnabled = false;
    paint(cx);
  }
  return { id, frameW: w, frameH: h, frames: [{ ms: 1000 }], tags: {}, image };
}

/** One frame of a sprite as RGBA pixels { w, h, data }, or null (no image, node). */
export function spritePixels(sprite, frame = 0) {
  if (!sprite || !sprite.image) return null;
  const { frameW: w, frameH: h } = sprite;
  let data = null;
  paintedSprite(w, h, (cx) => {
    drawSprite(cx, sprite, frame, 0, 0);
    data = cx.getImageData(0, 0, w, h).data;
  });
  return data ? { w, h, data } : null;
}

/** Vibration of the phone if the host allows it (setting of the player). */
export function buzz(host, ms = 10) {
  if (typeof host.vibrate === 'function') host.vibrate(ms);
}

/** Snail of the hide-and-seek (12x10), until a `mg.snail` sprite exists. */
export const SNAIL_ROWS = [
  '.........k.k',
  '...kkkk..b.b',
  '..kSSSsk.b.b',
  '.kSsddsSkbbb',
  '.kSdSSdskbek',
  '.kSdssdsBBBk',
  '.kssddskBBk.',
  'kBBkkkkBBBk.',
  'kbBBBBBBBk..',
  '.kkkkkkkk...',
];
export const SNAIL_PALETTE = {
  k: '#4a2e2a',
  S: '#f2b878',
  s: '#d0864a',
  d: '#9a5a30',
  B: '#efe3bc',
  b: '#c8b884',
  e: '#2e1d26',
};
