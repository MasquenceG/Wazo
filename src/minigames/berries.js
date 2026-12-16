/**
 * Pluie de baies (GDD §4.4 A) — slide the finger anywhere: the bird (feet at
 * y = 290) follows its x and catches with its beak what falls from the apple
 * tree. host.mode 'normal': 60 s ; 'challenge' (« Averse »): 75 s, faster,
 * cherries (+3). Numbers and formulas: berriesParams(mode, effect) of src/game/minigame-rules.js,
 * effect = optional host.weeklyEffect (weeklyEffect(state, now): « Semaine des baies »
 * doubles the golden seeds). Contract 3 (docs/ARCHITECTURE.md). Gains are NOT computed here.
 */
import { pentatonicHz } from '../core/audio.js';
import { drawSprite } from '../core/renderer.js';
import {
  FRUITS, BIRD_MIN_X, BIRD_MAX_X, GROUND_Y, followStep, spawnItem, collides, catchBox, hits,
  createScore, applyCatch, applyMiss, secondsLeft,
} from './berries-logic.js';
import { berriesParams } from '../game/minigame-rules.js';
import { clampDt, clamp, makeText, createHud, createTimeline, createParticles, createBird, createCountdown } from './common.js';

const ID = 'berries';
const STEP_MS = 20; // physics sub-step
const POINTER_TYPES = new Set(['press', 'dragstart', 'drag', 'tap', 'longpress']);
const END_DELAY_MS = 2000;
const CRUMB = { raspberry: '#ff8a9a', blueberry: '#9ab4f0', cherry: '#ff8a8a', goldseed: '#fff2a8' };

export default {
  id: ID,
  create(host) {
    const B = berriesParams(host.mode, host.weeklyEffect || {});
    const P = B.points;
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: host.width / 2, y: B.birdFeetY });
    const spr = {};
    // v1.2: in winter (December-February) the leaf is a snowflake (same role: nothing, it twirls)
    const winter = !!(host.season && host.season.season === 'winter');
    for (const k of Object.keys(B.weights)) {
      spr[k] = host.sprites.getSprite(k === 'leaf' && winter ? 'mg.snowflake' : `mg.${k}`);
    }

    const s = {
      phase: 'countdown', // countdown → play → end → done
      t: 0, // play time (s)
      spawnIn: 0.3,
      items: [],
      ground: [],
      target: bird.x,
      vx: 0,
      stun: 0,
      score: createScore(),
      sec: -1,
      paused: false,
      destroyed: false,
      ended: false,
      result: null,
    };

    const countdown = createCountdown(host, {
      hud, text, fx, icon: 'mg.raspberry', x: host.width / 2, y: 150,
      onDone: () => {
        s.phase = 'play';
        audio.voice('piou', f0);
      },
    });

    function refreshHud() {
      const sec = s.phase === 'countdown' ? B.durationSec : secondsLeft(s.t, B.durationSec);
      s.sec = sec;
      hud.set({ left: text('berries.hudLeft', { score: s.score.score }), right: text('berries.hudRight', { sec }) });
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    function catchItem(it) {
      if (it.kind === 'pinecone' && s.stun > 0) {
        // already dizzy: the cone just bounces off (never a longer stun)
        s.ground.push({ kind: it.kind, x: it.x, y: it.y, vy: -45, age: 0, life: 900, flip: !it.flip });
        return;
      }
      const r = applyCatch(s.score, it.kind, P);
      if (r.stun) {
        s.stun = B.stunSec;
        bird.loop('dizzy');
        fx.orbit(bird.x + (bird.flip ? -4 : 4), bird.y - 36, 3, B.stunSec * 1000);
        audio.note(330, 80, { wave: 'triangle', gain: 0.2 });
        tl.after(90, () => audio.note(247, 140, { wave: 'triangle', gain: 0.18 }));
        hud.say(text('berries.dizzy'), 900);
        return;
      }
      const canAnim = s.stun <= 0; // a dizzy bird keeps its dizzy loop
      fx.dust(it.x, it.y, 4, CRUMB[it.kind]);
      if (it.kind === 'goldseed') {
        fx.sparkles(it.x, it.y, 6, 8);
        audio.sfx('seeds');
        audio.voice('chirp', f0);
        if (canAnim) bird.play('happy');
        hud.say(text('berries.gold', { n: r.points }), 1100);
      } else {
        audio.sfx('pop');
        audio.note(pentatonicHz(784, (s.score.streak - 1) % 10), 70, { wave: 'sine', gain: 0.1 });
        if (it.kind === 'cherry') {
          // +3: a brighter double note and a few sparkles
          fx.sparkles(it.x, it.y, 3, 6);
          tl.after(70, () => audio.note(pentatonicHz(1047, 4), 90, { wave: 'sine', gain: 0.1 }));
        }
        if (canAnim && bird.tag !== 'happy') bird.play('eat');
      }
      if (r.bonus) {
        fx.hearts(bird.x, bird.y - 34, 4);
        audio.voice('trill', f0);
        if (canAnim) bird.play('happy');
        hud.say(text('berries.streak', { count: s.score.streak, n: r.bonus }), 1200);
      }
      refreshHud();
    }

    function land(it) {
      applyMiss(s.score, it.kind);
      s.ground.push({ kind: it.kind, x: it.x, y: GROUND_Y, vy: it.kind === 'leaf' ? 0 : -18, age: 0, life: it.kind === 'leaf' ? 900 : 650, flip: it.flip });
    }

    function startEnd() {
      s.phase = 'end';
      for (const it of s.items) fx.sparkles(it.x, it.y, 1, 2);
      s.items.length = 0;
      refreshHud();
      bird.loop('happy');
      fx.hearts(bird.x, bird.y - 34, 5);
      tl.after(500, () => fx.hearts(bird.x, bird.y - 34, 4));
      tl.after(1000, () => fx.sparkles(bird.x, bird.y - 30, 6, 12));
      audio.voice('trill', f0);
      audio.sfx('bell');
      hud.say(text('berries.end', { score: s.score.score }));
      tl.after(1500, () => bird.loop('idle'));
      tl.after(END_DELAY_MS, () => finish({ completed: true, score: s.score.score, rounds: 0, found: 0, moves: 0 }));
    }

    function physics(dt) {
      // Bird: follows the finger unless dizzy.
      if (s.stun > 0) {
        s.stun -= dt;
        s.vx = 0;
        if (s.stun <= 0) {
          s.stun = 0;
          bird.loop('idle');
        }
      } else if (s.phase !== 'done') {
        const nx = clamp(followStep(bird.x, s.target, dt, B), BIRD_MIN_X, BIRD_MAX_X);
        s.vx = dt > 0 ? (nx - bird.x) / dt : 0;
        if (Math.abs(nx - bird.x) > 0.05) bird.flip = nx < bird.x;
        bird.x = nx;
      }
      if (s.phase === 'play') {
        s.t += dt;
        if (s.t >= B.durationSec) {
          s.t = B.durationSec;
          startEnd();
          return;
        }
        s.spawnIn -= dt;
        while (s.spawnIn <= 0) {
          s.items.push(spawnItem(s.t, host.rand, B));
          s.spawnIn += B.spawnIntervalAt(s.t);
        }
      }
      const box = catchBox(bird.x, bird.y, bird.flip, B);
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        it.age += dt;
        it.y += it.vy * dt;
        if (it.kind === 'leaf') {
          it.x = it.x0 + Math.sin(it.age * 3 + it.phase) * 7;
          it.flip = Math.cos(it.age * 3 + it.phase) < 0;
        }
        if (collides(it.kind) && hits(it, box)) {
          s.items.splice(i, 1);
          catchItem(it);
        } else if (it.y >= GROUND_Y) {
          s.items.splice(i, 1);
          land(it);
        }
      }
      for (let i = s.ground.length - 1; i >= 0; i--) {
        const g = s.ground[i];
        g.age += dt * 1000;
        if (g.vy) {
          g.vy += 120 * dt;
          g.y = Math.min(GROUND_Y, g.y + g.vy * dt);
          if (g.y >= GROUND_Y && g.vy > 0) g.vy = 0;
        }
        if (g.age >= g.life) s.ground.splice(i, 1);
      }
    }

    function locomotion() {
      if (s.stun > 0 || s.phase === 'end' || s.phase === 'done') return;
      const moving = Math.abs(s.vx) > 25;
      if (moving && (bird.tag === 'idle' || bird.tag === 'blink')) bird.loop('hop');
      else if (!moving && bird.tag === 'hop') bird.loop('idle');
    }

    refreshHud();
    countdown.start();

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        countdown.update(dt);
        tl.update(dt);
        let rest = dt;
        while (rest > 0) {
          const step = Math.min(STEP_MS, rest);
          rest -= step;
          physics(step / 1000);
        }
        locomotion();
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
        if (s.phase === 'play' && secondsLeft(s.t, B.durationSec) !== s.sec) refreshHud();
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        for (const g of s.ground) {
          const alpha = clamp((g.life - g.age) / 300, 0, 1);
          drawSprite(ctx, spr[g.kind], 0, Math.round(g.x - 6), Math.round(g.y - 6), { alpha, flip: g.flip });
        }
        bird.draw(ctx);
        for (const it of s.items) drawSprite(ctx, spr[it.kind], 0, Math.round(it.x - 6), Math.round(it.y - 6), { flip: it.flip });
        fx.render(ctx);
        countdown.render(ctx);
      },
      pointer(evt) {
        if (s.destroyed || s.paused || !evt || !POINTER_TYPES.has(evt.type)) return;
        if (Number.isFinite(evt.x)) s.target = clamp(evt.x, BIRD_MIN_X, BIRD_MAX_X);
      },
      pause() {
        s.paused = true;
      },
      resume() {
        s.paused = false;
      },
      destroy() {
        s.destroyed = true;
        tl.clear();
        fx.clear();
        s.items.length = 0;
        s.ground.length = 0;
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        return {
          mode: B.mode, durationSec: B.durationSec, weights: { ...B.weights }, phase: s.phase, t: s.t, score: { ...s.score }, birdX: bird.x, birdY: bird.y, target: s.target, stun: s.stun, ended: s.ended, result: s.result, fruits: FRUITS,
          items: s.items.map((it) => ({ kind: it.kind, x: it.x, y: it.y, vy: it.vy })),
        };
      },
    };
  },
};
