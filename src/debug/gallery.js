/**
 * Sprite gallery (index.html?debug=sprites): every sprite of the registry
 * (real or placeholder), every tag animated, robe / per-zone tint selection to
 * test recolouring, anchors and accessories on the bird, zoom x1/x2/x4.
 */
import { SPRITES, SPRITE_GROUPS } from '../data/sprites.js';
import { loadAssets, getSprite, getRecolored, getSpriteInfo, getAnchor } from '../core/assets.js';
import { Animator } from '../core/animator.js';
import { drawSprite, drawAnchored } from '../core/renderer.js';
import { TINTS, ROBES, robeRamps } from './palettes.js';

const GROUP_NAMES = {
  bird: 'Oiseau', egg: 'Œuf', visitors: 'Visiteurs', decors: 'Décors', perches: 'Perchoirs', props: 'Objets de scène',
  items: 'Aliments', accessories: 'Accessoires', treasures: 'Trésors', minigames: 'Mini-jeux', fx: 'Particules', ui: 'Interface',
};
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

  const state = {
    zoom: 2,
    bg: 'light',
    zones: { ...ROBES.tit },
    anchors: true,
    flip: false,
    paused: false,
    head: 'acc.head.straw',
    neck: 'acc.neck.scarf',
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

  const real = summary.real.length;
  const total = Object.keys(SPRITES).length;
  const bar = h('header', { class: 'gallery-bar' },
    h('strong', {}, 'Wazo · galerie des sprites'),
    h('span', { class: 'muted' }, `${total} sprites · ${real} réel(s) · ${total - real} placeholder(s)${summary.failed.length ? ` · échecs : ${summary.failed.join(', ')}` : ''}`),
    h('div', { class: 'row' }, h('span', {}, 'Zoom'), ...zoomBtns, h('span', {}, 'Fond'), bgSelect, check('Ancres', 'anchors'), check('Miroir', 'flip'), check('Pause', 'paused')),
    h('div', { class: 'row' }, h('span', {}, 'Robe'), robeSelect, ...ZONES.map((z) => h('label', {}, ZONE_NAMES[z], zoneSelects[z]))),
    h('div', { class: 'row' }, h('span', {}, 'Accessoires'), h('label', {}, 'tête', accSelect('head')), h('label', {}, 'cou', accSelect('neck')), h('a', { href: './' }, '← démo')),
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
    return cell.recolor ? getRecolored(cell.id, ramps()) : getSprite(cell.id);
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
          h('span', { class: `badge ${info.source}` }, info.source === 'real' ? 'réel' : 'placeholder'),
          h('span', { class: 'muted' }, `${sprite.frameW}×${sprite.frameH} · ${sprite.frames.length} fr. · ${def.prio}${def.recolor ? ' · recolorable' : ''}`)),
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
  window.wazo = { ...(window.wazo || {}), gallery: { state, cells, getSprite, getRecolored } };
}
