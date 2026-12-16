/**
 * Cache-cache (GDD §4.4 C) — the bird jumps into a terracotta pot (0.8 s),
 * the pots close and swap by pairs along arcs, then the player taps a pot.
 * Right pot: it pops out happily (« piou ! »). Wrong pot: a snail or a leaf,
 * and the bird pops out of the right pot laughing (trill). Never a blocking
 * failure: the next round always starts. host.mode 'normal': 8 rounds, 3-5
 * pots ; 'challenge' (« Grand cache-cache »): 10 rounds, 4-5 pots, more and
 * faster swaps. Numbers and formulas: hideParams(mode) of src/game/minigame-rules.js.
 * Optional host.decor (current decor id): the pots stand on its points.pots line
 * (src/data/decors.js), clear of the orchard trunk, the pond water, the sill curtains.
 * Contract 3 (docs/ARCHITECTURE.md). Gains are NOT computed here.
 */
import { SPRITES } from '../data/sprites.js';
import { drawSprite, drawShadow } from '../core/renderer.js';
import { roundConfig, potXs, potZone, genSwaps, swapPose, potAt, POT_VISIBLE_W } from './hide-logic.js';
import { hideParams } from '../game/minigame-rules.js';
import {
  clampDt, tagFrame, makeText, createHud, createTimeline, createParticles, createBird, createCountdown,
  pixelSprite, SNAIL_ROWS, SNAIL_PALETTE,
} from './common.js';

const ID = 'hide';
const INTRO_MS = 450;
const JUMP_MOVE_RATIO = 0.7; // part of the 0.8 s jump spent in the air, the rest = pot closing
const PAUSE_BEFORE_SWAPS_MS = 300;
const PAUSE_BEFORE_CHOICE_MS = 250;
const POP_OUT_MS = 320;
const GOOD_NEXT_MS = 1500;
const BAD_RIGHT_POT_MS = 650;
const BAD_NEXT_MS = 1700;
const FLY_UP_MS = 450;
const END_DELAY_MS = 2200;

export default {
  id: ID,
  create(host) {
    const H = hideParams(host.mode);
    // Pots of the current decor (optional host.decor): on the ground, clear of trunks / water.
    const zone = potZone(host.decor);
    const POT_Y = zone ? zone.y : H.potsY; // pot centre
    const half = H.potSize / 2;
    const FEET_IN = POT_Y + half - 4; // feet of the bird hidden under a pot (pot bottom)
    const FEET_ON = POT_Y - half + 6; // feet of the bird standing on a closed pot
    const HOVER = { x: zone ? Math.round((zone.xMin + zone.xMax) / 2) : host.width / 2, y: 168 };
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: HOVER.x, y: HOVER.y });
    // v1.2: snowy pots like the props of the day (host.snowCap 0-3; fake hosts without it: plain pots)
    const potSpr = host.snowCap > 0 && host.sprites.snowCapped ? host.sprites.snowCapped('mg.pot', host.snowCap) : host.sprites.getSprite('mg.pot');
    const contentSpr = {
      snail: SPRITES['mg.snail'] ? host.sprites.getSprite('mg.snail') : pixelSprite(SNAIL_ROWS, SNAIL_PALETTE, 'mg.snail'),
      leaf: host.sprites.getSprite('mg.leaf'),
    };

    const s = {
      phase: 'countdown', // countdown → intro → jump → shuffle → choose → reveal → (next round) … → end → done
      round: 0,
      found: 0,
      played: 0,
      xs: [],
      pots: [],
      birdPot: -1,
      swaps: [],
      swapIdx: 0,
      cur: null,
      swapMs: 0,
      move: null,
      layer: 'front', // front | behind | hidden
      time: 0,
      paused: false,
      destroyed: false,
      ended: false,
      result: null,
    };

    const potBySlot = (slot) => s.pots.find((p) => p.slot === slot);
    const potById = (id) => s.pots.find((p) => p.id === id);

    function layout(n, poof) {
      s.xs = zone
        ? potXs(n, { width: host.width, xMin: zone.xMin, xMax: zone.xMax, potW: POT_VISIBLE_W, margin: 0 })
        : potXs(n, { width: host.width, potSize: H.potSize });
      s.pots = s.xs.map((x, i) => ({ id: i, slot: i, x, y: POT_Y, lifted: false, content: null, wob: 0 }));
      if (poof) for (const p of s.pots) fx.dust(p.x, POT_Y + half - 3, 5);
    }

    function refreshHud() {
      hud.set({
        left: text('hide.hudLeft', { found: s.found, round: s.played }),
        right: text('hide.hudRight', { round: Math.max(1, s.round), max: H.rounds }),
      });
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    /** Bird jump: straight line + arc of `arc` px; behindAt = progress where it goes behind the pots. */
    function moveBird(tx, ty, ms, arc, onDone, behindAt = null) {
      s.move = { fx: bird.x, fy: bird.y, tx, ty, ms, t: 0, arc, onDone, behindAt };
      if (Math.abs(tx - bird.x) > 1) bird.flip = tx < bird.x;
    }

    function updateMove(dt) {
      const m = s.move;
      if (!m) return;
      m.t += dt;
      const p = Math.min(1, m.t / m.ms);
      bird.x = m.fx + (m.tx - m.fx) * p;
      bird.y = m.fy + (m.ty - m.fy) * p - m.arc * Math.sin(Math.PI * p);
      if (m.behindAt != null && p >= m.behindAt) s.layer = 'behind';
      if (p >= 1) {
        s.move = null;
        if (m.onDone) m.onDone();
      }
    }

    function startRound() {
      s.round += 1;
      const cfg = roundConfig(s.round, H);
      s.swapMs = cfg.swapMs;
      if (s.pots.length !== cfg.pots) {
        layout(cfg.pots, true);
        audio.sfx('pop');
      }
      refreshHud();
      s.phase = 'intro';
      s.layer = 'front';
      bird.visible = true;
      bird.shadow = false;
      bird.loop('fly');
      hud.say(text('hide.watch'));
      audio.voice('piou', f0);
      tl.after(INTRO_MS, () => jumpIn(cfg));
    }

    function jumpIn(cfg) {
      s.phase = 'jump';
      const slot = Math.floor(host.rand() * s.pots.length);
      const pot = potBySlot(slot);
      s.birdPot = pot.id;
      pot.lifted = true;
      const jumpMs = H.jumpInSec * 1000;
      const airMs = jumpMs * JUMP_MOVE_RATIO;
      bird.play('hop', { loop: true });
      moveBird(pot.x, FEET_IN, airMs, 28, () => {
        s.layer = 'hidden';
        bird.visible = false;
        pot.lifted = false;
        pot.wob = 260;
        fx.dust(pot.x, POT_Y + half - 3, 6);
        audio.sfx('pop');
      }, 0.55);
      tl.after(jumpMs + PAUSE_BEFORE_SWAPS_MS, () => startShuffle(cfg));
    }

    function startShuffle(cfg) {
      s.phase = 'shuffle';
      const birdSlot = potById(s.birdPot).slot;
      s.swaps = genSwaps(s.pots.length, cfg.swaps, birdSlot, host.rand);
      s.swapIdx = 0;
      beginSwap();
    }

    function beginSwap() {
      const [a, b] = s.swaps[s.swapIdx];
      const fromA = host.rand() < 0.5;
      const up = potBySlot(fromA ? a : b);
      const down = potBySlot(fromA ? b : a);
      s.cur = { up, down, xFrom: s.xs[up.slot], xTo: s.xs[down.slot], hUp: 10 + 5 * (b - a), t: 0 };
      audio.sfx('click');
    }

    function updateShuffle(dt) {
      const c = s.cur;
      if (!c) return;
      c.t += dt;
      const p = c.t / s.swapMs;
      const pose = swapPose(p, c.xFrom, c.xTo, POT_Y, { hUp: c.hUp });
      Object.assign(c.up, pose.up);
      Object.assign(c.down, pose.down);
      if (p < 1) return;
      const slotUp = c.up.slot;
      c.up.slot = c.down.slot;
      c.down.slot = slotUp;
      for (const pot of [c.up, c.down]) {
        pot.x = s.xs[pot.slot];
        pot.y = POT_Y;
      }
      s.cur = null;
      s.swapIdx += 1;
      if (s.swapIdx < s.swaps.length) {
        beginSwap();
      } else {
        s.phase = 'wait';
        tl.after(PAUSE_BEFORE_CHOICE_MS, () => {
          s.phase = 'choose';
          hud.say(text('hide.choose'));
        });
      }
    }

    function popOut(pot, laugh) {
      s.layer = 'front';
      bird.visible = true;
      bird.shadow = false;
      bird.x = pot.x;
      bird.y = FEET_IN;
      bird.play('hop', { loop: true });
      audio.voice(laugh ? 'trill' : 'piou', f0);
      moveBird(pot.x, FEET_ON, POP_OUT_MS, 16, () => {
        pot.lifted = false;
        pot.wob = 200;
        bird.shadow = true;
        bird.play('happy');
        fx.hearts(bird.x, bird.y - 34, laugh ? 2 : 4);
        if (!laugh) fx.sparkles(bird.x, bird.y - 30, 4, 10);
      });
    }

    function reveal(slot) {
      s.phase = 'reveal';
      const pot = potBySlot(slot);
      const good = pot.id === s.birdPot;
      s.played += 1;
      pot.lifted = true;
      audio.sfx('pop');
      if (good) {
        s.found += 1;
        hud.say(text('hide.good'));
        refreshHud();
        popOut(pot, false);
        tl.after(GOOD_NEXT_MS, nextRound);
      } else {
        pot.content = host.rand() < 0.5 ? 'snail' : 'leaf';
        if (pot.content === 'snail') audio.note(392, 160, { wave: 'sine', gain: 0.14 });
        else audio.sfx('whoosh');
        hud.say(text('hide.bad', { variant: pot.content === 'snail' ? 0 : 1 }));
        refreshHud();
        tl.after(BAD_RIGHT_POT_MS, () => {
          const right = potById(s.birdPot);
          right.lifted = true;
          audio.sfx('pop');
          popOut(right, true);
        });
        tl.after(BAD_RIGHT_POT_MS + BAD_NEXT_MS, nextRound);
      }
    }

    function nextRound() {
      for (const p of s.pots) {
        if (p.lifted || p.content) p.wob = 200;
        p.lifted = false;
        p.content = null;
      }
      if (s.round >= H.rounds) {
        endGame();
        return;
      }
      s.phase = 'flyup';
      bird.shadow = false;
      bird.loop('fly');
      moveBird(HOVER.x, HOVER.y, FLY_UP_MS, 12, startRound);
    }

    function endGame() {
      s.phase = 'end';
      refreshHud();
      const perfect = s.found >= H.rounds;
      hud.say(perfect ? text('hide.perfect', { max: H.rounds }) : text('hide.end', { found: s.found, max: H.rounds }));
      bird.loop('happy');
      fx.hearts(bird.x, bird.y - 34, 5);
      tl.after(500, () => fx.hearts(bird.x, bird.y - 34, 4));
      tl.after(900, () => fx.sparkles(bird.x, bird.y - 30, perfect ? 10 : 6, 14));
      audio.voice('trill', f0);
      audio.sfx('bell');
      tl.after(1600, () => bird.loop('idle'));
      tl.after(END_DELAY_MS, () => finish({ completed: true, score: s.found, rounds: s.played, found: s.found, moves: 0 }));
    }

    function choose(x, y) {
      if (s.phase !== 'choose') return;
      const slot = potAt(x, y, s.xs, POT_Y);
      if (slot >= 0) reveal(slot);
    }

    layout(roundConfig(1, H).pots, false);
    bird.shadow = false;
    bird.loop('fly');
    refreshHud();
    const countdown = createCountdown(host, { hud, text, fx, icon: 'fx.heart', x: host.width / 2, y: 100, onDone: () => tl.after(300, startRound) });
    countdown.start();

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        countdown.update(dt);
        tl.update(dt);
        updateMove(dt);
        if (s.phase === 'shuffle') updateShuffle(dt);
        for (const p of s.pots) if (p.wob > 0) p.wob = Math.max(0, p.wob - dt);
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        for (const p of s.pots) if (!p.lifted) drawShadow(ctx, p.x, POT_Y + half - 3, 26);
        if (s.layer === 'behind') bird.draw(ctx, { shadow: false });
        const order = s.pots.slice().sort((a, b) => a.y - b.y);
        for (const p of order) {
          let dy = 0;
          if (p.wob > 0) dy = Math.round(Math.sin(p.wob / 25));
          else if (s.phase === 'choose' && Math.sin(s.time / 260 + p.slot * 1.9) > 0.9) dy = -1; // invite to tap
          drawSprite(ctx, potSpr, tagFrame(potSpr, p.lifted ? 'lifted' : 'closed'), Math.round(p.x - half), Math.round(p.y - half + dy));
        }
        // What was under a wrong pot peeks out in front of it (readable at 180x320).
        for (const p of s.pots) {
          const c = p.lifted && p.content && contentSpr[p.content];
          if (c) drawSprite(ctx, c, 0, Math.round(p.x - c.frameW / 2), FEET_IN - c.frameH + 3);
        }
        if (s.layer === 'front') bird.draw(ctx);
        fx.render(ctx);
        countdown.render(ctx);
      },
      pointer(evt) {
        if (s.destroyed || s.paused || !evt) return;
        // A tap, or a slower press released without dragging, both choose a pot.
        if (evt.type === 'tap') choose(evt.x, evt.y);
        else if (evt.type === 'release' && !evt.cancelled && (evt.kind === 'press' || evt.kind === 'longpress')) choose(evt.x0 ?? evt.x, evt.y0 ?? evt.y);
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
        s.move = null;
        s.cur = null;
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        const pot = potById(s.birdPot);
        return {
          mode: H.mode, maxRounds: H.rounds, phase: s.phase, round: s.round, found: s.found, played: s.played, xs: s.xs.slice(), potY: POT_Y,
          birdSlot: pot ? pot.slot : -1, swaps: s.swaps.map((p) => p.slice()), pots: s.pots.map((p) => ({ ...p })),
          ended: s.ended, result: s.result,
        };
      },
    };
  },
};
