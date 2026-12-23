import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SPRITES } from '../src/data/sprites.js';
import { MINIGAMES } from '../src/minigames/index.js';
import { MINIGAMES as GAMES } from '../src/data/quests.js';
import { createTimeline, createHud, makeText, clampDt, tagFrame } from '../src/minigames/common.js';
import { fakeHost, runUntil, stubCtx } from './minigames-helpers.js';

const METHODS = ['update', 'render', 'pointer', 'pause', 'resume', 'destroy'];
const snapshot = (game) => JSON.stringify(game.debug());

const HAS_HARD = new Set(['berries', 'echo', 'hide', 'pairs']); // v1.3 games: Normal only
const INTRO = { pairs: 'deal', quiz: 'intro', cozy: 'intro' }; // the others: 3-2-1 countdown

test('registry: MINIGAMES = the 4 games of v1.1 + quiz, cozy, voyage, each with its id and create(host)', () => {
  assert.deepEqual(Object.keys(MINIGAMES), ['berries', 'echo', 'hide', 'pairs', 'quiz', 'cozy', 'voyage']);
  assert.deepEqual(GAMES.map((g) => g.id), Object.keys(MINIGAMES));
  assert.deepEqual(GAMES.filter((g) => g.hard).map((g) => g.id), [...HAS_HARD]);
  for (const [id, mg] of Object.entries(MINIGAMES)) {
    assert.equal(mg.id, id);
    assert.equal(typeof mg.create, 'function');
    for (const mode of ['normal', 'challenge']) {
      const { host } = fakeHost({ mode });
      const game = mg.create(host);
      for (const m of METHODS) assert.equal(typeof game[m], 'function', `${id}.${m}`);
      assert.equal(game.debug().mode, mode === 'challenge' && HAS_HARD.has(id) ? 'hard' : 'normal');
      game.destroy();
    }
  }
});

test('host.mode: "challenge" and its synonym "hard" → Défi (debug mode "hard", as minigame-rules) ; missing or unknown → normal', () => {
  for (const [id, mg] of Object.entries(MINIGAMES)) {
    for (const [mode, want] of [[undefined, 'normal'], ['weird', 'normal'], ['challenge', 'hard'], ['hard', 'hard']]) {
      const { host } = fakeHost();
      host.mode = mode;
      const game = mg.create(host);
      assert.equal(game.debug().mode, HAS_HARD.has(id) ? want : 'normal', `${id} ${mode}`);
      game.destroy();
    }
  }
});

for (const [id, mg] of Object.entries(MINIGAMES)) for (const mode of ['normal', 'challenge']) {
  test(`${id} (${mode}): dt is clamped (a 10 s frame does not skip the intro), bad dt is ignored`, () => {
    const { host } = fakeHost({ mode });
    const game = mg.create(host);
    const intro = game.debug().phase;
    assert.equal(intro, INTRO[id] || 'countdown');
    game.update(10000);
    game.update(NaN);
    game.update(-50);
    game.update(undefined);
    assert.equal(game.debug().phase, intro);
    runUntil(game, () => game.debug().phase !== intro, { dt: 100, maxMs: 4000 });
    assert.notEqual(game.debug().phase, intro);
  });

  test(`${id} (${mode}): pause freezes everything, resume goes on`, () => {
    const { host, log } = fakeHost({ seed: 12, mode });
    const game = mg.create(host);
    runUntil(game, () => false, { maxMs: 3500 }); // berries: playing, echo: listening, hide: jumping, pairs: waiting for a tap
    game.pause();
    const snap = snapshot(game);
    const calls = log.audio.length + log.hud.length;
    for (let i = 0; i < 600; i++) game.update(100);
    game.pointer({ type: 'press', x: 50, y: 190 });
    game.pointer({ type: 'tap', x: 90, y: 220 });
    assert.equal(snapshot(game), snap);
    assert.equal(log.audio.length + log.hud.length, calls);
    game.resume();
    runUntil(game, () => snapshot(game) !== snap, { maxMs: 2000 });
    assert.notEqual(snapshot(game), snap);
  });

  test(`${id} (${mode}): destroy stops everything and never calls end()`, () => {
    const { host, log } = fakeHost({ mode });
    const game = mg.create(host);
    runUntil(game, () => false, { maxMs: 3000 });
    game.destroy();
    const bg = log.bg;
    for (let i = 0; i < 2000; i++) game.update(100);
    game.render(stubCtx());
    game.pointer({ type: 'press', x: 90, y: 200 });
    assert.equal(log.ends.length, 0);
    assert.equal(log.bg, bg);
    game.destroy(); // idempotent
  });

  test(`${id} (${mode}): renders through the host (background, bird) with registry sprites only, no text in the canvas`, () => {
    const { host, log } = fakeHost({ mode });
    const game = mg.create(host);
    const used = new Set();
    const ctx = new Proxy({ canvas: { width: 180, height: 320 }, globalAlpha: 1 }, {
      get(t, k) {
        if (k in t) return t[k];
        used.add(k);
        return () => {};
      },
      set(t, k, v) {
        t[k] = v;
        return true;
      },
    });
    runUntil(game, () => false, { maxMs: 8000, each: (t) => { if (t % 160 === 0) game.render(ctx); } });
    if (id !== 'voyage') assert.ok(log.bg > 0); // Le Grand Voyage draws its own landscapes
    assert.ok(log.birdDraws > 0);
    assert.ok(!used.has('fillText') && !used.has('strokeText'), 'no text drawn in the canvas');
    for (const s of log.sprites) assert.ok(SPRITES[s], `sprite ${s} is in the registry`);
  });
}

test('mini-games never use timers or the DOM (dt-driven: pause = no update)', () => {
  const dir = new URL('../src/minigames/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    assert.ok(!/\bset(Timeout|Interval)\s*\(|requestAnimationFrame|Date\.now|Math\.random/.test(src), f);
    assert.ok(!/\b(window|localStorage)\b/.test(src), f);
  }
});

test('common: timeline runs callbacks in time order, also those added while running', () => {
  const tl = createTimeline();
  const out = [];
  tl.after(100, () => out.push('b'));
  tl.after(50, () => {
    out.push('a');
    tl.after(0, () => out.push('a2'));
  });
  tl.after(100, () => out.push('c'));
  tl.update(40);
  assert.deepEqual(out, []);
  tl.update(70); // now = 110: a (50), b and c (100, insertion order), then a2 (added at 110)
  assert.deepEqual(out, ['a', 'b', 'c', 'a2']);
  const id = tl.after(10, () => out.push('x'));
  tl.cancel(id);
  tl.update(20);
  assert.equal(out.length, 4);
  tl.after(5, () => out.push('y'));
  tl.clear();
  tl.update(10);
  assert.equal(tl.pending, 0);
});

test('common: HUD only pushes changes; timed messages clear themselves', () => {
  const calls = [];
  const hud = createHud({ setHud: (h) => calls.push(h) });
  hud.set({ left: '3', right: '60 s' });
  hud.set({ left: '3' });
  assert.equal(calls.length, 1);
  hud.say('Oups !', 500);
  assert.deepEqual(calls[1], { left: '3', right: '60 s', message: 'Oups !' });
  hud.update(499);
  assert.equal(calls.length, 2);
  hud.update(2);
  assert.equal(calls[2].message, '');
  hud.say('Reste', 0);
  hud.update(100000);
  assert.equal(hud.current.message, 'Reste');
});

test('common: texts from src/data/texts.js first, local fallbacks otherwise, bird name from the host', () => {
  const txt = makeText({ bird: { name: 'Plume' } });
  assert.equal(txt('echo.joker'), 'Oups ! On la refait ensemble ?');
  assert.equal(txt('hide.bad', { variant: 0 }), 'Un escargot ! Plume sort en riant du bon pot.');
  assert.equal(txt('hide.choose'), 'Où est Plume ?');
  assert.equal(txt('count', { n: 2 }), '2…');
  assert.equal(txt('berries.hudRight', { sec: 42 }), '42 s');
  assert.equal(txt('nope.nope'), '');
  assert.equal(makeText({ bird: {} })('hide.choose'), 'Où est Wazo ?');
});

test('registry has the v1.1 minigame sprites: mg.card (back / flip / front) and mg.cherry', () => {
  const card = SPRITES['mg.card'];
  assert.ok(card, 'mg.card registered');
  for (const tag of ['back', 'flip', 'front']) assert.ok(hasTagName(card, tag), `mg.card has tag ${tag}`);
  assert.ok(SPRITES['mg.cherry'], 'mg.cherry registered');
});

function hasTagName(sp, name) {
  const tags = sp.tags;
  return Array.isArray(tags) ? tags.some((t) => t.name === name) : Boolean(tags && tags[name]);
}

test('common: dt clamp and tag frames', () => {
  assert.equal(clampDt(16), 16);
  assert.equal(clampDt(5000), 100);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(NaN), 0);
  const pot = SPRITES['mg.pot'];
  assert.equal(tagFrame(pot, 'closed'), pot.tags.closed.from);
  assert.equal(tagFrame(pot, 'lifted'), pot.tags.lifted.from);
  assert.equal(tagFrame(SPRITES['mg.flower'], 'on'), SPRITES['mg.flower'].tags.on.from);
  assert.equal(tagFrame(pot, 'missing'), 0);
});
