/**
 * Nid douillet (docs/V1.3.md §1, level 6) — three nests to fill with twigs, moss,
 * feathers and leaves. A touch turns a piece of the reserve, a slide carries it (it
 * floats above the finger, a magnet finds the nearest free place) ; a touch on a piece
 * of the nest sends it back. No timer, no failure ; the helping hand puts one right piece.
 * Rules: cozy-logic.js, numbers: cozyParams(). Gains are NOT computed here.
 */
import { mulberry32 } from '../game/rng.js';
import { drawSprite } from '../core/renderer.js';
import { cozyParams, cozySeeds } from '../game/minigame-rules.js';
import {
  createNest, cellsOf, sizeOf, cellsLeft, isFull, placePiece, liftPiece, turnPiece, snapPlace, helpNest,
} from './cozy-logic.js';
import { clampDt, clamp, makeText, createHud, createTimeline, createParticles, createBird, paintedSprite, buzz } from './common.js';

const ID = 'cozy';
const INTRO_MS = 500;
const CHEER_MS = 1900;
const END_DELAY_MS = 2600;
const HELP_MS = 5000;
const FLY_MS = 480;
const RETURN_MS = 200;
const POP_MS = 150;
const BOARD_CY = 92;
const HOME = { x: 29, y: 313 };
const TRAY = { x: 4, y: 159, w: 172, h: 106, cols: 4, slotW: 43, slotH: 53 };
const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const INK = '#2e1d26';

/** Material → [base, light, dark]. */
const SKIN = {
  twig: ['#d9a066', '#ecd29b', '#a0663d'],
  moss: ['#6cb04a', '#b5dc63', '#3a7d44'],
  feather: ['#cbdfe8', '#fff6e6', '#8fb0c2'],
  leaf: ['#e0703a', '#ffb45e', '#a03c2b'],
};

/** Texture of one cell, `u` px wide (22 in the nest, 9 in the reserve). */
function paintCell(ctx, material, x, y, u, k) {
  const [base, light, dark] = SKIN[material];
  const r = (c, a, b, w, h) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + a, y + b, w, h);
  };
  r(base, 0, 0, u, u);
  if (u < 14) {
    // reserve: two touches are enough
    if (material === 'twig') { r(light, 1, 2, 6, 1); r(dark, 2, 6, 6, 1); }
    else if (material === 'moss') { r(light, 2, 2, 2, 1); r(light, 6, 5, 1, 1); r(dark, 4, 6, 2, 1); }
    else if (material === 'feather') { r(light, 1, 1, 5, 2); r(dark, 2, 6, 5, 1); }
    else { r(light, 1, 4, 7, 1); r(dark, 4, 1, 1, 7); }
    return;
  }
  const o = k % 2;
  if (material === 'twig') {
    r(light, 1, 3 + o, 12, 2); r(light, 13, 4 + o, 7, 1); r(dark, 2, 6 + o, 17, 1);
    r(light, 6, 10, 14, 2); r(dark, 3, 13, 17, 1); r(dark, 1, 9, 5, 1);
    r(light, 1, 17 - o, 9, 1); r(light, 10, 16 - o, 8, 2); r(dark, 6, 19, 13, 1);
  } else if (material === 'moss') {
    for (const [a, b] of [[3, 3], [11, 2], [17, 6], [6, 9], [13, 11], [3, 15], [10, 17], [17, 16]]) {
      r(light, a + o, b, 2, 1); r(light, a + o - 1, b + 1, 4, 1); r(dark, a + o, b + 2, 3, 1);
    }
  } else if (material === 'feather') {
    // two plumes lying one above the other: barbs, quill, notches
    for (const [a, b] of [[1 + o, 2], [3 - o, 12]]) {
      r(light, a + 5, b, 9, 1); r(light, a + 3, b + 1, 13, 1); r(light, a + 2, b + 2, 15, 3); r(light, a + 3, b + 5, 11, 1); r(light, a + 5, b + 6, 6, 1);
      r(dark, a, b + 3, 16, 1); r(dark, a + 7, b + 4, 1, 2); r(dark, a + 12, b + 1, 1, 2);
    }
  } else {
    const a = 4 + o * 2;
    r(light, a + 2, 4, 6, 1); r(light, a, 5, 10, 3); r(light, a - 1, 8, 12, 4); r(light, a + 1, 12, 9, 3); r(light, a + 3, 15, 4, 2);
    r(dark, a + 4, 5, 1, 14); r(dark, a + 2, 8, 2, 1); r(dark, a + 5, 9, 3, 1); r(dark, a + 1, 11, 3, 1); r(dark, a + 5, 12, 3, 1);
  }
}

/** A whole piece: cells + outline along its border. */
function drawPiece(ctx, cells, material, x, y, u, outline = INK) {
  const has = new Set(cells.map((c) => c.join(',')));
  cells.forEach(([cx, cy], k) => paintCell(ctx, material, x + cx * u, y + cy * u, u, k));
  ctx.fillStyle = outline;
  for (const [cx, cy] of cells) {
    const px = x + cx * u;
    const py = y + cy * u;
    if (!has.has(`${cx},${cy - 1}`)) ctx.fillRect(px, py, u, 1);
    if (!has.has(`${cx},${cy + 1}`)) ctx.fillRect(px, py + u - 1, u, 1);
    if (!has.has(`${cx - 1},${cy}`)) ctx.fillRect(px, py, 1, u);
    if (!has.has(`${cx + 1},${cy}`)) ctx.fillRect(px + u - 1, py, 1, u);
  }
}

export default {
  id: ID,
  create(host) {
    const P = cozyParams();
    const U = P.cell;
    const T = P.trayCell;
    const audio = host.audio;
    const f0 = host.bird.voiceF0 || 2600;
    const text = makeText(host);
    const hud = createHud(host);
    const tl = createTimeline();
    const fx = createParticles(host);
    const bird = createBird(host, { x: HOME.x, y: HOME.y });
    const rand = mulberry32(Math.floor(host.rand() * 0x100000000) >>> 0);
    const max = P.grids.length;

    const s = {
      phase: 'intro', // intro → play ⇄ cheer → end → done
      time: 0, round: 0, hints: 0, clean: 0, placed: 0,
      paused: false, destroyed: false, ended: false, result: null,
    };
    let nest = null;
    let view = []; // { x, y, u, pop, slide } per piece ; slide = { x, y, u, t }
    let board = null; // { x, y, w, h }
    let nestSprite = null;
    let held = null; // { i, x, y, target }
    let pressed = -1;
    let flight = null;

    const setPanel = (spec) => {
      if (typeof host.setPanel === 'function') host.setPanel(spec);
    };

    function refreshHud() {
      hud.set({ left: text('cozy.hudLeft', { round: Math.min(s.round + 1, max), max }), right: nest ? text('cozy.hudRight', { left: cellsLeft(nest) }) : '' });
    }

    function refreshPanel() {
      if (s.phase !== 'play') {
        setPanel(null);
        return;
      }
      // cost really paid: nothing any more once the least of 5 seeds per nest is reached
      const cost = cozySeeds(max, s.hints) - cozySeeds(max, s.hints + 1);
      setPanel({
        panel: { top: 279, left: 58, right: 6, button: { id: 'hint', label: cost > 0 ? text('cozy.hint', { n: cost }) : text('cozy.hintFree'), primary: false } },
        onPick: (id) => {
          if (id === 'hint') hint();
        },
      });
    }

    // -- places on the screen ------------------------------------------------

    /** Top-left corner of piece i resting in the reserve. */
    function slotPlace(i) {
      const { w, h } = sizeOf(cellsOf(nest.pieces[i]));
      const cx = TRAY.x + (i % TRAY.cols) * TRAY.slotW + TRAY.slotW / 2;
      const cy = TRAY.y + Math.floor(i / TRAY.cols) * TRAY.slotH + TRAY.slotH / 2;
      return { x: Math.round(cx - (w * T) / 2), y: Math.round(cy - (h * T) / 2), u: T };
    }

    function restPlace(i) {
      const { at } = nest.pieces[i];
      return at ? { x: board.x + at.x * U, y: board.y + at.y * U, u: U } : slotPlace(i);
    }

    /** Where the held piece floats: above the finger, inside the screen. */
    function floatPlace(i, px, py) {
      const { w, h } = sizeOf(cellsOf(nest.pieces[i]));
      return {
        x: Math.round(clamp(px - (w * U) / 2, 2, host.width - 2 - w * U)),
        y: Math.round(clamp(py - P.liftPx - h * U, 24, host.height - h * U)),
        u: U,
      };
    }

    function pieceAt(x, y) {
      const gx = Math.floor((x - board.x) / U);
      const gy = Math.floor((y - board.y) / U);
      const inNest = nest.pieces.findIndex((p) => p.at && cellsOf(p).some(([cx, cy]) => p.at.x + cx === gx && p.at.y + cy === gy));
      if (inNest >= 0) return inNest;
      if (x < TRAY.x || y < TRAY.y || x >= TRAY.x + TRAY.w || y >= TRAY.y + TRAY.h) return -1;
      const i = Math.floor((x - TRAY.x) / TRAY.slotW) + TRAY.cols * Math.floor((y - TRAY.y) / TRAY.slotH);
      return nest.pieces[i] && !nest.pieces[i].at ? i : -1;
    }

    function slideFrom(i, from) {
      view[i].slide = { ...from, t: 0 };
    }

    // -- nests ----------------------------------------------------------------

    function paintNest(cx, w, h, m) {
      const straw = ['#d9a066', '#c89e5e', '#ecd29b', '#66402c', '#b45f2b', '#a0663d'];
      const inside = (x, y) => {
        const r = 14;
        const dx = Math.max(r - x, x - (w - 1 - r), 0);
        const dy = Math.max(r - y, y - (h - 1 - r), 0);
        return dx * dx + dy * dy <= r * r;
      };
      const span = (y) => {
        let a = 0;
        while (a < w && !inside(a, y)) a += 1;
        return a;
      };
      for (let y = 0; y < h; y++) {
        const a = span(y);
        cx.fillStyle = INK;
        cx.fillRect(a, y, w - 2 * a, 1);
        if (y > 0 && y < h - 1) {
          const b = Math.max(a, span(Math.max(0, y - 1)), span(Math.min(h - 1, y + 1))) + 1;
          cx.fillStyle = '#a0663d';
          cx.fillRect(b, y, w - 2 * b, 1);
        }
      }
      // stalks woven around the hollow
      const weave = mulberry32(w * 31 + h);
      for (let n = 0; n < 230; n++) {
        const len = 5 + Math.floor(weave() * 9);
        const along = weave() < w / (w + h);
        const side = weave() < 0.5;
        const depth = 1 + Math.floor(weave() * (m - 3));
        const x = along ? Math.floor(weave() * (w - len)) : side ? depth : w - 2 - depth;
        const y = along ? (side ? depth : h - 2 - depth) : Math.floor(weave() * (h - len));
        cx.fillStyle = straw[Math.floor(weave() * straw.length)];
        const bend = Math.floor(weave() * 3) - 1;
        for (let k = 0; k < len; k++) {
          const off = k > len / 2 ? bend : 0;
          const qx = along ? x + k : x + off;
          const qy = along ? y + off : y + k;
          if (inside(qx - 1, qy - 1) && inside(qx + 1, qy + 1)) cx.fillRect(qx, qy, 1, 1);
        }
      }
      // a few stalks stick out
      for (let n = 0; n < 34; n++) {
        const len = 7 + Math.floor(weave() * 8);
        const slope = (weave() - 0.5) * 0.8;
        const along = n % 3 > 0;
        const x = along ? 6 + weave() * (w - 24) : n % 2 ? -4 : w - len + 3;
        const y = along ? (n % 2 ? 1 + weave() * 2 : h - 4 + weave() * 3) : 12 + weave() * (h - 24);
        for (let k = 0; k < len; k++) {
          cx.fillStyle = k === 0 || k === len - 1 ? '#66402c' : straw[n % 3];
          cx.fillRect(Math.round(x + k), Math.round(y + (k - len / 2) * slope), 1, 1);
        }
      }
      // the hollow, its cells just visible
      const iw = w - 2 * m;
      const ih = h - 2 * m;
      cx.fillStyle = INK;
      cx.fillRect(m - 1, m - 1, iw + 2, ih + 2);
      for (let y = 0; y < ih / U; y++) {
        for (let x = 0; x < iw / U; x++) {
          cx.fillStyle = '#4a2c34';
          cx.fillRect(m + x * U, m + y * U, U, U);
          cx.fillStyle = '#3a2229';
          cx.fillRect(m + x * U + 1, m + y * U + 1, U - 2, U - 2);
          cx.fillStyle = '#2e1d26';
          cx.fillRect(m + x * U + 1, m + y * U + 1, U - 2, 2);
        }
      }
    }

    function openNest() {
      nest = createNest(P.grids[s.round], P, rand);
      const w = nest.cols * U;
      const h = nest.rows * U;
      board = { x: Math.round((host.width - w) / 2), y: Math.round(BOARD_CY - h / 2), w, h };
      const m = 10;
      const out = 5; // room for the stalks around
      nestSprite = paintedSprite(w + 2 * (m + out), h + 2 * (m + out), (cx) => {
        cx.translate(out, out);
        paintNest(cx, w + 2 * m, h + 2 * m, m);
      });
      view = nest.pieces.map((_, i) => ({ ...slotPlace(i), pop: 0, slide: null }));
      held = null;
      pressed = -1;
      s.phase = 'play';
      refreshHud();
      refreshPanel();
    }

    function settled(i) {
      s.placed += 1;
      const c = cellsOf(nest.pieces[i]);
      audio.note(PENTA[Math.min(PENTA.length - 1, nest.order.length - 1)], 110, { wave: 'triangle', gain: 0.14 });
      buzz(host, 8);
      fx.dust(board.x + (nest.pieces[i].at.x + sizeOf(c).w / 2) * U, board.y + (nest.pieces[i].at.y + sizeOf(c).h) * U - 2, 5, SKIN[nest.pieces[i].material][1]);
      refreshHud();
      if (isFull(nest)) cheer();
    }

    function hint() {
      if (s.destroyed || s.paused || s.phase !== 'play') return;
      if (held) dropBack();
      const before = nest.pieces.map((_, i) => restPlace(i));
      const res = helpNest(nest);
      if (!res) return;
      s.hints += 1;
      hud.say('');
      for (const i of res.removed) if (i !== res.i) slideFrom(i, before[i]);
      slideFrom(res.i, before[res.i]);
      audio.voice('chirp', f0);
      bird.play('happy');
      const { w, h } = sizeOf(cellsOf(nest.pieces[res.i]));
      fx.sparkles(board.x + (res.x + w / 2) * U, board.y + (res.y + h / 2) * U, 5, 16);
      settled(res.i);
      refreshPanel();
    }

    function flyTo(x, y, then) {
      flight = { x0: bird.x, y0: bird.y, x, y, t: 0, then };
      bird.flip = x < bird.x;
      bird.loop('fly');
      audio.sfx('whoosh');
    }

    function cheer() {
      s.phase = 'cheer';
      if (nest.hints === 0) s.clean += 1;
      s.round += 1;
      const last = s.round >= max;
      refreshPanel();
      hud.set({ right: '' });
      tl.after(260, () => flyTo(host.width / 2, board.y + board.h - 10, () => {
        bird.flip = false;
        bird.loop('happy');
        buzz(host, 16);
        audio.sfx(last ? 'levelUp' : 'bell');
        audio.voice('trill', f0);
        hud.say(last ? text('cozy.end') : text('cozy.nest', { variant: s.round - 1 }));
        fx.hearts(bird.x, bird.y - 34, 5);
        fx.sparkles(bird.x, board.y + board.h / 2, 9, 46);
        if (last) {
          s.phase = 'end';
          tl.after(700, () => fx.hearts(bird.x, bird.y - 34, 4));
          tl.after(END_DELAY_MS, () => finish({ completed: true, score: s.clean, rounds: s.round, found: 0, moves: s.hints }));
        } else {
          tl.after(CHEER_MS, () => {
            hud.say('');
            flyTo(HOME.x, HOME.y, () => {
              bird.flip = false;
              bird.loop('idle');
            });
            openNest();
          });
        }
      }));
    }

    function finish(result) {
      if (s.ended) return;
      s.ended = true;
      s.phase = 'done';
      s.result = result;
      host.end(result);
    }

    // -- finger -----------------------------------------------------------------

    function pick(i, x, y) {
      const from = restPlace(i);
      if (nest.pieces[i].at) liftPiece(nest, i);
      held = { i, x, y, target: null };
      slideFrom(i, from);
      audio.sfx('click');
      refreshHud();
      carry(x, y);
    }

    function carry(x, y) {
      held.x = x;
      held.y = y;
      const f = floatPlace(held.i, x, y);
      const old = held.target;
      held.target = snapPlace(nest, held.i, (f.x - board.x) / U, (f.y - board.y) / U, P.snapCells);
      if (held.target && (!old || old.x !== held.target.x || old.y !== held.target.y)) buzz(host, 4);
    }

    function dropBack() {
      slideFrom(held.i, floatPlace(held.i, held.x, held.y));
      held = null;
    }

    function release() {
      const { i, target } = held;
      const from = floatPlace(i, held.x, held.y);
      if (target && placePiece(nest, i, target.x, target.y)) {
        held = null;
        slideFrom(i, from);
        settled(i);
      } else {
        dropBack();
        audio.note(330, 80, { wave: 'sine', gain: 0.07 });
      }
    }

    function touch(i) {
      const p = nest.pieces[i];
      if (p.at) {
        const from = restPlace(i);
        liftPiece(nest, i);
        slideFrom(i, from);
        audio.sfx('pop');
        refreshHud();
      } else if (turnPiece(nest, i)) {
        view[i].pop = POP_MS;
        view[i].slide = null;
        audio.sfx('flip');
      }
    }

    function pointer(evt) {
      if (s.destroyed || s.paused || s.phase !== 'play') return;
      const { type, x, y } = evt;
      if (type === 'press') {
        pressed = pieceAt(x, y);
        if (pressed >= 0) hud.say('');
      } else if (type === 'dragstart') {
        if (pressed >= 0 && !held) pick(pressed, x, y);
      } else if (type === 'drag') {
        if (held) carry(x, y);
      } else if (type === 'dragend') {
        if (held) {
          if (evt.cancelled) dropBack();
          else {
            carry(x, y);
            release();
          }
        }
        pressed = -1;
      } else if (type === 'tap' || (type === 'release' && !evt.cancelled)) {
        // a slow touch counts as a touch (release without a slide): no need to be quick
        if (pressed >= 0 && !held) touch(pressed);
        pressed = -1;
      } else if (type === 'release') {
        pressed = -1;
      }
    }

    // -- frame ------------------------------------------------------------------

    function placeOf(i) {
      const v = view[i];
      const to = held && held.i === i ? floatPlace(i, held.x, held.y) : restPlace(i);
      if (!v.slide) return to;
      const k = 1 - (1 - clamp(v.slide.t / RETURN_MS, 0, 1)) ** 2;
      const mix = (a, b) => Math.round(a + (b - a) * k);
      return { x: mix(v.slide.x, to.x), y: mix(v.slide.y, to.y), u: mix(v.slide.u, to.u) };
    }

    function drawTray(ctx) {
      const { x, y, w, h } = TRAY;
      ctx.fillStyle = INK;
      ctx.fillRect(x + 1, y - 1, w - 2, h + 2);
      ctx.fillRect(x - 1, y + 1, w + 2, h - 2);
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 8; i++) {
        const sx = x + (i % TRAY.cols) * TRAY.slotW;
        const sy = y + Math.floor(i / TRAY.cols) * TRAY.slotH;
        ctx.fillStyle = '#a0663d';
        ctx.fillRect(sx + 2, sy + 2, TRAY.slotW - 4, TRAY.slotH - 4);
        ctx.fillStyle = pressed === i && !nest.pieces[i].at && !held ? '#fff1a8' : '#ecd29b';
        ctx.fillRect(sx + 2, sy + 3, TRAY.slotW - 4, TRAY.slotH - 5);
      }
    }

    function drawTarget(ctx) {
      const { i, target } = held;
      const cells = cellsOf(nest.pieces[i]);
      ctx.globalAlpha = 0.5;
      drawPiece(ctx, cells, nest.pieces[i].material, board.x + target.x * U, board.y + target.y * U, U, '#fff1a8');
      ctx.globalAlpha = 1;
    }

    tl.after(INTRO_MS, () => {
      audio.voice('piou', f0);
      openNest();
      hud.say(text('cozy.help'), HELP_MS);
    });

    return {
      update(dtMs) {
        if (s.destroyed || s.paused) return;
        const dt = clampDt(dtMs);
        if (!dt) return;
        s.time += dt;
        tl.update(dt);
        if (flight) {
          const f = flight;
          f.t = Math.min(FLY_MS, f.t + dt);
          const k = f.t / FLY_MS;
          bird.x = f.x0 + (f.x - f.x0) * k;
          bird.y = f.y0 + (f.y - f.y0) * k - Math.sin(k * Math.PI) * 22;
          if (k >= 1) {
            flight = null;
            f.then();
          }
        }
        for (const v of view) {
          if (v.pop > 0) v.pop = Math.max(0, v.pop - dt);
          if (v.slide) {
            v.slide.t += dt;
            if (v.slide.t >= RETURN_MS) v.slide = null;
          }
        }
        bird.update(dt);
        fx.update(dt);
        hud.update(dt);
      },
      render(ctx) {
        if (s.destroyed) return;
        host.drawBackground(ctx);
        if (nest) {
          ctx.fillStyle = 'rgba(29, 20, 24, 0.35)';
          ctx.fillRect(board.x - 4, board.y + board.h + 8, board.w + 8, 5);
          drawSprite(ctx, nestSprite, 0, board.x - 15, board.y - 15);
          drawTray(ctx);
          const order = nest.pieces.map((_, i) => i).filter((i) => !held || held.i !== i).sort((a, b) => (view[a].slide ? 1 : 0) - (view[b].slide ? 1 : 0));
          for (const i of order) {
            const at = placeOf(i);
            drawPiece(ctx, cellsOf(nest.pieces[i]), nest.pieces[i].material, at.x, at.y - (view[i].pop > POP_MS / 2 ? 2 : 0), at.u);
          }
        }
        bird.draw(ctx, { shadow: !flight });
        if (held) {
          if (held.target) drawTarget(ctx);
          const at = placeOf(held.i);
          const cells = cellsOf(nest.pieces[held.i]);
          ctx.fillStyle = 'rgba(29, 20, 24, 0.3)';
          for (const [cx, cy] of cells) ctx.fillRect(at.x + cx * at.u + 3, at.y + cy * at.u + 4, at.u, at.u);
          drawPiece(ctx, cells, nest.pieces[held.i].material, at.x, at.y, at.u);
        }
        fx.render(ctx);
      },
      pointer,
      pause() {
        if (held) dropBack();
        pressed = -1;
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
          mode: P.mode, phase: s.phase, time: s.time, round: s.round, hints: s.hints, clean: s.clean, placed: s.placed,
          left: nest ? cellsLeft(nest) : null, board, tray: TRAY, held: held ? { ...held } : null, nest, ended: s.ended, result: s.result,
        };
      },
    };
  },
};
