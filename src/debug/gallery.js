/**
 * Sprite gallery (index.html?debug=sprites): every sprite of the registry
 * (real or placeholder), every tag animated, robe / per-zone tint selection to
 * test recolouring (42 tints), anchors and accessories on the bird, zoom x1/x2/x4.
 * "Scène" composes each decor with its props, perch, bird, visitors and
 * foreground at the points of src/data/decors.js, and marks those points.
 */
import { SPRITES, SPRITE_GROUPS } from '../data/sprites.js';
import { DECORS } from '../data/decors.js';
import { SEASON_KEY_COLORS, SEASON_LAYERS, SEASON_LAYER_ORDER } from '../data/seasons.js';
import { loadAssets, getSprite, getRecolored, getSpriteInfo, getAnchor } from '../core/assets.js';
import { configureSeasonal, getSeasonalSprite, snowCapped, seasonRegions } from '../core/seasonal.js';
import { seasonState, seasonLabel, doyToMmdd, parseSeasonDate } from '../game/seasons.js';
import { snowCapLevel } from '../game/ambience.js';
import { localSnow } from '../game/climate.js';
import { Animator } from '../core/animator.js';
import { drawSprite, drawAnchored } from '../core/renderer.js';
import { TINTS, ROBES, robeRamps } from './palettes.js';

/** Scene props drawn by the "Scène" overlay: point key → [sprite id, tag]. */
const SCENE_PROPS = [['nest', 'prop.nest', 'full'], ['bath', 'prop.bath', 'idle'], ['feeder', 'prop.feeder', 'full'], ['planter', 'prop.planter', 'sunflower'], ['birdhouse', 'prop.birdhouse', 'done']];

/** Draws `sprite` with its origin (feet / base) on (x, y), like scenes/world.js. */
function drawAtOrigin(ctx, sprite, frame, x, y, opts) {
  const o = sprite.origin || { x: Math.floor(sprite.frameW / 2), y: sprite.frameH - 1 };
  drawSprite(ctx, sprite, frame, Math.round(x) - o.x, Math.round(y) - o.y, opts);
}

function tagFrame(sprite, tag) {
  return sprite.tags[tag] ? sprite.tags[tag].from : 0;
}

const GROUP_NAMES = {
  bird: 'Oiseau', egg: 'Œuf', visitors: 'Visiteurs', decors: 'Décors', perches: 'Perchoirs', props: 'Objets de scène',
  items: 'Aliments', accessories: 'Accessoires', treasures: 'Trésors', minigames: 'Mini-jeux', fx: 'Particules', ui: 'Interface',
  seasons: 'Calques de saison (vrai pixel art)',
};
const SEASON_NAMES = { winter: 'hiver', spring: 'printemps', summer: 'été', autumn: 'automne' };
const BIRD_PAD = 12; // room above the bird for hats
const ZONES = ['body', 'wing', 'belly', 'accent'];
const ZONE_NAMES = { body: 'Plumage', wing: 'Ailes', belly: 'Ventre', accent: 'Crête/joues' };
const ECHO_ACCENTS = ['coquelicot', 'boutondor', 'myosotis', 'prune'];

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

export async function startGallery(root = document.body) {
  document.documentElement.classList.add('debug');
  document.body.classList.add('debug');
  const summary = await loadAssets(SPRITES, { base: './assets/' });
  configureSeasonal({ keyColors: SEASON_KEY_COLORS, layers: SEASON_LAYERS, layerOrder: SEASON_LAYER_ORDER, regions: seasonRegions(DECORS) });
  // v1.2: day of the year of the seasonal sprites (slider; `&season=…`; default: today)
  const forced = new URLSearchParams(location.search).get('season');
  let nature = seasonState(Date.now(), { date: forced && parseSeasonDate(forced) ? forced : null });

  const state = {
    zoom: 2,
    bg: 'light',
    zones: { ...ROBES.tit },
    anchors: true,
    flip: false,
    paused: false,
    head: 'acc.head.straw',
    neck: 'acc.neck.scarf',
    scene: false,
    perch: 'perch.branch',
    version: 1,
  };
  delete state.zones.name;
  const ramps = () => robeRamps(state.zones);
  const cells = [];
  const bump = () => { state.version++; };

  // -- controls -----------------------------------------------------------
  const zoneSelects = {};
  const tintOptions = () => [h('option', { value: '' }, '— couleur clé —'), ...Object.entries(TINTS).map(([id, t]) => h('option', { value: id }, t.name))];
  const robeSelect = h('select', {
    onchange: (e) => {
      const v = e.target.value;
      if (v === 'keys') ZONES.forEach((z) => { state.zones[z] = ''; });
      else if (ROBES[v]) ZONES.forEach((z) => { state.zones[z] = ROBES[v][z]; });
      ZONES.forEach((z) => { zoneSelects[z].value = state.zones[z] || ''; });
      bump();
    },
  }, h('option', { value: 'keys' }, 'Couleurs clés'), ...Object.entries(ROBES).map(([id, r]) => h('option', { value: id, selected: id === 'tit' }, r.name)), h('option', { value: 'custom' }, 'Personnalisée'));
  for (const z of ZONES) {
    zoneSelects[z] = h('select', {
      onchange: (e) => { state.zones[z] = e.target.value; robeSelect.value = 'custom'; bump(); },
    }, ...tintOptions());
    zoneSelects[z].value = state.zones[z] || '';
  }
  const accSelect = (slot) => h('select', { onchange: (e) => { state[slot] = e.target.value; bump(); } },
    h('option', { value: '' }, 'aucun'),
    ...Object.keys(SPRITES).filter((id) => id.startsWith(`acc.${slot}.`)).map((id) => h('option', { value: id, selected: id === state[slot] }, id.split('.')[2])));
  const perchSelect = h('select', { onchange: (e) => { state.perch = e.target.value; bump(); } },
    ...Object.keys(SPRITES).filter((id) => id.startsWith('perch.')).map((id) => h('option', { value: id, selected: id === state.perch }, id.split('.')[1])));
  const zoomBtns = [1, 2, 4].map((z) => h('button', { class: z === state.zoom ? 'on' : '', onclick: () => setZoom(z) }, `×${z}`));
  function setZoom(z) {
    state.zoom = z;
    zoomBtns.forEach((b, i) => b.classList.toggle('on', [1, 2, 4][i] === z));
    for (const c of cells) {
      const zz = c.maxZoom ? Math.min(z, c.maxZoom) : z;
      c.canvas.style.width = `${c.canvas.width * zz}px`;
      c.canvas.style.height = `${c.canvas.height * zz}px`;
    }
  }
  const check = (label, key) => h('label', {}, h('input', { type: 'checkbox', checked: state[key], onchange: (e) => { state[key] = e.target.checked; bump(); } }), label);
  const bgSelect = h('select', { onchange: (e) => { root.dataset.bg = e.target.value; } },
    h('option', { value: 'light' }, 'clair'), h('option', { value: 'dark' }, 'sombre'), h('option', { value: 'checker' }, 'damier'), h('option', { value: 'sky' }, 'ciel'));
  root.dataset.bg = 'light';

  const dayLabel = h('span', { class: 'muted' });
  const showDay = () => { dayLabel.textContent = `${seasonLabel(nature)} · ${SEASON_NAMES[nature.season]}${nature.forced ? '' : ' (aujourd’hui)'}`; };
  const daySlider = h('input', {
    type: 'range', min: 0, max: 364, step: 1, value: Math.floor(nature.doy),
    oninput: (e) => { nature = seasonState(Date.now(), { date: doyToMmdd(Number(e.target.value)) }); showDay(); },
    onchange: () => bump(), // repaint on release (a decor costs ~50-100 ms)
  });
  showDay();
  const real = summary.real.length;
  const total = Object.keys(SPRITES).length;
  const bar = h('header', { class: 'gallery-bar' },
    h('strong', {}, 'Wazo · galerie des sprites'),
    h('span', { class: 'muted' }, `${total} sprites · ${real} réel(s) · ${total - real} placeholder(s)${summary.failed.length ? ` · échecs : ${summary.failed.join(', ')}` : ''}`),
    h('div', { class: 'row' }, h('span', {}, 'Zoom'), ...zoomBtns, h('span', {}, 'Fond'), bgSelect, check('Ancres', 'anchors'), check('Miroir', 'flip'), check('Pause', 'paused')),
    h('div', { class: 'row' }, h('span', {}, 'Robe'), robeSelect, ...ZONES.map((z) => h('label', {}, ZONE_NAMES[z], zoneSelects[z]))),
    h('div', { class: 'row' }, h('span', {}, 'Accessoires'), h('label', {}, 'tête', accSelect('head')), h('label', {}, 'cou', accSelect('neck')),
      h('span', {}, 'Décors'), check('Scène', 'scene'), h('label', {}, 'perchoir', perchSelect), h('a', { href: './' }, '← démo')),
    h('div', { class: 'row' }, h('span', {}, 'Jour de l’année'), daySlider, dayLabel),
  );
  root.append(bar);

  // -- cells --------------------------------------------------------------
  function makeCell(card, id, { tag = null, frame = 0, label, accent = null }) {
    const sprite = getSprite(id);
    const bird = id === 'bird';
    const canvas = h('canvas', { class: 'px' });
    canvas.width = sprite.frameW;
    canvas.height = sprite.frameH + (bird ? BIRD_PAD : 0);
    const cell = {
      id, tag, frame, canvas, ctx: canvas.getContext('2d'), bird, accent,
      recolor: !!(SPRITES[id] && SPRITES[id].recolor) && !accent,
      animator: tag && sprite.tags[tag] && sprite.tags[tag].to > sprite.tags[tag].from ? new Animator(sprite).play(tag) : null,
      maxZoom: sprite.frameW > 64 ? 2 : 0,
      lastFrame: -1,
      version: 0,
    };
    if (tag && !cell.animator) cell.frame = sprite.tags[tag] ? sprite.tags[tag].from : 0;
    cell.ctx.imageSmoothingEnabled = false;
    cells.push(cell);
    card.append(h('figure', {}, canvas, h('figcaption', {}, label)));
  }

  function spriteFor(cell) {
    if (cell.accent) return getRecolored(cell.id, { accent: TINTS[cell.accent].ramp });
    if (SPRITES[cell.id] && SPRITES[cell.id].seasonal) return getSeasonalSprite(cell.id, nature);
    return cell.recolor ? getRecolored(cell.id, ramps()) : getSprite(cell.id);
  }

  /** "Scène" overlay on a decor cell: props (snow caps of the day), perch + bird, visitors, foreground, then the points. */
  function drawScene(ctx, decor) {
    const P = decor.points;
    const cap = snowCapLevel(localSnow(nature.p, decor.climate));
    const capOf = (id) => (decor.indoor && id !== 'prop.feeder' ? 0 : cap);
    const at = (id, tag, p, opts) => {
      if (!SPRITES[id] || !p) return;
      const lvl = id.startsWith('prop.') || id.startsWith('perch.') ? capOf(id) : 0;
      const s = lvl ? snowCapped(id, lvl) : getSprite(id);
      drawAtOrigin(ctx, s, tagFrame(s, tag), p.x, p.y, opts);
    };
    for (const [key, id, tag] of SCENE_PROPS) at(id, tag, P[key]);
    at(state.perch, null, P.perch);
    const bird = getRecolored('bird', ramps());
    drawAtOrigin(ctx, bird, tagFrame(bird, 'idle'), P.perch.x, P.perch.y);
    drawAtOrigin(ctx, bird, tagFrame(bird, 'happy'), (P.ground.xMin + P.ground.xMax) / 2, P.ground.y, { flip: true });
    const cast = ['robin', 'greattit', 'bullfinch', 'wren'];
    (P.visitors || []).forEach((p, i) => at(`visitor.${cast[i % cast.length]}`, 'idle', p, { flip: p.x > 90 }));
    if (decor.fg && SPRITES[decor.fg]) {
      const fg = getSeasonalSprite(decor.fg, nature);
      drawSprite(ctx, fg, 0, 0, 320 - fg.frameH);
    }
    // points: 3x3 crosses (magenta = props, cyan = visitors), ground line, particles limit
    const cross = (p, c) => { ctx.fillStyle = c; ctx.fillRect(p.x - 1, p.y, 3, 1); ctx.fillRect(p.x, p.y - 1, 1, 3); };
    for (const key of ['perch', 'nest', 'bath', 'feeder', 'planter', 'birdhouse', 'pumpkin']) if (P[key]) cross(P[key], '#ff00c8');
    for (const p of P.visitors || []) cross(p, '#00e0ff');
    ctx.fillStyle = '#ff00c8';
    for (let x = P.ground.xMin; x <= P.ground.xMax; x += 2) ctx.fillRect(x, P.ground.y + 1, 1, 1);
    if (decor.particlesMaxY) { ctx.fillStyle = '#00e0ff'; for (let x = 0; x < 180; x += 4) ctx.fillRect(x, decor.particlesMaxY, 2, 1); }
    if (decor.thumb) { ctx.strokeStyle = '#ffd84f'; ctx.strokeRect(decor.thumb.x + 0.5, decor.thumb.y + 0.5, 59, 59); }
  }

  function draw(cell) {
    const sprite = spriteFor(cell);
    if (cell.animator && cell.animator.sprite !== sprite) cell.animator.setSprite(sprite);
    const frame = cell.animator ? cell.animator.frame : cell.frame;
    const { ctx, canvas } = cell;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const oy = cell.bird ? BIRD_PAD : 0;
    const flip = cell.bird && state.flip;
    drawSprite(ctx, sprite, frame, 0, oy, { flip });
    const decor = state.scene && cell.id.startsWith('bg.') && DECORS.find((d) => d.id === cell.id);
    if (decor) drawScene(ctx, decor);
    if (cell.bird) {
      for (const slot of ['neck', 'head']) {
        if (!state[slot]) continue;
        drawAnchored(ctx, getSprite(state[slot]), getAnchor(sprite, frame, slot), 0, oy, flip, { birdW: sprite.frameW });
      }
      if (state.anchors) {
        for (const [slot, color] of [['head', '#00c800'], ['neck', '#00b4c8']]) {
          const a = getAnchor(sprite, frame, slot);
          if (!a) continue;
          const x = flip ? sprite.frameW - 1 - a.x : a.x;
          ctx.fillStyle = color;
          ctx.fillRect(x - 2, a.y + oy, 1, 1);
          ctx.fillRect(x + 2, a.y + oy, 1, 1);
          ctx.fillRect(x, a.y + oy - 2, 1, 1);
          ctx.fillRect(x, a.y + oy + 2, 1, 1);
        }
      }
    }
    cell.lastFrame = frame;
    cell.version = state.version;
  }

  const main = h('main', { class: 'gallery' });
  root.append(main);
  const byGroup = {};
  for (const id of Object.keys(SPRITES)) (byGroup[SPRITES[id].group] ||= []).push(id);
  for (const group of SPRITE_GROUPS) {
    const ids = byGroup[group] || [];
    if (!ids.length) continue;
    const section = h('section', {}, h('h2', {}, `${GROUP_NAMES[group] || group} (${ids.length})`));
    main.append(section);
    for (const id of ids) {
      const sprite = getSprite(id);
      const info = getSpriteInfo(id);
      const def = SPRITES[id];
      const card = h('div', { class: `card${id === 'bird' ? ' wide' : ''}` },
        h('div', { class: 'card-title' },
          h('code', {}, id),
          h('span', { class: `badge ${info.source}` }, info.source === 'real' ? (def.layerOf ? 'présent' : 'réel') : info.source === 'absent' ? 'absent (repli)' : 'placeholder'),
          h('span', { class: 'muted' }, `${sprite.frameW}×${sprite.frameH} · ${sprite.frames.length} fr. · ${def.prio}${def.recolor ? ' · recolorable' : ''}${def.seasonal ? ' · saisonnier' : ''}${def.layerOf ? ` · calque de ${def.layerOf}` : ''}`)),
        info.warnings.length ? h('div', { class: 'warn' }, info.warnings.join(' ; ')) : null);
      section.append(card);
      const tags = Object.keys(sprite.tags);
      const variants = id === 'mg.flower' ? ECHO_ACCENTS : [null];
      for (const accent of variants) {
        if (tags.length) {
          for (const tag of tags) {
            const t = sprite.tags[tag];
            const n = t.to - t.from + 1;
            const ms = sprite.frames[t.from].ms;
            const label = n > 1 ? `${tag} · ${n}×${ms} ms${t.dir !== 'forward' ? ` · ${t.dir}` : ''}` : tag;
            makeCell(card, id, { tag, label: accent ? `${label} · ${TINTS[accent].name}` : label, accent });
          }
        } else {
          for (let f = 0; f < sprite.frames.length; f++) makeCell(card, id, { frame: f, label: sprite.frames.length > 1 ? `frame ${f}` : '' });
        }
      }
    }
  }
  setZoom(state.zoom);

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(100, now - last);
    last = now;
    for (const c of cells) {
      if (c.animator && !state.paused) c.animator.update(dt);
      const frame = c.animator ? c.animator.frame : c.frame;
      if (frame !== c.lastFrame || c.version !== state.version) draw(c);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  /** Debug: shows the seasonal sprites on a date ('MM-DD', 'YYYY-MM-DD', season name; null = today). */
  const setDay = (date = null) => {
    nature = seasonState(Date.now(), { date });
    daySlider.value = String(Math.floor(nature.doy));
    showDay();
    bump();
    return seasonLabel(nature);
  };
  window.wazo = { ...(window.wazo || {}), gallery: { state, cells, getSprite, getRecolored, setDay, nature: () => nature } };
}
