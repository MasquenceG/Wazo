// Wazo — the nature calendar (GDD §4.9 « Saisons : le calendrier de la nature », v1.2). Data only.
//
// 19 nature parameters (0 → 1) and 5 colour stages, interpolated linearly between dated
// milestones 'MM-DD' on a 365-day reference year, looping (31/12 → 01/01; 29/02 = 58.5).
// Logic: src/game/seasons.js (seasonState). Rendering rules: GDD §4.9 ; real pixel art
// (key colours, layers, fallbacks): docs/TECH.md « Variantes saisonnières des décors ».

// [MM-DD, value], sorted by date: linear interpolation, looping over the year.
// Before the first milestone and after the last one: between the last and the first (next year).
export const SEASON_KEYS = {
  cold:          [['01-15', 1], ['02-15', 0.85], ['03-01', 0.6], ['03-20', 0.3], ['04-20', 0.05], ['05-15', 0],
                  ['09-01', 0], ['10-01', 0.1], ['11-01', 0.3], ['11-20', 0.5], ['12-01', 0.7], ['12-20', 0.9]],
  snow:          [['01-01', 0.8], ['01-15', 1], ['02-05', 1], ['02-20', 0.65], ['03-03', 0.2], ['03-12', 0],
                  ['11-25', 0], ['12-03', 0.12], ['12-15', 0.6]],
  snowfall:      [['01-10', 0.55], ['02-10', 0.45], ['03-01', 0.15], ['03-10', 0], ['11-25', 0], ['12-05', 0.35]],
  frost:         [['01-10', 1], ['02-10', 0.9], ['03-10', 0.35], ['04-01', 0], ['11-01', 0], ['11-20', 0.5], ['12-05', 0.8]],
  ice:           [['01-10', 0.9], ['01-20', 1], ['02-05', 1], ['02-20', 0.4], ['03-01', 0], ['12-05', 0], ['12-25', 0.4]],
  foliage:       [['03-25', 0], ['04-10', 0.3], ['04-25', 0.7], ['05-15', 1], ['10-01', 1], ['10-20', 0.75],
                  ['11-05', 0.4], ['11-20', 0.1], ['11-28', 0]],
  blossom:       [['03-15', 0], ['04-01', 0.4], ['04-15', 1], ['04-30', 0.8], ['05-12', 0.15], ['05-20', 0]],
  fruit:         [['06-01', 0], ['07-01', 0.4], ['08-15', 0.9], ['09-15', 1], ['10-15', 0.7], ['11-10', 0.2], ['11-25', 0]],
  ripe:          [['05-31', 1], ['06-01', 0], ['07-15', 0], ['08-25', 0.5], ['09-15', 1]], // 31/05 → 01/06: invisible (fruit = windfall = 0)
  windfall:      [['01-15', 0.4], ['02-15', 0], ['08-20', 0], ['09-15', 0.4], ['10-15', 1], ['12-01', 0.8]],
  fallen:        [['01-31', 0.4], ['03-15', 0.1], ['04-15', 0], ['09-20', 0], ['10-15', 0.4], ['11-10', 1], ['12-01', 0.8]],
  leafDrop:      [['09-15', 0], ['10-01', 0.4], ['10-25', 1], ['11-15', 0.7], ['11-30', 0]],
  bulbs:         [['01-20', 0], ['02-10', 0.4], ['03-01', 1], ['03-15', 1], ['04-05', 0.3], ['04-20', 0]],
  springFlowers: [['03-20', 0], ['04-10', 0.6], ['04-25', 1], ['05-20', 1], ['06-15', 0.4], ['07-10', 0.1], ['08-01', 0]],
  summerFlowers: [['05-10', 0], ['06-01', 0.7], ['06-15', 1], ['07-20', 1], ['08-20', 0.5], ['09-20', 0]],
  lilies:        [['05-01', 0], ['06-01', 0.8], ['07-01', 1], ['08-31', 1], ['10-15', 0.4], ['11-10', 0]],
  mushrooms:     [['01-15', 0], ['04-01', 0], ['06-01', 0.3], ['08-31', 0.3], ['10-10', 1], ['11-10', 0.8], ['12-15', 0.2]],
  berries:       [['02-15', 0.8], ['03-15', 0], ['09-15', 0], ['10-15', 0.6], ['11-15', 1]],
  fireflies:     [['05-25', 0], ['06-15', 1], ['07-20', 1], ['08-20', 0.3], ['09-01', 0]],
};

// [MM-DD, stage]: between two milestones of different stages, fade from one to the other (t 0 → 1);
// two milestones of the same stage = plateau.
export const SEASON_STAGES = {
  sky:   [['02-20', 'winter'], ['04-05', 'spring'], ['05-25', 'spring'], ['06-20', 'summer'], ['08-31', 'summer'],
          ['09-30', 'autumn'], ['11-10', 'autumn'], ['12-01', 'winter']],
  grass: [['03-05', 'winter'], ['04-10', 'tender'], ['05-20', 'tender'], ['06-25', 'summer'], ['07-25', 'summer'],
          ['08-25', 'golden'], ['10-01', 'golden'], ['11-20', 'winter']],
  leaf:  [['03-24', 'brown'], ['03-25', 'tender'], ['05-05', 'tender'], ['06-10', 'summer'], ['09-20', 'summer'],
          ['10-08', 'golden'], ['10-25', 'russet'], ['11-15', 'brown']], // 24 → 25/03: invisible (foliage = 0)
  mist:  [['02-28', 'winter'], ['04-15', 'tender'], ['05-20', 'tender'], ['06-20', 'summer'], ['09-20', 'summer'],
          ['10-10', 'golden'], ['10-30', 'russet'], ['12-01', 'winter']],
  water: [['02-25', 'cold'], ['03-31', 'clear'], ['11-20', 'clear'], ['12-20', 'cold']],
};

/** Stage track followed by each colour material (meadow and far follow the grass). */
export const SEASON_MATERIALS = {
  sky: 'sky', grass: 'grass', meadow: 'grass', far: 'grass', leaf: 'leaf', mist: 'mist', water: 'water',
};

/** Colour ramps per material and stage (GDD §4.9). In bold in the GDD: summer / clear = key colours. */
export const SEASON_RAMPS = {
  sky: { // 5 tones, from the top to the horizon
    spring: ['#7cc0ea', '#94d0ef', '#b2e0f3', '#d4f0f6', '#eef8ee'],
    summer: ['#6fb6e4', '#86c8ec', '#a2d8f0', '#c7ecf7', '#e2f3ec'],
    autumn: ['#7aa8d8', '#98bede', '#b8d0e2', '#dcdcd0', '#f2e0c0'],
    winter: ['#9cb8d8', '#b4cce2', '#c8dcea', '#dde8f0', '#eef2f4'],
  },
  grass: { // light, mid, dark (ground)
    tender: ['#c4e870', '#82c454', '#4a8c48'],
    summer: ['#b5dc63', '#6cb04a', '#3a7d44'],
    golden: ['#e2d67c', '#bcb054', '#7e8040'],
    winter: ['#a8b88a', '#7a9466', '#4e6a4c'],
  },
  meadow: { // 3 tones: meadows of the middle plane
    tender: ['#d4f080', '#aedc66', '#88c656'],
    summer: ['#c8e66e', '#9fd05a', '#7cbc4e'],
    golden: ['#ecdc8a', '#d0c060', '#a8a048'],
    winter: ['#b8c49a', '#94a878', '#728a62'],
  },
  far: { // 3 tones: hills and distances
    tender: ['#d8f0c8', '#b4dcaa', '#96c894'],
    summer: ['#cfe8c4', '#a9d4a4', '#8cc08e'],
    golden: ['#e8e0c0', '#d0c8a0', '#b4b088'],
    winter: ['#d4dcd4', '#bcc8c0', '#a2b2aa'],
  },
  leaf: { // light, mid, dark, outline
    tender: ['#c8ec7a', '#8ccc56', '#5a9a48', '#3a6a3a'],
    summer: ['#9ad25e', '#5fa24c', '#357a42', '#22503a'],
    golden: ['#f6d66a', '#dca83e', '#a6772a', '#6a4a20'],
    russet: ['#f2a452', '#d06a30', '#96402a', '#5e2a1c'],
    brown: ['#c8a070', '#9a7048', '#6a4a30', '#46301e'],
  },
  mist: { // 4 tones: misty background of the woods
    tender: ['#c0e0a8', '#a4d090', '#88bc78', '#72a866'],
    summer: ['#a8d098', '#88bc78', '#6ea862', '#5a9452'],
    golden: ['#e6d8a0', '#d2bc80', '#b8a066', '#9c8a56'],
    russet: ['#e8c49a', '#d4a87c', '#b88c64', '#9a7454'],
    winter: ['#e2e8ec', '#ccd6dc', '#b6c4cc', '#a2b2bc'],
  },
  water: { // reflection, water, deep
    clear: ['#a6e0f0', '#4a95d1', '#2c5f99'],
    cold: ['#c4dcea', '#6c98be', '#3c5c84'],
  },
};

/**
 * Key colours of the real pixel art (docs/TECH.md): a base decor is painted with these,
 * the game remaps them tone by tone to the ramps of the day. = summer / clear ramps.
 */
export const SEASON_KEY_COLORS = {
  sky: SEASON_RAMPS.sky.summer,
  grass: SEASON_RAMPS.grass.summer,
  meadow: SEASON_RAMPS.meadow.summer,
  far: SEASON_RAMPS.far.summer,
  leaf: SEASON_RAMPS.leaf.summer,
  mist: SEASON_RAMPS.mist.summer,
  water: SEASON_RAMPS.water.clear,
};

/**
 * Seasonal layers of the real pixel art (`bg.<decor>.<layer>`, `fg.<decor>.snow`).
 * kind 'surface': a pixel of a tag is drawn if bayer(x >> 1, y >> 1) < coverage;
 * kind 'elements': each 8-connected group of opaque pixels is drawn whole if hash(first pixel) < coverage.
 * Per tag: coverage c = clamp((v - from) / (full - from), 0, 1) with v = p[param] (× p[times]; 1 - v if invert).
 */
export const SEASON_LAYERS = {
  snow: { kind: 'surface', tags: { light: { param: 'snow', from: 0.05, full: 0.4 }, deep: { param: 'snow', from: 0.5, full: 0.9 } } },
  bare: { kind: 'surface', tags: { thin: { param: 'foliage', invert: true, from: 0.1, full: 0.5 }, bare: { param: 'foliage', invert: true, from: 0.5, full: 0.95 } } },
  ice: { kind: 'surface', tags: { rim: { param: 'ice', from: 0.05, full: 0.5 }, sheet: { param: 'ice', from: 0.5, full: 1 } } },
  frost: { kind: 'surface', tags: { frost: { param: 'frost', from: 0.2, full: 0.9 } } },
  flowers: {
    kind: 'elements',
    tags: { bulbs: { param: 'bulbs', from: 0.1, full: 0.8 }, spring: { param: 'springFlowers', from: 0.1, full: 0.8 }, summer: { param: 'summerFlowers', from: 0.1, full: 0.8 } },
  },
  fruit: {
    kind: 'elements',
    tags: {
      blossom: { param: 'blossom', from: 0.1, full: 0.8 },
      green: { param: 'fruit', from: 0.1, full: 0.8 },
      red: { param: 'fruit', times: 'ripe', from: 0.1, full: 0.8 },
      windfall: { param: 'windfall', from: 0.1, full: 0.8 },
    },
  },
  autumn: {
    kind: 'elements',
    tags: { fallen: { param: 'fallen', from: 0.1, full: 0.8 }, mushrooms: { param: 'mushrooms', from: 0.1, full: 0.8 }, berries: { param: 'berries', from: 0.1, full: 0.8 } },
  },
};

/** Composition order of the layers (what lies ON the snow comes after it). */
export const SEASON_LAYER_ORDER = [
  'bare.thin', 'bare.bare', 'ice.rim', 'ice.sheet', 'autumn.fallen', 'autumn.mushrooms', 'flowers.spring', 'flowers.summer',
  'fruit.blossom', 'fruit.green', 'fruit.red', 'snow.light', 'snow.deep', 'flowers.bulbs', 'fruit.windfall', 'autumn.berries', 'frost.frost',
];

/** Debug names of the seasons (`?season=winter`…): 15/01, 15/04, 15/07, 15/10. */
export const SEASON_NAMED_DATES = { winter: '01-15', spring: '04-15', summer: '07-15', autumn: '10-15' };
