/**
 * Chant en écho (GDD §4.4 B) — the bird sings melodies on its perch (feet at
 * y = 110) while 4 flowers light up; the player repeats them by tapping the
 * flowers. No time limit, 1 joker. host.mode 'normal': round r = r + 1 notes,
 * victory at round 12 ; 'challenge' (« Chœur »): r + 2 notes, faster, victory
 * at round 14. Numbers and formulas: echoParams(mode) of src/game/minigame-rules.js.
 * Contract 3 (docs/ARCHITECTURE.md). Gains are NOT computed here.
 */
import { COLORS } from '../data/colors.js';
import { drawSprite, drawShadow } from '../core/renderer.js';
import { FLOWER_SWATCHES, sequenceForRound, roundTiming, flowerAt, createEchoRun, echoTap } from './echo-logic.js';
import { echoParams } from '../game/minigame-rules.js';
import { clampDt, tagFrame, makeText, createHud, createTimeline, createParticles, createBird, createCountdown } from './common.js';

const ID = 'echo';
const LEAD_MS = 650; // from « Écoute bien… » to the first note
const TAP_MIN_LIT_MS = 220;
const JOKER_BUBBLE_MS = 1600;
const END_DELAY_MS = 2400;

function swatchRamp(color) {
  const sw = COLORS.find((c) => c.id === FLOWER_SWATCHES[color]);
  return sw ? sw.ramp : null;
}

export default {
  id: ID,
  create(host) {
    const E = echoParams(host.mode);
    const flowers = E.flowers;
    const hz = E.notesHz;
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: host.width / 2, y: E.birdFeetY });
    bird.shadow = false; // on its perch
    const perch = host.sprites.getSprite('perch.branch');
    const perchOrigin = perch.origin || { x: 32, y: 13 };
    const bubble = host.sprites.getSprite('ui.bubble');
    const noteIcon = host.sprites.getSprite('fx.note');
    const flowerSpr = flowers.map((f) => {
      const ramp = swatchRamp(f.color);
      return ramp ? host.sprites.getRecolored('mg.flower', { accent: ramp }) : host.sprites.getSprite('mg.flower');
    });

    const s = {
      phase: 'countdown', // countdown → listen ⇄ input → feedback → … → end → done
      seq: [],
      run: createEchoRun({ jokers: E.jokers }),
      timing: roundTiming(1, E),
      lit: flowers.map(() => 0),
      listenT: 0,
      noteIdx: 0,
      bubbleMs: 0,
      time: 0,
      paused: false,
      destroyed: false,
      ended: false,
      result: null,
    };

    const countdown = createCountdown(host, { hud, text, fx, icon: 'fx.note', x: host.width / 2, y: 150, onDone: () => tl.after(500, startRound) });

    const dirTo = (x) => (x < bird.x ? -1 : 1);
    const beak = () => ({ x: bird.x + (bird.flip ? -13 : 13), y: bird.y - 28 });

    function refreshHud() {
      const round = s.run.round;
      // left: length of the melody to repeat ; right: the round (shown once)
      hud.set({ left: text('echo.hudLeft', { notes: E.seqLength(round) }), right: text('echo.hudRight', { round, max: E.maxRounds }) });
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    function startRound() {
      s.seq = sequenceForRound(s.seq, E.seqLength(s.run.round), host.rand, flowers.length);
      s.timing = roundTiming(s.run.round, E);
      refreshHud();
      startListen();
    }

    /** The bird (re)sings the whole current sequence. */
    function startListen() {
      s.phase = 'listen';
      s.listenT = -LEAD_MS;
      s.noteIdx = 0;
      s.lit.fill(0);
      s.bubbleMs = 0;
      bird.flip = false;
      bird.loop('idle');
      hud.say(text('echo.listen'));
      audio.voice('piou', f0);
    }

    function sing(k) {
      const { litMs } = s.timing;
      s.lit[k] = litMs;
      audio.note(hz[k], litMs);
      fx.sparkles(flowers[k].x, flowers[k].y - 4, 2, 9);
      bird.flip = dirTo(flowers[k].x) < 0;
      if (bird.tag !== 'sing') bird.loop('sing');
      const b = beak();
      fx.note(b.x, b.y, bird.flip ? -1 : 1);
    }

    function updateListen(dt) {
      s.listenT += dt;
      const { noteMs } = s.timing;
      while (s.noteIdx < s.seq.length && s.listenT >= s.noteIdx * noteMs) sing(s.seq[s.noteIdx++]);
      if (s.noteIdx >= s.seq.length && s.listenT >= s.seq.length * noteMs) beginInput();
    }

    function beginInput() {
      s.phase = 'input';
      s.run.index = 0;
      bird.loop('idle');
      hud.say(text('echo.yourTurn'));
    }

    function playTap(k) {
      const ms = Math.max(TAP_MIN_LIT_MS, s.timing.litMs);
      s.lit[k] = ms;
      audio.note(hz[k], s.timing.litMs);
      fx.sparkles(flowers[k].x, flowers[k].y - 4, 2, 9);
      fx.note(flowers[k].x, flowers[k].y - 16, dirTo(flowers[k].x) * -1);
      bird.flip = dirTo(flowers[k].x) < 0;
    }

    function celebrate() {
      bird.loop('happy');
      fx.hearts(bird.x, bird.y - 34, 4);
      tl.after(600, () => fx.hearts(bird.x, bird.y - 34, 3));
      tl.after(900, () => fx.sparkles(bird.x, bird.y - 30, 6, 12));
      audio.voice('trill', f0);
      tl.after(1600, () => bird.loop('idle'));
    }

    function onTap(k) {
      const expected = s.seq[s.run.index];
      playTap(k);
      const res = echoTap(s.run, s.seq, k, E.maxRounds);
      const after = Math.min(400, s.timing.litMs);
      if (res === 'round') {
        s.phase = 'feedback';
        hud.say(text('echo.good'));
        tl.after(after, () => {
          bird.play('happy');
          audio.voice('trill', f0);
          fx.hearts(bird.x, bird.y - 34, 3);
        });
        tl.after(after + 1100, startRound);
      } else if (res === 'win') {
        s.phase = 'end';
        refreshHud();
        hud.say(text(E.mode === 'hard' ? 'echo.hardWin' : 'echo.win'));
        tl.after(after, () => {
          hz.forEach((h, i) => tl.after(i * 150, () => audio.note(h, 140, { gain: 0.18 })));
          tl.after(hz.length * 150, () => audio.sfx('bell'));
          celebrate();
          flowers.forEach((f, i) => tl.after(i * 150, () => { s.lit[i] = 700; fx.sparkles(f.x, f.y - 4, 2, 6); }));
        });
        tl.after(END_DELAY_MS, () => finish({ completed: true, score: s.run.notes, rounds: s.run.rounds, found: 0, moves: 0 }));
      } else if (res === 'joker') {
        s.phase = 'feedback';
        hud.say(text('echo.joker'));
        tl.after(after, () => {
          s.bubbleMs = JOKER_BUBBLE_MS;
          bird.flip = false;
          bird.play('hop');
          audio.voice('chirp', f0);
        });
        tl.after(after + JOKER_BUBBLE_MS, startListen); // same sequence
      } else if (res === 'end') {
        s.phase = 'end';
        tl.after(after, () => {
          // gently show the note that was expected, then celebrate what was sung
          s.lit[expected] = 650;
          audio.note(hz[expected], 300, { gain: 0.12 });
          bird.flip = dirTo(flowers[expected].x) < 0;
        });
        tl.after(after + 700, () => {
          hud.say(text('echo.end', { n: s.run.notes }));
          celebrate();
          audio.sfx('bell');
        });
        tl.after(after + 700 + END_DELAY_MS, () => finish({ completed: true, score: s.run.notes, rounds: s.run.rounds, found: 0, moves: 0 }));
      }
    }

    refreshHud();
    countdown.start();

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        countdown.update(dt);
        tl.update(dt);
        if (s.phase === 'listen') updateListen(dt);
        for (let i = 0; i < s.lit.length; i++) if (s.lit[i] > 0) s.lit[i] = Math.max(0, s.lit[i] - dt);
        if (s.bubbleMs > 0) s.bubbleMs = Math.max(0, s.bubbleMs - dt);
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        drawSprite(ctx, perch, 0, Math.round(bird.x - perchOrigin.x), Math.round(E.birdFeetY - perchOrigin.y));
        bird.draw(ctx);
        if (s.bubbleMs > 0) {
          const bx = Math.round(bird.x + (bird.flip ? -26 : 10));
          const by = Math.round(bird.y - 52);
          drawSprite(ctx, bubble, 0, bx, by);
          drawSprite(ctx, noteIcon, 0, bx + 4, by + 3);
        }
        const half = E.flowerSize / 2;
        flowers.forEach((f, i) => {
          const sprite = flowerSpr[i];
          const on = s.lit[i] > 0;
          let dy = on ? -1 : 0;
          if (!on && s.phase === 'input' && Math.sin(s.time / 280 + i * 1.7) > 0.85) dy = -1; // invite to tap
          drawShadow(ctx, f.x, f.y + half - 1, 14);
          drawSprite(ctx, sprite, tagFrame(sprite, on ? 'on' : 'off'), f.x - half, f.y - half + dy);
        });
        fx.render(ctx);
        countdown.render(ctx);
      },
      pointer(evt) {
        if (s.destroyed || s.paused || !evt || evt.type !== 'press' || s.phase !== 'input') return;
        const k = flowerAt(evt.x, evt.y, flowers, E.flowerHit);
        if (k >= 0) onTap(k);
      },
      pause() {
        s.paused = true;
      },
      resume() {
        if (!s.paused) return;
        s.paused = false;
        // A melody cut by the pause is sung again from its first note.
        if (s.phase === 'listen') startListen();
      },
      destroy() {
        s.destroyed = true;
        tl.clear();
        fx.clear();
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        return { mode: E.mode, maxRounds: E.maxRounds, phase: s.phase, seq: s.seq.slice(), run: { ...s.run }, timing: { ...s.timing }, lit: s.lit.slice(), ended: s.ended, result: s.result };
      },
    };
  },
};
