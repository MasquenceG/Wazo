/**
 * Le Grand Voyage (docs/V1.3.md §1, level 10) — a migration in side view: the bird follows
 * the height of the finger over five landscapes (150 s). Rising air gives breath, seeds
 * and golden feathers are gathered, passing birds join the V behind. A storm or a gust
 * sends one of them to shelter and slows the flight: the journey always reaches its end.
 * Rules: voyage-logic.js, landscapes: voyage-art.js. This game draws its own background.
 * Gains are NOT computed here.
 */
import { VISITORS } from '../data/visitors.js';
import { SPRITES } from '../data/sprites.js';
import { drawSprite } from '../core/renderer.js';
import { mulberry32 } from '../game/rng.js';
import { voyageParams } from '../game/minigame-rules.js';
import { createVoyage, stepVoyage, travelCompanions, formation, THERMAL, GUST } from './voyage-logic.js';
import { stageParts, buildPart, drawStage, goldFeather, stormCloud, drawThermal, drawGust } from './voyage-art.js';
import {
  clampDt, clamp, tagFrame, makeText, createHud, createTimeline, createParticles, createBird, createCountdown, paintedSprite, buzz,
} from './common.js';

const ID = 'voyage';
const FADE_MS = 2600; // one landscape melts into the next one
const LAND_MS = 1500;
const END_DELAY_MS = 3400;
const BODY = 15; // the body of the bird is 15 px above its feet
const PATH = { x: 30, y: 307, w: 120 };
const PENTA = [784, 880, 1047, 1175, 1319, 1568];
const NAMES = new Map(VISITORS.map((v) => [v.id, v.name]));
const SIGNATURES = new Map(VISITORS.map((v) => [v.id, v.signature]));
const STAGE_COLOR = { country: '#6cb04a', river: '#86c8ec', mountains: '#c3b8b5', sea: '#4a95d1', sunset: '#f29e3b' };

export default {
  id: ID,
  create(host) {
    const P = voyageParams();
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const rand = mulberry32(Math.floor(host.rand() * 0x100000000) >>> 0);
    const run = createVoyage(P, rand);
    const bird = createBird(host, { x: P.birdX, y: run.y + BODY });
    bird.loop('fly');
    const guests = travelCompanions(VISITORS.filter((v) => SPRITES[v.id]), (host.collection && host.collection.species) || []);
    const countdown = createCountdown(host, { hud, text, fx, x: host.width / 2, y: 120, onDone: takeOff });

    const seedSpr = host.sprites.getSprite('mg.goldseed');
    const featherSpr = goldFeather();
    const stormSpr = stormCloud();
    // landscapes painted one picture per frame ; the first one right now
    const parts = Object.fromEntries(P.stages.map((id) => [id, []]));
    const todo = P.stages.flatMap((id) => Array.from({ length: stageParts(id) }, (_, n) => [id, n]));
    let buffer = null;
    let bufferCtx = null;

    const s = {
      phase: 'countdown', // countdown → fly → land → done
      time: 0, target: run.y, fade: 0, from: 0, streak: 0, streakMs: 0, landT: 0, scroll: 0,
      paused: false, destroyed: false, ended: false, result: null,
    };
    let flock = []; // { id, x, y, age, leaving }
    let nextGuest = Math.floor(rand() * guests.length);
    const guestOf = new WeakMap(); // companion on the way → species
    const trail = []; // recent heights of the bird, the flock follows with a delay

    function buildOne() {
      const next = todo.shift();
      if (next) parts[next[0]][next[1]] = buildPart(next[0], next[1]);
    }
    for (let i = 0; i < stageParts(P.stages[0]); i++) buildOne();

    const ready = (id) => parts[id].length >= stageParts(id);

    function clock() {
      const left = Math.max(0, Math.ceil(P.durationSec - run.t));
      return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    }

    function refreshHud() {
      hud.set({ left: text('voyage.hudLeft', { score: run.score }), right: text('voyage.hudRight', { time: clock() }) });
    }

    function takeOff() {
      s.phase = 'fly';
      audio.voice('piou', f0);
      tl.after(900, () => hud.say(text('voyage.start'), 2600));
    }

    function speciesOf(item) {
      if (!guestOf.has(item)) {
        guestOf.set(item, guests[nextGuest % guests.length]);
        nextGuest += 1;
      }
      return guestOf.get(item);
    }

    function onEvent(e, before) {
      if (e.type === 'seed') {
        s.streak = s.streakMs > 0 ? s.streak + 1 : 0;
        s.streakMs = 900;
        audio.note(PENTA[Math.min(PENTA.length - 1, s.streak)], 70, { wave: 'triangle', gain: 0.09 });
        fx.sparkles(e.x, e.y, 1, 3);
      } else if (e.type === 'feather') {
        audio.note(1047, 90, { wave: 'sine', gain: 0.13 });
        tl.after(90, () => audio.note(1568, 180, { wave: 'sine', gain: 0.13 }));
        fx.sparkles(e.x, e.y, 7, 10);
        buzz(host, 10);
        hud.say(text('voyage.feather', { n: e.points }), 1300);
      } else if (e.type === 'thermal') {
        [523, 659, 784].forEach((hz, i) => tl.after(i * 110, () => audio.note(hz, 160, { wave: 'sine', gain: 0.09 })));
        fx.sparkles(bird.x, run.y, 4, 14);
        hud.say(text('voyage.thermal'), 1200);
      } else if (e.type === 'companion') {
        const item = before.find((i) => i.kind === 'companion' && i.x === e.x && i.y === e.y);
        const id = item ? speciesOf(item) : guests[0];
        if (flock.filter((c) => !c.leaving).length < run.companions) flock.push({ id, x: e.x, y: e.y, age: 0, leaving: false });
        const sig = typeof host.signature === 'function' ? host.signature(id) : SIGNATURES.get(id);
        if (sig) audio.visitorCall(sig);
        fx.hearts(e.x, e.y - 8, 3);
        buzz(host, 12);
        hud.say(text('voyage.joins', { species: NAMES.get(id) }), 1900);
      } else if (e.type === 'storm' || e.type === 'gust') {
        audio.sfx('whoosh');
        audio.note(196, 260, { wave: 'sine', gain: 0.1 });
        buzz(host, 22);
        fx.orbit(bird.x, run.y - 14, 3, 900);
        if (e.lost) {
          const gone = flock.filter((c) => !c.leaving).pop();
          if (gone) gone.leaving = true;
        }
        hud.say(text(e.type === 'storm' && e.lost ? 'voyage.storm' : 'voyage.gust'), 1700);
      } else if (e.type === 'stage') {
        s.from = e.stage - 1;
        s.fade = FADE_MS;
        audio.sfx('bell');
        hud.say(text(`voyage.stage.${P.stages[e.stage]}`), 2400);
        if (e.points) tl.after(2500, () => s.phase === 'fly' && hud.say(text('voyage.stageBonus', { n: e.points }), 1500));
      } else if (e.type === 'arrived') {
        arrive();
      }
    }

    function arrive() {
      s.phase = 'land';
      s.landFrom = run.y;
      hud.say(text('voyage.end'));
      audio.sfx('levelUp');
      audio.voice('trill', f0);
      tl.after(LAND_MS, () => {
        bird.loop('happy');
        buzz(host, 16);
        fx.hearts(bird.x, bird.y - 36, 6);
        fx.sparkles(bird.x, bird.y - 40, 8, 30);
      });
      tl.after(END_DELAY_MS, () => finish({ completed: true, score: run.score, rounds: 0, found: run.joined, moves: 0 }));
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    function updateFlock(dt) {
      const k = 1 - Math.exp((-3.2 * dt) / 1000);
      flock = flock.filter((c) => !c.leaving || c.x > -30);
      let n = 0;
      for (const c of flock) {
        c.age += dt;
        if (c.leaving) {
          c.x -= (dt / 1000) * 70;
          c.y += (dt / 1000) * 34;
          continue;
        }
        const f = formation(n);
        n += 1;
        const lead = trail[Math.max(0, trail.length - 1 - f.rank * 9)] ?? run.y;
        const tx = s.phase === 'fly' ? bird.x + f.dx : bird.x + (n % 2 ? -1 : 1) * (24 + f.rank * 20);
        const ty = s.phase === 'fly' ? lead + f.dy : 268 + ((n * 7) % 9);
        c.x += (clamp(tx, 10, host.width - 12) - c.x) * k;
        c.y += (clamp(ty, 34, 285) - c.y) * k;
      }
    }

    // -- frame ------------------------------------------------------------------

    function drawLand(ctx) {
      const id = P.stages[run.stage];
      if (!ready(id)) return host.drawBackground(ctx);
      if (s.fade <= 0) return drawStage(ctx, id, parts[id], s.scroll);
      const old = P.stages[s.from];
      drawStage(ctx, old, parts[old], s.scroll);
      if (!buffer) buffer = paintedSprite(host.width, host.height, (cx) => { bufferCtx = cx; });
      if (!bufferCtx) return undefined;
      drawStage(bufferCtx, id, parts[id], s.scroll);
      return drawSprite(ctx, buffer, 0, 0, 0, { alpha: 1 - s.fade / FADE_MS });
    }

    function flyFrame(spr, age) {
      const tag = spr.tags && spr.tags.fly;
      return tag ? tag.from + (Math.floor(age / 95) % (tag.to - tag.from + 1)) : tagFrame(spr, 'idle');
    }

    function drawVisitor(ctx, id, x, y, age, frame = null) {
      const spr = host.sprites.getSprite(id);
      drawSprite(ctx, spr, frame ?? flyFrame(spr, age), Math.round(x - spr.frameW / 2), Math.round(y - spr.frameH / 2));
    }

    function drawItem(ctx, it) {
      const bob = Math.round(Math.sin(s.time / 260 + it.x / 30) * 1.5);
      if (it.kind === 'seed') drawSprite(ctx, seedSpr, 0, Math.round(it.x - seedSpr.frameW / 2), Math.round(it.y - seedSpr.frameH / 2) + bob);
      else if (it.kind === 'feather') {
        ctx.fillStyle = 'rgba(255, 246, 230, 0.35)';
        ctx.fillRect(Math.round(it.x) - 9, Math.round(it.y) - 6 + bob, 18, 12);
        ctx.fillRect(Math.round(it.x) - 6, Math.round(it.y) - 9 + bob, 12, 18);
        drawSprite(ctx, featherSpr, 0, Math.round(it.x - 6), Math.round(it.y - 7) + bob);
      } else if (it.kind === 'thermal') drawThermal(ctx, it.x, it.y, THERMAL.w, THERMAL.h, s.time, it.used);
      else if (it.kind === 'storm') drawSprite(ctx, stormSpr, 0, Math.round(it.x - 26), Math.round(it.y - 17) + bob);
      else if (it.kind === 'gust') drawGust(ctx, it.x, it.y, GUST.w, s.time);
      else {
        // a bird waiting for the V: a small halo tells it from the landscape
        ctx.fillStyle = 'rgba(255, 246, 230, 0.4)';
        ctx.fillRect(Math.round(it.x) - 13, Math.round(it.y) - 8 + bob, 26, 16);
        ctx.fillRect(Math.round(it.x) - 9, Math.round(it.y) - 12 + bob, 18, 24);
        drawVisitor(ctx, speciesOf(it), it.x, it.y + bob, s.time);
      }
    }

    /** Way already flown: five colours and a small seed. */
    function drawPath(ctx) {
      const { x, y, w } = PATH;
      const one = w / P.stages.length;
      ctx.fillStyle = 'rgba(46, 29, 38, 0.75)';
      ctx.fillRect(x - 2, y - 2, w + 4, 8);
      P.stages.forEach((id, i) => {
        ctx.fillStyle = STAGE_COLOR[id];
        ctx.fillRect(x + i * one, y, one - 1, 4);
      });
      const done = Math.round((w * run.t) / P.durationSec);
      ctx.fillStyle = 'rgba(46, 29, 38, 0.5)';
      ctx.fillRect(x + done, y, w - done, 4);
      ctx.fillStyle = '#2e1d26';
      ctx.fillRect(x + done - 3, y - 4, 6, 12);
      ctx.fillStyle = '#fff6e6';
      ctx.fillRect(x + done - 2, y - 3, 4, 10);
    }

    refreshHud();
    countdown.start();

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        buildOne();
        countdown.update(dt);
        tl.update(dt);
        if (s.fade > 0) s.fade = Math.max(0, s.fade - dt);
        if (s.streakMs > 0) s.streakMs -= dt;
        if (s.phase === 'fly') {
          const before = run.items.slice();
          const d0 = run.dist;
          const y0 = run.y;
          for (const e of stepVoyage(run, dt, s.target)) onEvent(e, before);
          s.scroll += run.dist - d0;
          trail.push(run.y);
          if (trail.length > 60) trail.shift();
          bird.y = run.y + BODY;
          bird.loop('fly', run.y < y0 - 0.4 ? 1.35 : 1);
          refreshHud();
        } else if (s.phase === 'countdown') {
          s.scroll += (P.speed * dt) / 1000;
          bird.y = run.y + BODY + Math.round(Math.sin(s.time / 300) * 3);
        } else if (s.phase === 'land') {
          s.landT = Math.min(LAND_MS, s.landT + dt);
          const k = s.landT / LAND_MS;
          s.scroll += (P.speed * (1 - k) * dt) / 1000;
          bird.y = s.landFrom + BODY + (288 - s.landFrom - BODY) * k * k * (3 - 2 * k);
        }
        updateFlock(dt);
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        drawLand(ctx);
        for (const it of run.items) if (it.kind === 'thermal') drawItem(ctx, it);
        for (const it of run.items) if (it.kind !== 'thermal') drawItem(ctx, it);
        const landed = s.phase === 'land' && s.landT >= LAND_MS;
        for (const c of flock) drawVisitor(ctx, c.id, c.x, c.y, c.age, landed ? tagFrame(host.sprites.getSprite(c.id), 'idle') : null);
        bird.draw(ctx, { shadow: landed });
        fx.render(ctx);
        if (s.phase === 'fly') drawPath(ctx);
        countdown.render(ctx);
      },
      pointer(evt) {
        if (s.destroyed || s.paused) return;
        // the bird keeps the last height when the finger leaves the screen
        if (evt.type === 'press' || evt.type === 'dragstart' || evt.type === 'drag') s.target = clamp(evt.y, P.minY, P.maxY);
      },
      pause() {
        s.paused = true;
      },
      resume() {
        s.paused = false;
      },
      destroy() {
        if (s.destroyed) return;
        s.destroyed = true;
        tl.clear();
        fx.clear();
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        return {
          mode: P.mode, phase: s.phase, time: s.time, t: run.t, score: run.score, stage: run.stage, y: run.y, speed: run.speed, breath: run.breath,
          companions: run.companions, joined: run.joined, bumps: run.bumps, flock: flock.map((c) => c.id), items: run.items, ended: s.ended, result: s.result,
        };
      },
    };
  },
};
