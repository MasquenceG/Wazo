/**
 * Mini-game test bench: index.html?debug=minigame&game=berries|echo|hide|pairs|quiz|cozy|voyage
 * [&mode=challenge] [&species=N|all] [&weekly=<theme id>] (src/main.js imports this
 * module and calls run({ canvas, ui })). Builds its own screen, assets, loop and
 * gestures, plus a fake host that follows Contract 3 (docs/ARCHITECTURE.md):
 * Verger darkened by 25 %, bird in the « Mésange » robe with accessories, small
 * HTML HUD, raw result + base seeds + Replay, host.mode, a fake collection (N
 * observed species, default 5, + 3 treasures + 4 foods), host.signature() from
 * src/data/visitors.js and host.weeklyEffect (effect of a src/data/weekly.js
 * theme, e.g. &weekly=berries ; none by default). v1.2: &season=01-15|winter|… (Verger,
 * pots and snowflake of that date; default: today).
 * Keyboard: P = pause / resume. Debug handle: window.wazo.minigame.
 */
import { createScreen, clear, drawSprite, drawAnchored, drawShadow } from '../core/renderer.js';
import { loadAssets, getSprite, getRecolored, getAnchor } from '../core/assets.js';
import { configureSeasonal, getSeasonalSprite, snowCapped } from '../core/seasonal.js';
import { SEASON_KEY_COLORS, SEASON_LAYERS, SEASON_LAYER_ORDER } from '../data/seasons.js';
import { seasonState, parseSeasonDate } from '../game/seasons.js';
import { snowCapLevel } from '../game/ambience.js';
import { createGestures } from '../core/input.js';
import { audio } from '../core/audio.js';
import { startLoop } from '../core/loop.js';
import { SPRITES } from '../data/sprites.js';
import { TUNING } from '../data/tuning.js';
import { COLORS, ROBES } from '../data/colors.js';
import { VISITORS } from '../data/visitors.js';
import { WEEKLY } from '../data/weekly.js';
import { hashString } from '../game/rng.js';
import { minigameBaseSeeds } from '../game/minigame-rules.js';
import { MINIGAMES } from '../minigames/index.js';
import { createMinigamePanel } from '../ui/minigame-panel.js';

const BIRD_NAME = 'Pépin';
const ROBE = 'tit'; // Mésange
const EQUIP = { head: 'acc.head.fluff', neck: 'acc.neck.scarf' };
const DECOR = 'bg.orchard';
/** Observed species of the fake collection, in observation order (robin first, as in a real game). */
const FIRST_SPECIES = ['visitor.robin', 'visitor.bluetit', 'visitor.blackbird', 'visitor.goldfinch', 'visitor.kingfisher', 'visitor.sparrow', 'visitor.jay', 'visitor.nuthatch', 'visitor.wagtail', 'visitor.owl'];
const SPECIES = [...FIRST_SPECIES, ...VISITORS.map((v) => v.id).filter((id) => !FIRST_SPECIES.includes(id))];
const TREASURES = ['treasure.pebble', 'treasure.marble', 'treasure.key'];
const FOODS = ['item.apple', 'item.raspberry', 'item.sunflower', 'item.cookie'];
const MODES = ['normal', 'challenge'];

/** Base seeds of a raw result as src/game/ computes them (before the daily reduction). */
function baseSeeds(gameId, mode, result) {
  try {
    return minigameBaseSeeds(gameId, result, mode);
  } catch (err) {
    return `? (${err && err.message})`;
  }
}

function robeRamps(robeId) {
  const robe = ROBES.find((r) => r.id === robeId);
  const out = {};
  if (!robe) return out;
  for (const [zone, swatch] of Object.entries(robe.palette)) {
    const c = COLORS.find((x) => x.id === swatch);
    if (c) out[zone] = c.ramp;
  }
  return out;
}

function el(tag, style = '', text = '') {
  const e = document.createElement(tag);
  if (style) e.style.cssText = style;
  if (text) e.textContent = text;
  return e;
}

const PX = (n) => `calc(var(--px) * ${n})`;
const INK = '#2e1d26';
const PAPER = '#fff6e6';

export default async function run({ canvas, ui }) {
  const params = new URLSearchParams(location.search);
  let gameId = MINIGAMES[params.get('game')] ? params.get('game') : 'berries';
  const mode = params.get('mode') === 'challenge' || params.get('mode') === 'hard' ? 'challenge' : 'normal';
  const speciesCount = params.get('species') === 'all' ? SPECIES.length : params.has('species') ? Math.max(0, Math.min(SPECIES.length, Number(params.get('species')) || 0)) : 5;
  const collection = { species: SPECIES.slice(0, speciesCount), treasures: TREASURES.slice(), foods: FOODS.slice() };
  const weekly = WEEKLY.find((w) => w.id === params.get('weekly')) || null;
  const weeklyEffect = weekly ? { ...weekly.effect } : {};
  const link = (id, m) => `?debug=minigame&game=${id}${m === 'challenge' ? '&mode=challenge' : ''}${params.has('species') ? `&species=${speciesCount}` : ''}${weekly ? `&weekly=${weekly.id}` : ''}`;

  const screen = createScreen(canvas, { ui });
  const { ctx } = screen;
  await loadAssets(SPRITES, { base: new URL('../../assets/', import.meta.url).href });

  // -- HTML layer ---------------------------------------------------------
  const root = el('div', 'position:absolute;inset:0;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:' + PAPER);
  const bar = el('div', `position:absolute;left:0;top:0;width:100%;height:${PX(18)};box-sizing:border-box;display:flex;align-items:center;gap:${PX(4)};padding:0 ${PX(4)};font-weight:700;font-size:${PX(9)};text-shadow:0 var(--px) 0 ${INK};background:linear-gradient(rgba(46,29,38,.6),rgba(46,29,38,0))`);
  const left = el('span', 'flex:1;white-space:nowrap');
  const right = el('span', 'white-space:nowrap');
  const pauseBtn = el('button', `pointer-events:auto;font:inherit;font-size:${PX(7)};line-height:1;padding:${PX(1)} ${PX(3)};color:${PAPER};background:rgba(46,29,38,.7);border:var(--px) solid #6b4344;border-radius:${PX(2)};cursor:pointer`, '❚❚');
  pauseBtn.title = 'Pause (P)';
  bar.append(left, right, pauseBtn);
  const message = el('div', `position:absolute;left:50%;top:${PX(21)};transform:translateX(-50%);max-width:${PX(166)};box-sizing:border-box;padding:${PX(2)} ${PX(5)};font-weight:600;font-size:${PX(8)};line-height:1.25;text-align:center;background:rgba(46,29,38,.82);border:var(--px) solid #6b4344;border-radius:${PX(3)};display:none`);
  const pausePanel = el('div', `position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(29,20,24,.45);font-weight:700;font-size:${PX(10)};text-shadow:0 var(--px) 0 ${INK}`, 'Pause · P pour reprendre');
  const resultPanel = el('div', `position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(29,20,24,.55);pointer-events:auto`);
  const panelLayer = el('div');
  panelLayer.className = 'mg-panel-layer';
  const panels = createMinigamePanel(panelLayer);
  root.append(panelLayer, bar, message, pausePanel, resultPanel);
  ui.append(root);

  function showResult(result, calls) {
    resultPanel.replaceChildren();
    const box = el('div', `width:${PX(150)};box-sizing:border-box;padding:${PX(6)};background:${PAPER};color:${INK};border:${PX(2)} solid ${INK};border-radius:${PX(4)};font-size:${PX(7)};display:flex;flex-direction:column;gap:${PX(4)}`);
    box.append(el('strong', `font-size:${PX(9)}`, `Résultat brut · ${gameId} · ${mode === 'challenge' ? 'Défi' : 'Normal'}${weekly ? ` · semaine ${weekly.id}` : ''}`));
    box.append(el('pre', `margin:0;padding:${PX(3)};background:#f3e7cf;border-radius:${PX(2)};font-size:${PX(7)};white-space:pre-wrap`, JSON.stringify(result, null, 1)));
    box.append(el('span', '', `Graines de base (minigame-rules) : ${baseSeeds(gameId, mode, result)}`));
    if (calls > 1) box.append(el('span', 'color:#a02a32;font-weight:700', `end() appelé ${calls} fois !`));
    const replay = el('button', `font:inherit;font-weight:700;font-size:${PX(8)};padding:${PX(2)};color:${PAPER};background:${INK};border:0;border-radius:${PX(3)};cursor:pointer`, 'Rejouer');
    replay.addEventListener('click', () => restart());
    const links = el('div', `display:flex;justify-content:space-around;font-size:${PX(7)}`);
    for (const id of Object.keys(MINIGAMES)) {
      const a = el('a', `color:${id === gameId ? INK : '#8a4424'};font-weight:${id === gameId ? 700 : 400}`, id);
      a.href = link(id, mode);
      links.append(a);
    }
    const modes = el('div', `display:flex;justify-content:space-around;font-size:${PX(7)}`);
    for (const m of MODES) {
      const a = el('a', `color:${m === mode ? INK : '#8a4424'};font-weight:${m === mode ? 700 : 400}`, m === 'challenge' ? 'Défi' : 'Normal');
      a.href = link(gameId, m);
      modes.append(a);
    }
    box.append(replay, links, modes);
    resultPanel.append(box);
    resultPanel.style.display = 'flex';
  }

  // -- fake host (Contract 3) --------------------------------------------
  // v1.2: Verger of the day (or of `&season=…`), snowy pots, winter snowflake
  configureSeasonal({ keyColors: SEASON_KEY_COLORS, layers: SEASON_LAYERS, layerOrder: SEASON_LAYER_ORDER, regions: {} });
  const forcedSeason = params.get('season');
  const season = seasonState(Date.now(), { date: forcedSeason && parseSeasonDate(forcedSeason) ? forcedSeason : null });
  const bg = getSeasonalSprite(DECOR, season);
  const birdSprite = getRecolored('bird', robeRamps(ROBE));
  const feet = TUNING.bird.feet;
  const state = { game: null, paused: false, endCalls: 0, results: [] };

  const host = {
    width: screen.width,
    height: screen.height,
    decor: DECOR,
    season,
    snowCap: snowCapLevel(season.p.snow),
    drawBackground(c) {
      clear(c, '#000');
      drawSprite(c, bg, 0, 0, 0);
      c.fillStyle = `rgba(0, 0, 0, ${TUNING.minigame.backgroundDarken})`;
      c.fillRect(0, 0, screen.width, screen.height);
    },
    bird: {
      sprite: birdSprite,
      equip: { ...EQUIP },
      voiceF0: TUNING.audio.voiceBaseHz + (hashString(BIRD_NAME) % TUNING.audio.voiceRangeHz),
      name: BIRD_NAME,
      pronoun: 'il',
    },
    drawBird(c, footX, footY, frame, { flip = false, shadow = true } = {}) {
      const x = Math.round(footX) - feet.x;
      const y = Math.round(footY) - feet.y;
      if (shadow) drawShadow(c, Math.round(footX), Math.round(footY), 18);
      drawSprite(c, birdSprite, frame, x, y, { flip });
      for (const slot of ['neck', 'head']) {
        const id = host.bird.equip[slot];
        if (id) drawAnchored(c, getSprite(id), getAnchor(birdSprite, frame, slot), x, y, flip, { birdW: birdSprite.frameW });
      }
    },
    sprites: { getSprite, getRecolored, snowCapped },
    audio,
    tuning: TUNING,
    rand: Math.random,
    mode,
    collection,
    weeklyEffect,
    signature(speciesId) {
      const v = VISITORS.find((x) => x.id === speciesId);
      return v ? v.signature : null;
    },
    setHud({ left: l, right: r, message: m } = {}) {
      if (l !== undefined) left.textContent = l;
      if (r !== undefined) right.textContent = r;
      if (m !== undefined) {
        message.textContent = m || '';
        message.style.display = m ? 'block' : 'none';
      }
    },
    setPanel(spec) {
      panels.set(spec);
    },
    vibrate(ms) {
      audio.vibrate(ms);
    },
    end(result) {
      state.endCalls += 1;
      state.results.push(result);
      console.info(`[minigame] ${gameId} end`, result);
      if (state.endCalls > 1) console.error(`[minigame] end() appelé ${state.endCalls} fois`);
      showResult(result, state.endCalls);
    },
  };

  function setPaused(p) {
    if (!state.game || p === state.paused) return;
    state.paused = p;
    if (p) state.game.pause();
    else state.game.resume();
    pausePanel.style.display = p ? 'flex' : 'none';
  }

  function start(id = gameId) {
    if (state.game) state.game.destroy();
    gameId = id;
    state.paused = false;
    state.endCalls = 0;
    pausePanel.style.display = 'none';
    resultPanel.style.display = 'none';
    host.setHud({ left: '', right: '', message: '' });
    panels.set(null);
    state.game = MINIGAMES[gameId].create(host);
  }
  const restart = () => start(gameId);

  // -- loop, gestures, keyboard -------------------------------------------
  audio.autoUnlock(window);
  audio.ambience('orchard');
  const gestures = createGestures(canvas, screen, TUNING.input);
  gestures.on((e) => {
    if (e.type === 'press') audio.unlock();
    if (state.game && !state.paused) state.game.pointer(e);
  });
  const onKey = (e) => {
    if (e.key === 'p' || e.key === 'P') setPaused(!state.paused);
  };
  window.addEventListener('keydown', onKey);
  pauseBtn.addEventListener('click', () => setPaused(!state.paused));

  start(gameId);
  const loop = startLoop({
    update(dt) {
      if (state.game && !state.paused) state.game.update(dt);
    },
    render() {
      if (state.game) screen.drawFrame((c) => state.game.render(c));
    },
    onPause() {
      if (state.game && !state.paused) state.game.pause();
    },
    onResume() {
      if (state.game && !state.paused) state.game.resume();
    },
  });

  const handle = {
    get id() {
      return gameId;
    },
    get game() {
      return state.game;
    },
    get paused() {
      return state.paused;
    },
    get endCalls() {
      return state.endCalls;
    },
    host,
    screen,
    mode,
    collection,
    weeklyEffect,
    results: state.results,
    start,
    restart,
    setPaused,
    destroy() {
      loop.stop();
      gestures.destroy();
      window.removeEventListener('keydown', onKey);
      if (state.game) state.game.destroy();
      state.game = null;
      audio.ambience(null);
      root.remove();
      screen.destroy();
    },
  };
  window.wazo = { ...(window.wazo || {}), minigame: handle };
  return handle;
}
