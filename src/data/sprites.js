/**
 * Registry of every sprite of docs/GDD.md §6, with its placeholder painter.
 *
 * Entry: { frameW, frameH, frames:[{ms}], tags:{name:{from,to,dir}}, group, prio,
 *          recolor?, anchors?, origin?, paint(r, { frame, tag, i, n }) }
 *   - `paint` draws ONE frame into `r` (a Raster view of frameW x frameH, see
 *     src/core/raster.js); used only when no real PNG is listed in
 *     assets/manifest.json.
 *   - `recolor: true` = painted with the key colours of docs/TECH.md.
 *   - `anchors: true` = carries #00ff00 / #00ffff anchor markers.
 *   - `origin` = contact point (feet / perch surface / bottom centre), informative.
 * Ids are lowercase (GitHub Pages is case-sensitive). Fixed-state sprites
 * (ui.mood, ui.icons, prop.nest, prop.planter...) are selected by tag name.
 * v1.1 adds the 53 sprites of the GDD §6 "Nouveaux sprites v1.1" table and the
 * bird tag `wave` (sizes, tags, groups and priorities as listed there).
 */
import { paintBird, BIRD_ANIMS, BIRD_FEET } from '../core/placeholders/bird.js';
import { visitorPainter, VISITOR_IDS, VISITOR_P3, VISITOR_ANIMS, VISITOR_FEET } from '../core/placeholders/visitors.js';
import { DECOR_PAINTERS, paintForeground } from '../core/placeholders/decors.js';
import { paintWindow, paintWindowForeground } from '../core/placeholders/decor-window.js';
import {
  paintEgg, paintPerch, PERCH_ORIGINS, paintNest, paintBath, paintFeeder, paintFeather, paintPumpkin,
  paintItem, paintAccessory, paintTreasure, TREASURE_IDS, paintMg, paintFlower, paintPot,
} from '../core/placeholders/objects.js';
import { paintAccessoryV11 } from '../core/placeholders/accessories.js';
import {
  paintPerchV11, PERCH_ORIGINS_V11, paintPlanter, PLANTER_TAGS, paintBirdhouse, BIRDHOUSE_TAGS, paintSeed, SEED_IDS,
} from '../core/placeholders/garden.js';
import { paintTreasureV11, TREASURE_IDS_V11, paintItemV11, paintMgCherry, paintMgCard } from '../core/placeholders/trinkets.js';
import {
  paintFx, paintUiSeed, paintUiHeart, paintUiMood, UI_MOOD_TAGS, paintUiBubble, paintUiIcons, UI_ICON_TAGS,
} from '../core/placeholders/ui.js';

/**
 * Builds frames/tags from [[tag, count, ms, dir?], ...] (tags laid out in order).
 * A count of 0 is not allowed; a sprite without tags passes [] and `frames`.
 */
export function anim(list) {
  const frames = [];
  const tags = {};
  for (const [name, count, ms, dir = 'forward'] of list) {
    tags[name] = { from: frames.length, to: frames.length + count - 1, dir };
    for (let i = 0; i < count; i++) frames.push({ ms });
  }
  return { frames, tags };
}

function entry(frameW, frameH, list, paint, extra = {}) {
  const { frames, tags } = list.length ? anim(list) : { frames: [{ ms: 1000 }], tags: {} };
  return { frameW, frameH, frames, tags, paint, group: 'misc', prio: 'P2', ...extra };
}

const single = (w, h, paint, extra) => entry(w, h, [], paint, extra);

const S = {};

// Main bird
S.bird = entry(48, 48, BIRD_ANIMS, paintBird, { group: 'bird', prio: 'P1', recolor: true, anchors: true, origin: BIRD_FEET });

// Egg
S.egg = entry(24, 24, [['idle', 1, 1000], ['wobble', 4, 90], ['crack', 2, 250], ['hatch', 5, 110]], paintEgg, {
  group: 'egg', prio: 'P1', origin: { x: 12, y: 22 },
});

// Visitors (v1.0: robin P1, the rest P2; v1.1: 8 winter / all-year species P2, 4 rarer ones P3)
for (const id of VISITOR_IDS) {
  const prio = id === 'robin' ? 'P1' : VISITOR_P3.includes(id) ? 'P3' : 'P2';
  S[`visitor.${id}`] = entry(24, 24, VISITOR_ANIMS, visitorPainter(id), { group: 'visitors', prio, origin: VISITOR_FEET });
}

// Decors and foregrounds (v1.1: the "Rebord" window decor, level 12)
for (const id of ['orchard', 'pond', 'woods', 'meadow']) {
  S[`bg.${id}`] = single(180, 320, DECOR_PAINTERS[id], { group: 'decors', prio: id === 'orchard' ? 'P1' : 'P2' });
}
S['bg.window'] = single(180, 320, paintWindow, { group: 'decors', prio: 'P2' });
for (const id of ['orchard', 'pond', 'woods', 'meadow']) {
  S[`fg.${id}`] = single(180, 64, paintForeground(id), { group: 'decors', prio: 'P3' });
}
S['fg.window'] = single(180, 64, paintWindowForeground, { group: 'decors', prio: 'P3' });

// Perches (origin = where the feet go; x <= 32 so that no perch overlaps a feeder)
for (const id of ['branch', 'log', 'ring', 'swing']) {
  S[`perch.${id}`] = single(64, 32, paintPerch[id], { group: 'perches', prio: id === 'branch' ? 'P1' : 'P2', origin: PERCH_ORIGINS[id] });
}
for (const id of ['teacup', 'cherry', 'moon']) {
  S[`perch.${id}`] = single(64, 32, paintPerchV11[id], { group: 'perches', prio: id === 'moon' ? 'P2' : 'P3', origin: PERCH_ORIGINS_V11[id] });
}

// Props
S['prop.nest'] = entry(32, 24, [['empty', 1, 1000], ['full', 2, 300]], paintNest, { group: 'props', prio: 'P1', origin: { x: 16, y: 21 } });
S['prop.bath'] = entry(40, 24, [['idle', 2, 400]], paintBath, { group: 'props', prio: 'P1', origin: { x: 20, y: 21 } });
S['prop.feeder'] = entry(24, 32, [['empty', 1, 1000], ['full', 1, 1000]], paintFeeder, { group: 'props', prio: 'P2', origin: { x: 12, y: 31 } });
S['prop.feather'] = single(16, 16, paintFeather, { group: 'props', prio: 'P2' });
S['prop.pumpkin'] = single(24, 24, paintPumpkin, { group: 'props', prio: 'P3', origin: { x: 12, y: 22 } });
S['prop.planter'] = entry(24, 32, PLANTER_TAGS.map((t) => [t, 1, 1000]), paintPlanter, { group: 'props', prio: 'P2', origin: { x: 12, y: 31 } });
S['prop.birdhouse'] = entry(24, 32, BIRDHOUSE_TAGS.map((t) => [t, 1, 1000]), paintBirdhouse, { group: 'props', prio: 'P3', origin: { x: 12, y: 31 } });

// Foods, then v1.1 supplies (feast, bubble bath, seed packets) and the Candlemas crêpe
for (const id of ['seedmix', 'apple', 'sunflower', 'raspberry', 'suet', 'cookie', 'cake']) {
  S[`item.${id}`] = single(16, 16, paintItem[id], { group: 'items', prio: id === 'seedmix' || id === 'raspberry' ? 'P1' : 'P2' });
}
for (const id of ['feast', 'bubbles', 'crepe']) S[`item.${id}`] = single(16, 16, paintItemV11[id], { group: 'items', prio: 'P3' });
for (const id of SEED_IDS) S[`seed.${id}`] = single(16, 16, paintSeed[id], { group: 'items', prio: 'P3' });

// Accessories (v1.1: the two secret-date gifts are P1, the release being before 25/12)
const ACC_PRIO = {
  catears: 'P1', xmasstar: 'P1', crown: 'P2', locket: 'P2', earmuffs: 'P2', tophat: 'P2', tiara: 'P2', pearls: 'P2', cape: 'P2',
  note: 'P3', lilypad: 'P3', mushroom: 'P3', poppy: 'P3', clover: 'P3',
};
for (const id of ['fluff', 'acorn', 'straw', 'wool', 'beret', 'bow', 'daisies', 'holly', 'pumpkin', 'party']) {
  S[`acc.head.${id}`] = single(16, 16, paintAccessory[id], { group: 'accessories', prio: id === 'fluff' ? 'P1' : 'P2', slot: 'head', origin: { x: 8, y: 15 } });
}
for (const id of ['earmuffs', 'tophat', 'tiara', 'note', 'lilypad', 'mushroom', 'poppy', 'catears', 'xmasstar', 'crown']) {
  S[`acc.head.${id}`] = single(16, 16, paintAccessoryV11[id], { group: 'accessories', prio: ACC_PRIO[id], slot: 'head', origin: { x: 8, y: 15 } });
}
for (const id of ['berries', 'bowtie', 'polka', 'scarf', 'bell', 'heart', 'binoculars', 'medal']) {
  S[`acc.neck.${id}`] = single(16, 16, paintAccessory[id], { group: 'accessories', prio: 'P2', slot: 'neck', origin: { x: 8, y: 15 } });
}
for (const id of ['pearls', 'cape', 'clover', 'locket']) {
  S[`acc.neck.${id}`] = single(16, 16, paintAccessoryV11[id], { group: 'accessories', prio: ACC_PRIO[id], slot: 'neck', origin: { x: 8, y: 15 } });
}

// Treasures (1st shelf, then the 2nd shelf of v1.1)
for (const id of TREASURE_IDS) S[`treasure.${id}`] = single(16, 16, paintTreasure[id], { group: 'treasures', prio: 'P2' });
for (const id of TREASURE_IDS_V11) S[`treasure.${id}`] = single(16, 16, paintTreasureV11[id], { group: 'treasures', prio: 'P3' });

// Mini-games
for (const id of ['raspberry', 'blueberry', 'goldseed', 'leaf', 'pinecone']) S[`mg.${id}`] = single(12, 12, paintMg[id], { group: 'minigames', prio: 'P2' });
S['mg.cherry'] = single(12, 12, paintMgCherry, { group: 'minigames', prio: 'P2' });
S['mg.flower'] = entry(32, 32, [['off', 1, 1000], ['on', 1, 1000]], paintFlower, { group: 'minigames', prio: 'P2', recolor: true });
S['mg.pot'] = entry(32, 32, [['closed', 1, 1000], ['lifted', 1, 1000]], paintPot, { group: 'minigames', prio: 'P3' });
// pairs game: the front is an empty frame, the code draws the icon in it
S['mg.card'] = entry(36, 44, [['back', 1, 1000], ['flip', 2, 60], ['front', 1, 1000]], paintMgCard, { group: 'minigames', prio: 'P2' });

// Particles
for (const id of ['heart', 'note', 'zzz', 'leaf', 'petal']) S[`fx.${id}`] = single(8, 8, paintFx[id], { group: 'fx', prio: id === 'heart' || id === 'note' ? 'P1' : 'P2' });
S['fx.sparkle'] = entry(8, 8, [['idle', 3, 80]], paintFx.sparkle, { group: 'fx', prio: 'P2' });
for (const id of ['drop', 'snow', 'firefly']) S[`fx.${id}`] = single(4, 4, paintFx[id], { group: 'fx', prio: 'P2' });
S['fx.bubble'] = single(6, 6, paintFx.bubble, { group: 'fx', prio: 'P3' });
S['fx.star'] = single(16, 8, paintFx.star, { group: 'fx', prio: 'P3' });
S['fx.garland'] = entry(180, 24, [['idle', 2, 600]], paintFx.garland, { group: 'fx', prio: 'P2' });

// Canvas UI
S['ui.seed'] = single(12, 12, paintUiSeed, { group: 'ui', prio: 'P1' });
S['ui.heart'] = single(12, 12, paintUiHeart, { group: 'ui', prio: 'P1' });
S['ui.mood'] = entry(12, 12, UI_MOOD_TAGS.map((t) => [t, 1, 1000]), paintUiMood, { group: 'ui', prio: 'P1' });
S['ui.bubble'] = single(16, 16, paintUiBubble, { group: 'ui', prio: 'P1' });
S['ui.icons'] = entry(16, 16, UI_ICON_TAGS.map((t) => [t, 1, 1000]), paintUiIcons, { group: 'ui', prio: 'P1' });

/** The registry, keyed by sprite id. */
export const SPRITES = Object.freeze(S);

/** Display order of the groups (debug gallery). */
export const SPRITE_GROUPS = ['bird', 'egg', 'visitors', 'decors', 'perches', 'props', 'items', 'accessories', 'treasures', 'minigames', 'fx', 'ui'];
