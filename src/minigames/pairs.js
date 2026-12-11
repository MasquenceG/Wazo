/**
 * Jeu des paires (GDD §4.4 D) — turn the cards over two by two and find every
 * pair. No timer, no failure: the game ends when all pairs are found. Faces =
 * species already observed (frame 0 of `idle`), then owned treasures, then
 * foods (host.collection), seeded draw per game. A pair found: the bird is
 * happy and the species' call is played (host.signature), or the « treasure »
 * click. Not a pair: both cards turn back after 0.8 s, the bird tilts its head.
 * host.mode 'normal': 6 pairs (4 × 3) ; 'challenge' (« Grand jeu »): 8 pairs
 * (4 × 4). Numbers: pairsParams(mode) of src/game/minigame-rules.js. Contract 3
 * (docs/ARCHITECTURE.md). Gains, records and medals are NOT computed here.
 */
import { SPRITES } from '../data/sprites.js';
import { VISITORS } from '../data/visitors.js';
import { FOODS, TREASURES } from '../data/items.js';
import { mulberry32 } from '../game/rng.js';
import { drawSprite } from '../core/renderer.js';
import { pickFaces, dealDeck, cardSlots, cardAt, createPairsRun, flipCard, hideOpen } from './pairs-logic.js';
import { pairsParams } from '../game/minigame-rules.js';
import { clampDt, tagFrame, hasTag, makeText, createHud, createTimeline, createParticles, createBird } from './common.js';

const ID = 'pairs';
const DEAL_STEP_MS = 70; // one card every 70 ms
const DEAL_DROP_MS = 160; // a dealt card falls 8 px into place
const START_DELAY_MS = 300;
const CELEBRATE_MS = 900;
const END_DELAY_MS = 2400;
const BOB_MS = 260;

/** Ids that complete a deal when the collection is too short: every food, then every species. */
const EXTRA_FACES = [...FOODS.map((f) => f.id), ...VISITORS.map((v) => v.id)];
const NAMES = new Map([...VISITORS, ...TREASURES, ...FOODS].map((x) => [x.id, x.name]));
const SIGNATURES = new Map(VISITORS.map((v) => [v.id, v.signature]));

export default {
  id: ID,
  create(host) {
    const P = pairsParams(host.mode);
    const W = P.card.w;
    const H = P.card.h;
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: host.width / 2, y: P.birdFeetY });
    const cardSpr = host.sprites.getSprite('mg.card');
    const BACK = tagFrame(cardSpr, 'back');
    const FRONT = tagFrame(cardSpr, 'front');
    const flipTag = cardSpr.tags && cardSpr.tags.flip;
    const FLIPS = flipTag ? Array.from({ length: flipTag.to - flipTag.from + 1 }, (_, i) => flipTag.from + i) : [];
    const FLIP_MS = FLIPS.reduce((sum, f) => sum + (cardSpr.frames[f] ? cardSpr.frames[f].ms : 60), 0);

    // Seeded deal: faces from the collection, then the shuffled deck.
    const seed = Math.floor(host.rand() * 0x100000000) >>> 0;
    const rng = mulberry32(seed);
    const faces = pickFaces(host.collection, P.pairs, rng, { has: (id) => !!SPRITES[id], extra: EXTRA_FACES });
    const faceSpr = faces.map((f) => host.sprites.getSprite(f.id));
    const faceFrame = faces.map((f, i) => (f.kind === 'species' ? tagFrame(faceSpr[i], 'idle') : 0));
    const run = createPairsRun(dealDeck(faces.length, rng));
    const slots = cardSlots(P).slice(0, run.cards.length);
    const view = run.cards.map((_, i) => ({ x: slots[i].x, y: slots[i].y, shown: false, drop: 0, faceUp: false, anim: null, bob: 0 }));

    const s = {
      phase: 'deal', // deal → play ⇄ wait (two cards shown) → end → done
      time: 0,
      paused: false,
      destroyed: false,
      ended: false,
      result: null,
    };

    function refreshHud() {
      hud.set({ left: text('pairs.hudLeft', { found: run.found, total: run.total }), right: text('pairs.hudRight', { moves: run.moves }) });
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    const centre = (i) => ({ x: view[i].x + W / 2, y: view[i].y + H / 2 });

    function turn(i, toFront) {
      const v = view[i];
      v.anim = FLIPS.length ? { toFront, t: 0 } : null;
      if (!v.anim) v.faceUp = toFront;
    }

    function signatureOf(id) {
      if (typeof host.signature === 'function') return host.signature(id) || null;
      return SIGNATURES.get(id) || null;
    }

    function deal() {
      view.forEach((v, i) => tl.after(i * DEAL_STEP_MS, () => {
        v.shown = true;
        v.drop = DEAL_DROP_MS;
        if (i % 2 === 0) audio.sfx('click');
      }));
      tl.after(view.length * DEAL_STEP_MS + START_DELAY_MS, () => {
        s.phase = 'play';
        hud.say(text('pairs.start'), 1800);
        audio.voice('piou', f0);
      });
    }

    function lookAt(i) {
      const c = centre(i);
      if (Math.abs(c.x - bird.x) > 2) bird.flip = c.x < bird.x;
    }

    function celebrate(a, b) {
      const face = faces[run.cards[a].face];
      for (const i of [a, b]) {
        const c = centre(i);
        view[i].bob = BOB_MS;
        fx.sparkles(c.x, c.y, 4, 12);
      }
      if (face.kind === 'species') {
        const sig = signatureOf(face.id);
        if (sig) audio.visitorCall(sig);
        else audio.voice('chirp', f0);
      } else {
        // the « treasure » click
        audio.sfx('click');
        tl.after(60, () => audio.note(1047, 90, { wave: 'sine', gain: 0.12 }));
        tl.after(150, () => audio.note(1319, 160, { wave: 'sine', gain: 0.12 }));
      }
      bird.play('happy');
      fx.hearts(bird.x, bird.y - 34, 3);
      const name = NAMES.get(face.id);
      if (name) hud.say(name, 1500);
    }

    function endGame() {
      s.phase = 'end';
      refreshHud();
      hud.say(text('pairs.end', { moves: run.moves }));
      bird.flip = false;
      bird.loop('happy');
      fx.hearts(bird.x, bird.y - 34, 5);
      tl.after(500, () => fx.hearts(bird.x, bird.y - 34, 4));
      tl.after(900, () => fx.sparkles(bird.x, bird.y - 30, 8, 14));
      audio.voice('trill', f0);
      audio.sfx('bell');
      tl.after(1400, () => {
        if (hasTag(host.bird.sprite, 'wave')) bird.play('wave', { then: 'idle' });
        else bird.loop('idle');
      });
      tl.after(END_DELAY_MS, () => finish({ completed: true, score: run.moves, rounds: 0, found: run.found, moves: run.moves }));
    }

    function tap(i) {
      const res = flipCard(run, i);
      if (res === 'ignored') return;
      turn(i, true);
      audio.sfx('click');
      lookAt(i);
      if (res === 'first') return;
      refreshHud();
      if (res === 'mismatch') {
        s.phase = 'wait';
        tl.after(FLIP_MS, () => {
          bird.play('blink'); // tilts its head
          audio.note(392, 110, { wave: 'triangle', gain: 0.1 });
          tl.after(120, () => audio.note(330, 150, { wave: 'triangle', gain: 0.1 }));
        });
        // both faces stay visible 0.8 s once turned, then go back
        tl.after(FLIP_MS + P.mismatchSec * 1000, () => {
          for (const k of hideOpen(run)) turn(k, false);
          audio.sfx('click');
          if (s.phase === 'wait') s.phase = 'play';
        });
        return;
      }
      const a = run.cards.findIndex((c, k) => k !== i && c.matched && c.face === run.cards[i].face);
      tl.after(FLIP_MS, () => celebrate(a, i));
      if (res === 'win') {
        s.phase = 'end';
        tl.after(FLIP_MS + CELEBRATE_MS, endGame);
      }
    }

    refreshHud();
    deal();

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        tl.update(dt);
        for (const v of view) {
          if (v.drop > 0) v.drop = Math.max(0, v.drop - dt);
          if (v.bob > 0) v.bob = Math.max(0, v.bob - dt);
          if (v.anim) {
            v.anim.t += dt;
            if (v.anim.t >= FLIP_MS) {
              v.faceUp = v.anim.toFront;
              v.anim = null;
            }
          }
        }
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        view.forEach((v, i) => {
          if (!v.shown) return;
          let frame = v.faceUp ? FRONT : BACK;
          if (v.anim) {
            const order = v.anim.toFront ? FLIPS : FLIPS.slice().reverse();
            let t = v.anim.t;
            for (const f of order) {
              const ms = cardSpr.frames[f] ? cardSpr.frames[f].ms : 60;
              if (t < ms) {
                frame = f;
                break;
              }
              t -= ms;
            }
          }
          const k = v.drop / DEAL_DROP_MS;
          const dy = Math.round(-8 * k * k) - (v.anim ? 2 : 0) - (v.bob > 0 ? Math.round(2 * Math.sin((Math.PI * v.bob) / BOB_MS)) : 0);
          const alpha = 1 - k;
          const flipping = frame !== FRONT && frame !== BACK;
          // flat shadow under the card (narrower while it turns)
          const sw = flipping ? Math.round(W / 2) : W - 2;
          ctx.fillStyle = `rgba(46, 29, 38, ${(0.3 * alpha).toFixed(3)})`;
          ctx.fillRect(Math.round(v.x + (W - sw) / 2 + 1), v.y + H, sw, 2);
          drawSprite(ctx, cardSpr, frame, v.x, v.y + dy, { alpha });
          if (frame === FRONT) {
            const f = run.cards[i].face;
            const spr = faceSpr[f];
            drawSprite(ctx, spr, faceFrame[f], Math.round(v.x + (W - spr.frameW) / 2), Math.round(v.y + dy + (H - spr.frameH) / 2), { alpha });
          }
        });
        bird.draw(ctx);
        fx.render(ctx);
      },
      pointer(evt) {
        if (s.destroyed || s.paused || !evt || evt.type !== 'press') return;
        if (s.phase !== 'play' && s.phase !== 'wait') return;
        const i = cardAt(evt.x, evt.y, slots, P.card);
        if (i >= 0) tap(i);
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
      },
      /** Debug / tests only (not part of Contract 3). */
      debug() {
        return {
          mode: P.mode, seed, phase: s.phase, time: s.time, faces: faces.map((f) => ({ ...f })),
          cards: run.cards.map((c, i) => ({ ...c, x: view[i].x, y: view[i].y, faceUp: view[i].faceUp, shown: view[i].shown })),
          open: run.open.slice(), moves: run.moves, found: run.found, total: run.total, card: { ...P.card },
          birdX: bird.x, birdY: bird.y, ended: s.ended, result: s.result,
        };
      },
    };
  },
};
