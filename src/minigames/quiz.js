/**
 * L'œil du naturaliste (docs/V1.3.md §1, level 4) — ten birds to name: a silhouette, a
 * glimpse through a small round hole, or the clues of a species page. No timer, a
 * mistake is never punished: the right name, the bird and a line of its anecdote are
 * shown. Rules and fairness of the decoys: quiz-logic.js. The picture card is drawn here ;
 * the names are HTML buttons (host.setPanel, Contract 3). Gains are NOT computed here.
 */
import { VISITORS } from '../data/visitors.js';
import { DECORS } from '../data/decors.js';
import { SPRITES } from '../data/sprites.js';
import { drawSprite } from '../core/renderer.js';
import { mulberry32 } from '../game/rng.js';
import { quizParams } from '../game/minigame-rules.js';
import { buildQuiz, createQuizRun, answerQuiz, nextQuestion, firstSentence, placesByRarity } from './quiz-logic.js';
import {
  clampDt, tagFrame, hasTag, makeText, createHud, createTimeline, createParticles, createBird, paintedSprite, spritePixels, buzz,
} from './common.js';

const ID = 'quiz';
const INTRO_MS = 500;
const GUARD_MS = 350; // a double tap never answers the next question
const REVEAL_MS = 420;
const END_DELAY_MS = 2600;
const ZOOM = 4;
const CARD = { x: 66, y: 31, w: 106, h: 98 };
const PIC = { x: CARD.x + 5, y: CARD.y + 1 }; // top-left of the 96 px picture
const PANEL_TOP = 134;
const INK = '#2e1d26';
const COLORS = { paper: '#fff6e6', sky: '#c7ecf7', edge: '#d9a066', shade: '#24513f', cover: '#3a7d44', coverDot: '#24513f', ring: '#ffd37a' };

const BY_ID = new Map(VISITORS.map((v) => [v.id, v]));

export default {
  id: ID,
  create(host) {
    const P = quizParams();
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: 34, y: CARD.y + CARD.h });
    const rand = mulberry32(Math.floor(host.rand() * 0x100000000) >>> 0);
    const spriteOf = (id) => host.sprites.getSprite(id);
    const seen = ((host.collection && host.collection.species) || []).filter((id) => BY_ID.has(id));
    const run = createQuizRun(buildQuiz({
      visitors: VISITORS.filter((v) => SPRITES[v.id]),
      seen,
      decors: DECORS,
      P,
      rand,
      pixels: (id) => spritePixels(spriteOf(id), tagFrame(spriteOf(id), 'idle')),
    }));
    const total = run.questions.length;
    const shadows = new Map();

    const s = { phase: 'intro', time: 0, guard: 0, reveal: 0, last: null, paused: false, destroyed: false, ended: false, result: null };

    const question = () => run.questions[run.index] || run.questions[total - 1];
    const setPanel = (spec) => {
      if (typeof host.setPanel === 'function') host.setPanel(spec);
    };

    /** The bird as a flat shadow. */
    function shadowOf(id) {
      if (!shadows.has(id)) {
        const spr = spriteOf(id);
        shadows.set(id, paintedSprite(spr.frameW, spr.frameH, (cx) => {
          drawSprite(cx, spr, tagFrame(spr, 'idle'), 0, 0);
          cx.globalCompositeOperation = 'source-in';
          cx.fillStyle = COLORS.shade;
          cx.fillRect(0, 0, spr.frameW, spr.frameH);
        }));
      }
      return shadows.get(id);
    }

    function refreshHud() {
      hud.set({ left: text('quiz.hudLeft', { found: run.found }), right: text('quiz.hudRight', { n: Math.min(run.index + 1, total), total }) });
    }

    function clueLines(v) {
      const where = placesByRarity(v, DECORS).map((g) => `${g.decors.join(', ')} (${text(`quiz.rarity.${g.rarity}`)})`).join(' ; ');
      return [
        { label: text('quiz.latin'), text: v.latin, italic: true },
        { label: text('quiz.when'), text: v.season },
        { label: text('quiz.where'), text: where },
      ];
    }

    function ask() {
      const q = question();
      s.phase = 'ask';
      s.guard = GUARD_MS;
      s.reveal = 0;
      s.last = null;
      refreshHud();
      setPanel({
        card: q.type === 'clues' ? { x: CARD.x + 3, y: CARD.y + 3, w: CARD.w - 6, h: CARD.h - 6, lines: clueLines(BY_ID.get(q.answer)) } : null,
        panel: { top: PANEL_TOP, title: text(`quiz.prompt.${q.type}`), choices: q.options.map((id) => ({ id, label: BY_ID.get(id).name })) },
        onPick: pick,
      });
    }

    function pick(id) {
      if (s.destroyed || s.paused || s.guard > 0) return;
      if (s.phase === 'answer') {
        if (id === 'next') next();
        return;
      }
      if (s.phase !== 'ask') return;
      const q = question();
      const res = answerQuiz(run, id);
      if (res === 'ignored') return;
      const v = BY_ID.get(q.answer);
      const good = res === 'good';
      s.phase = 'answer';
      s.guard = GUARD_MS;
      s.reveal = REVEAL_MS;
      s.last = res;
      refreshHud();
      if (good) {
        buzz(host, 12);
        audio.note(784, 90, { wave: 'triangle', gain: 0.14 });
        tl.after(90, () => audio.note(1047, 150, { wave: 'triangle', gain: 0.14 }));
        if (v.signature) tl.after(320, () => audio.visitorCall(v.signature));
        bird.play('happy');
        fx.hearts(bird.x, bird.y - 36, 3);
        fx.sparkles(CARD.x + CARD.w / 2, CARD.y + CARD.h / 2, 7, 34);
      } else {
        audio.note(440, 110, { wave: 'triangle', gain: 0.08 });
        tl.after(120, () => audio.note(392, 160, { wave: 'triangle', gain: 0.08 }));
        bird.play('blink');
      }
      const choices = [{ id: v.id, label: v.name, state: 'good' }];
      if (!good) choices.unshift({ id, label: BY_ID.get(id).name, state: 'bad' });
      setPanel({
        card: null,
        panel: {
          top: PANEL_TOP,
          title: good ? text('quiz.good', { variant: run.index }) : text('quiz.bad', { species: v.name }),
          tone: good ? 'good' : 'soft',
          choices,
          note: firstSentence(v.anecdote),
          button: { id: 'next', label: text(run.index + 1 >= total ? 'quiz.finish' : 'quiz.next') },
        },
        onPick: pick,
      });
    }

    function next() {
      audio.sfx('click');
      if (nextQuestion(run)) ask();
      else endGame();
    }

    function endGame() {
      s.phase = 'end';
      setPanel(null);
      const perfect = run.found >= total;
      hud.say(perfect ? text('quiz.perfect') : text('quiz.end', { found: run.found, total }));
      bird.x = host.width / 2;
      bird.y = 290;
      bird.loop('happy');
      fx.hearts(bird.x, bird.y - 34, 5);
      tl.after(600, () => fx.sparkles(bird.x, bird.y - 30, perfect ? 12 : 6, 20));
      audio.voice('trill', f0);
      audio.sfx('bell');
      tl.after(1500, () => {
        if (hasTag(host.bird.sprite, 'wave')) bird.play('wave', { then: 'idle' });
        else bird.loop('idle');
      });
      tl.after(END_DELAY_MS, () => finish({ completed: true, score: run.found, rounds: 0, found: run.found, moves: 0 }));
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    // -- the picture card ---------------------------------------------------

    function drawPicture(ctx, spr, frame) {
      if (!spr.image) return;
      ctx.drawImage(spr.image, frame * spr.frameW, 0, spr.frameW, spr.frameH, PIC.x, PIC.y, spr.frameW * ZOOM, spr.frameH * ZOOM);
    }

    /** Leafy cover with a round hole of radius r around (cx, cy). */
    function drawCover(ctx, cx, cy, r) {
      const x0 = CARD.x + 3;
      const x1 = CARD.x + CARD.w - 3;
      const row = (y, a, b, color) => {
        ctx.fillStyle = color;
        if (b > a) ctx.fillRect(a, y, b - a, 1);
      };
      for (let y = CARD.y + 3; y < CARD.y + CARD.h - 3; y++) {
        const dy = y + 0.5 - cy;
        const half = Math.abs(dy) < r ? Math.round(Math.sqrt(r * r - dy * dy)) : 0;
        const rim = Math.abs(dy) < r + 2 ? Math.round(Math.sqrt((r + 2) ** 2 - dy * dy)) : 0;
        const l = Math.round(cx);
        if (!rim) {
          row(y, x0, x1, COLORS.cover);
          continue;
        }
        row(y, x0, Math.max(x0, l - rim), COLORS.cover);
        row(y, Math.min(x1, l + rim), x1, COLORS.cover);
        row(y, Math.max(x0, l - rim), Math.max(x0, l - half), COLORS.ring);
        row(y, Math.min(x1, l + half), Math.min(x1, l + rim), COLORS.ring);
      }
      // little leaves, away from the hole
      ctx.fillStyle = COLORS.coverDot;
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
          const x = x0 + 4 + i * 12 + (j % 2) * 6;
          const y = CARD.y + 8 + j * 11;
          if (x + 5 > x1 || y + 3 > CARD.y + CARD.h - 3 || (x + 2 - cx) ** 2 + (y + 1 - cy) ** 2 < (r + 6) ** 2) continue;
          ctx.fillRect(x + 1, y, 3, 1);
          ctx.fillRect(x, y + 1, 4, 1);
          ctx.fillRect(x + 1, y + 2, 2, 1);
        }
      }
    }

    function drawCard(ctx) {
      const { x, y, w, h } = CARD;
      ctx.fillStyle = 'rgba(29, 20, 24, 0.4)';
      ctx.fillRect(x + 2, y + 3, w, h);
      ctx.fillStyle = INK;
      ctx.fillRect(x + 1, y, w - 2, h);
      ctx.fillRect(x, y + 1, w, h - 2);
      ctx.fillStyle = COLORS.edge;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      const q = question();
      const open = s.phase === 'answer' ? 1 - s.reveal / REVEAL_MS : 0;
      const text0 = q.type === 'clues' && s.phase !== 'answer';
      ctx.fillStyle = text0 ? COLORS.paper : COLORS.sky;
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      if (text0 || s.phase === 'intro') return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 3, y + 3, w - 6, h - 6);
      ctx.clip();
      const spr = spriteOf(q.answer);
      const idle = spr.tags && spr.tags.idle ? spr.tags.idle : { from: 0, to: 0 };
      const frame = s.phase === 'answer' && open >= 1 ? idle.from + (Math.floor(s.time / 400) % (idle.to - idle.from + 1)) : idle.from;
      if (q.type === 'silhouette' && open < 1) {
        drawPicture(ctx, shadowOf(q.answer), 0);
        if (open > 0) {
          ctx.globalAlpha = open;
          drawPicture(ctx, spr, frame);
          ctx.globalAlpha = 1;
        }
      } else {
        drawPicture(ctx, spr, frame);
      }
      if (q.type === 'glimpse' && open < 1) {
        drawCover(ctx, PIC.x + (q.spot.x + 0.5) * ZOOM, PIC.y + (q.spot.y + 0.5) * ZOOM, (P.glimpseRadius + 0.5) * ZOOM + open * open * 100);
      }
      ctx.restore();
    }

    refreshHud();
    hud.set({ right: '' });
    tl.after(INTRO_MS, () => {
      audio.voice('piou', f0);
      if (total) ask();
      else finish({ completed: false, score: 0, rounds: 0, found: 0, moves: 0 });
    });

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        if (s.guard > 0) s.guard = Math.max(0, s.guard - dt);
        if (s.reveal > 0) s.reveal = Math.max(0, s.reveal - dt);
        tl.update(dt);
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        if (s.phase !== 'end' && s.phase !== 'done') drawCard(ctx);
        bird.draw(ctx);
        fx.render(ctx);
      },
      pointer() {}, // the names are HTML buttons
      pause() {
        s.paused = true;
      },
      resume() {
        s.paused = false;
      },
      destroy() {
        if (s.destroyed) return;
        s.destroyed = true;
        setPanel(null);
        tl.clear();
        fx.clear();
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        return {
          mode: P.mode, phase: s.phase, time: s.time, index: run.index, total, found: run.found, last: s.last,
          question: question(), questions: run.questions, ended: s.ended, result: s.result,
        };
      },
    };
  },
};
