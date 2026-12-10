/**
 * Entry point. `?debug=sprites` → sprite gallery; otherwise a small engine
 * demo (Verger, bird on its branch: tap → hop + piou, rub → pet + hearts).
 * The Dev Jeu & UI replaces the demo with the real scenes in phase 2.
 */
import { createScreen, clear, drawSprite, drawAnchored, drawShadow } from './core/renderer.js';
import { loadAssets, getSprite, getRecolored, getAnchor } from './core/assets.js';
import { Animator } from './core/animator.js';
import { createGestures } from './core/input.js';
import { audio } from './core/audio.js';
import { startLoop } from './core/loop.js';
import { SPRITES } from './data/sprites.js';

const params = new URLSearchParams(location.search);

if (params.get('debug') === 'sprites') {
  import('./debug/gallery.js').then((m) => m.startGallery(document.body));
} else {
  startDemo();
}

// "Mésange" robe (docs/GDD.md §4.6) — the real palette comes from src/data/colors.js.
const DEMO_ROBE = {
  body: ['#c4e08a', '#84b04a', '#4f7a2a'],
  wing: ['#b8d4ff', '#6f9be8', '#3f62ad'],
  belly: ['#fff09a', '#f2cf3c', '#b8901c'],
  accent: ['#ffffff', '#e4e6f0', '#b4b8cc'],
};
const PERCH = { x: 104, y: 176 };
const NEST = { x: 40, y: 140 };
const ROBIN = { x: 132, y: 278 };
const F0 = 2600;
const ROBIN_CALL = { wave: 'sine', notes: [[3400, 3900, 60, 40], [4300, 3700, 80, 30], [3100, 3500, 50, 60], [3900, 4500, 70, 0]] };

async function startDemo() {
  const canvas = document.getElementById('screen');
  const ui = document.getElementById('ui');
  const screen = createScreen(canvas, { ui });
  const { ctx } = screen;
  await loadAssets(SPRITES, { base: './assets/' });

  const bg = getSprite('bg.orchard');
  const fg = getSprite('fg.orchard');
  const perch = getSprite('perch.branch');
  const nest = getSprite('prop.nest');
  const fluff = getSprite('acc.head.fluff');
  const heart = getSprite('fx.heart');
  const note = getSprite('fx.note');

  const bird = {
    sprite: getRecolored('bird', DEMO_ROBE),
    x: PERCH.x,
    y: PERCH.y,
    flip: false,
    anim: null,
    rubbing: false,
    rubMs: 0,
    idleMs: 2500,
  };
  bird.anim = new Animator(bird.sprite).play('idle');
  const robinSprite = getSprite('visitor.robin');
  const robin = { anim: new Animator(robinSprite).play('idle'), flip: true, idleMs: 3000 };
  const particles = [];

  const idle = () => bird.anim.play('idle');
  const once = (tag, then = idle) => bird.anim.play(tag, { loop: false, onEnd: then });
  const hitBird = (x, y) => x >= bird.x - 14 && x <= bird.x + 14 && y >= bird.y - 32 && y <= bird.y + 1;
  const hitRobin = (x, y) => x >= ROBIN.x - 9 && x <= ROBIN.x + 9 && y >= ROBIN.y - 16 && y <= ROBIN.y + 1;

  function spawn(sprite, x, y) {
    particles.push({ sprite, x: x + (Math.random() * 12 - 6), y, vy: -18 - Math.random() * 10, life: 1200 });
  }

  audio.autoUnlock(window);
  audio.ambience('orchard');

  const gestures = createGestures(canvas, screen, {}, { rubTarget: hitBird });
  gestures.on((e) => {
    if (e.type === 'tap') {
      if (hitBird(e.x, e.y)) {
        once('hop');
        audio.voice('piou', F0);
      } else if (hitRobin(e.x, e.y)) {
        robin.anim.play('hop', { loop: false, onEnd: () => robin.anim.play('idle') });
        audio.visitorCall(ROBIN_CALL);
      } else {
        bird.flip = e.x < bird.x;
        once('blink');
        audio.voice('chirp', F0);
      }
    } else if (e.type === 'rubstart') {
      bird.rubbing = true;
      bird.rubMs = 0;
      bird.anim.play('pet');
    } else if (e.type === 'rubend') {
      bird.rubbing = false;
      idle();
    }
  });

  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.innerHTML = 'Touche-le ou caresse-le du doigt · <a href="?debug=sprites">galerie</a>';
  ui.append(hint);

  function update(dt) {
    bird.anim.update(dt);
    robin.anim.update(dt);
    if (bird.rubbing) {
      bird.rubMs += dt;
      if (bird.rubMs >= 600) {
        bird.rubMs -= 600;
        spawn(heart, bird.x, bird.y - 30);
        if (Math.random() < 0.4) audio.voice('trill', F0);
      }
    } else if (bird.anim.tag === 'idle') {
      bird.idleMs -= dt;
      if (bird.idleMs <= 0) {
        bird.idleMs = 2500 + Math.random() * 3500;
        const r = Math.random();
        if (r < 0.5) once('blink');
        else if (r < 0.7) once('preen');
        else if (r < 0.85) {
          once('sing');
          audio.melody([0, 2, 4, [3, 260]], F0);
          spawn(note, bird.x + (bird.flip ? -10 : 10), bird.y - 34);
        } else bird.flip = !bird.flip;
      }
    }
    if (robin.anim.tag === 'idle') {
      robin.idleMs -= dt;
      if (robin.idleMs <= 0) {
        robin.idleMs = 3000 + Math.random() * 4000;
        robin.flip = Math.random() < 0.6;
        robin.anim.play('hop', { loop: false, onEnd: () => robin.anim.play('idle') });
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.y += (p.vy * dt) / 1000;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function render() {
    clear(ctx, '#86c8ec');
    drawSprite(ctx, bg, 0, 0, 0);
    drawSprite(ctx, nest, nest.tags.empty ? nest.tags.empty.from : 0, NEST.x - 16, NEST.y - 21);
    const po = perch.origin || { x: 32, y: 13 };
    drawSprite(ctx, perch, 0, PERCH.x - po.x, PERCH.y - po.y);
    drawShadow(ctx, ROBIN.x, ROBIN.y, 12);
    drawSprite(ctx, robinSprite, robin.anim.frame, ROBIN.x - 12, ROBIN.y - 22, { flip: robin.flip });
    const bx = bird.x - 24;
    const by = bird.y - 46;
    drawShadow(ctx, bird.x, bird.y, 18);
    drawSprite(ctx, bird.sprite, bird.anim.frame, bx, by, { flip: bird.flip });
    drawAnchored(ctx, fluff, getAnchor(bird.sprite, bird.anim.frame, 'head'), bx, by, bird.flip);
    for (const p of particles) drawSprite(ctx, p.sprite, 0, p.x - 4, p.y - 4, { alpha: Math.min(1, p.life / 400) });
    drawSprite(ctx, fg, 0, 0, 320 - 64);
  }

  startLoop({ update, render });
  window.wazo = { ...(window.wazo || {}), screen, bird, audio };
}
