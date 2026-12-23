// Wazo — decors and perches (GDD §4.6). Data only.
//
// Shared composition (180x320): sky 0-120, middle ground 120-220, ground 220-320 ;
// quiet zones under the HUD: 0-20 and 292-320.
//
// Every point is in logical pixels of the 180x320 scene and is where the sprite's
// `origin` (src/data/sprites.js) lands: the bird's / visitor's feet, the base of a
// prop (nest, bath, feeder, pumpkin).
//   perch      feet of the bird on the perch (the perch sprite's origin goes here)
//   ground     line where the bird hops: y, and x in [xMin, xMax]
//   nest       daily find (prop.nest 32x24)
//   bath       bath bowl (prop.bath 40x24), on the ground
//   feeder     feeder (prop.feeder 24x32)
//   pumpkin    prop.pumpkin during the 'pumpkins' event
//   planter    planter (prop.planter 24x32, level 9), every decor (v1.1)
//   birdhouse  birdhouse (prop.birdhouse 24x32, level 15), orchard only (v1.1)
//   birdhouseRoof  feet of a tit landing on the finished birdhouse's roof: the 5th arrival
//              point of the tits (top of the 'done' frame; move it with the real sprite)
//   visitors   4 arrival points of wild visitors (feet)
//   pots       Cache-cache: y = pot centre line, [xMin, xMax] = free band the visible pots
//              (26 px wide, mg.pot) stay in, so that none stands over a trunk, the water...
// thumb: top-left corner of the 60x60 crop used as the decor card in the Walk panel.
// ambience: key of the generative ambience loop (src/core/audio.js).
// particlesMaxY: season particles drawn only above this y (window: behind the glass).
// v1.2 (real seasons, GDD §4.9): indoor (Rebord: no breath, no puffed bird, warm veil, only the
// feeder gets a snow cap) ; regions = shapes the season fallbacks of the real pixel art need
// (docs/TECH.md): glass = the 4 window panes [x0, y0, x1, y1] (inclusive), openWater = the
// pond's ice-free pocket (ellipse).
// v1.3: climate = local snow cover ('mild' | 'alpine', src/game/climate.js) ; noParticles = kinds of
// season particles that make no sense there (the flakes and the event showers stay).

export const DECORS = [
  {
    id: 'bg.orchard',
    name: 'Le Verger',
    description: "Un vieux pommier, de l'herbe haute, une clôture de bois et du trèfle.",
    fg: 'fg.orchard',
    ambience: 'orchard',
    price: 0,
    level: 1,
    points: {
      perch: { x: 104, y: 176 }, // the apple tree's low branch ends at x = 76, where perch.branch carries it on
      ground: { y: 276, xMin: 24, xMax: 156 },
      nest: { x: 40, y: 132 },
      bath: { x: 132, y: 280 },
      feeder: { x: 156, y: 200 },
      pumpkin: { x: 64, y: 286 },
      planter: { x: 88, y: 290 },
      birdhouse: { x: 28, y: 206 },
      birdhouseRoof: { x: 28, y: 179 }, // ridge of prop.birdhouse:done, 27 px above its base
      visitors: [
        { x: 30, y: 276 },
        { x: 64, y: 176 }, // on the low branch of the apple tree
        { x: 150, y: 240 },
        { x: 120, y: 276 },
      ],
      pots: { y: 220, xMin: 46, xMax: 180 }, // right of the apple tree trunk (x <= 45)
    },
    thumb: { x: 10, y: 100 },
  },
  {
    id: 'bg.pond',
    name: 'La Mare',
    description: "Des nénuphars, des roseaux, un petit ponton et des reflets sur l'eau.",
    fg: 'fg.pond',
    ambience: 'pond',
    price: 250,
    level: 3,
    points: {
      // water from y ~204 to ~262, sandy front bank below, wooden pontoon on the right (deck top y = 236)
      perch: { x: 56, y: 182 }, // above the reeds, tied to the old post (x 17-25)
      ground: { y: 270, xMin: 98, xMax: 164 }, // front bank
      nest: { x: 150, y: 128 }, // in the trees of the far bank
      bath: { x: 146, y: 284 },
      feeder: { x: 150, y: 200 }, // far bank, right (clear of the perch)
      pumpkin: { x: 112, y: 284 },
      planter: { x: 84, y: 290 },
      visitors: [
        { x: 40, y: 268 }, // front bank, by the reeds
        { x: 86, y: 150 }, // far bank, under the trees
        { x: 120, y: 270 }, // front bank, under the pontoon
        { x: 162, y: 236 }, // on the pontoon deck
      ],
      pots: { y: 280, xMin: 20, xMax: 170 }, // front bank, below the water
    },
    regions: { openWater: { cx: 88, cy: 234, rx: 15, ry: 5 } }, // never frozen (moorhen, grebe)
    thumb: { x: 20, y: 200 },
  },
  {
    id: 'bg.woods',
    name: 'Le Sous-bois',
    description: 'Des bouleaux et des chênes, des fougères, des champignons et une souche moussue.',
    fg: 'fg.woods',
    ambience: 'woods',
    price: 450,
    level: 5,
    points: {
      perch: { x: 59, y: 170 }, // low branch growing out of the big oak (left)
      ground: { y: 278, xMin: 20, xMax: 160 },
      nest: { x: 140, y: 126 }, // wedged between the two birches (right)
      bath: { x: 42, y: 282 },
      feeder: { x: 158, y: 232 }, // on the ground, in front of the big birch
      pumpkin: { x: 118, y: 284 },
      planter: { x: 78, y: 288 },
      visitors: [
        { x: 28, y: 228 }, // foot of the oak, on the bushes
        { x: 150, y: 160 }, // against the big birch trunk
        { x: 96, y: 278 }, // ground, among dead leaves
        { x: 128, y: 245 }, // top of the mossy stump
      ],
      pots: { y: 282, xMin: 4, xMax: 176 }, // ground, in front of the oak, the birches and the stump
    },
    thumb: { x: 100, y: 100 },
  },
  {
    id: 'bg.meadow',
    name: 'La Prairie',
    description: 'Des coquelicots, des bleuets, une colline, un piquet de clôture et un ciel immense.',
    fg: 'fg.meadow',
    ambience: 'meadow',
    price: 700,
    level: 7,
    points: {
      perch: { x: 60, y: 184 }, // tied to the post planted in the hillside (x 23-29)
      ground: { y: 280, xMin: 16, xMax: 164 },
      nest: { x: 150, y: 200 }, // on top of the fence post (right)
      bath: { x: 108, y: 284 },
      feeder: { x: 16, y: 216 }, // on the hillside, left of the perch
      pumpkin: { x: 82, y: 286 },
      planter: { x: 150, y: 290 },
      visitors: [
        { x: 110, y: 208 }, // on the upper fence wire
        { x: 30, y: 146 }, // hill crest, left of the perch
        { x: 40, y: 280 }, // grass
        { x: 150, y: 258 }, // poppies, foot of the post
      ],
      pots: { y: 278, xMin: 4, xMax: 176 }, // grass, in front of the fence post (base y ~262)
    },
    thumb: { x: 100, y: 140 },
  },
  {
    id: 'bg.window',
    name: 'Le Rebord de fenêtre',
    description: 'Un rebord tout chaud, une tasse fumante, des rideaux à carreaux et le jardin derrière la vitre.',
    fg: 'fg.window',
    ambience: 'window',
    price: 2000,
    level: 12,
    particlesMaxY: 200, // season particles drawn only behind the glass
    indoor: true, // v1.2: the warm corner (no breath, no puffed bird; only the feeder, outside, gets snow)
    regions: { glass: [[21, 23, 89, 127], [94, 23, 162, 127], [21, 132, 89, 195], [94, 132, 162, 195]] }, // WINDOW_LAYOUT panes
    points: {
      perch: { x: 100, y: 196 }, // tied to the perch stand on the sill (x 63-69)
      ground: { y: 262, xMin: 20, xMax: 160 }, // the sill
      nest: { x: 36, y: 150 }, // basket on the shelf
      bath: { x: 140, y: 266 }, // saucer
      feeder: { x: 150, y: 112 }, // outside, behind the glass
      pumpkin: { x: 70, y: 266 },
      planter: { x: 34, y: 262 },
      visitors: [
        // behind the glass
        { x: 138, y: 100 }, // on the branch (not the feeder's post)
        { x: 40, y: 96 },
        { x: 120, y: 170 },
        { x: 76, y: 170 },
      ],
      pots: { y: 252, xMin: 22, xMax: 158 }, // on the sill, between the curtains
    },
    thumb: { x: 16, y: 108 },
  },
  // v1.3 (docs/V1.3.md §2). Kept at the end: the order of the first five never changes.
  {
    id: 'bg.shore',
    name: 'Le Bord de mer',
    description: 'Du sable, des rochers couverts de goémon, une dune à oyats et un phare au loin.',
    fg: 'fg.shore',
    ambience: 'shore',
    price: 900,
    level: 9,
    climate: 'mild', // hardly any snow, never on the wet sand
    noParticles: ['petals', 'leaves', 'fireflies'], // no tree on the dune
    points: {
      // horizon y = 112, last wave y ~ 203, wet sand down to y ~ 215, dune and paling fence on the left
      perch: { x: 60, y: 184 }, // tied to the tall post of the fence (x 23-29)
      ground: { y: 278, xMin: 20, xMax: 160 },
      nest: { x: 18, y: 153 }, // in the marram grass, on the crest of the dune
      bath: { x: 134, y: 284 },
      feeder: { x: 112, y: 218 }, // dry sand, between the fence and the rocks
      pumpkin: { x: 58, y: 286 },
      planter: { x: 84, y: 290 },
      visitors: [
        { x: 26, y: 272 }, // sand, foot of the dune
        { x: 156, y: 204 }, // flat top of the big rock, in the last wave
        { x: 104, y: 250 }, // on the wrack line
        { x: 162, y: 240 }, // on the low rock
      ],
      pots: { y: 280, xMin: 4, xMax: 176 }, // dry sand, in front of the rocks
    },
    thumb: { x: 108, y: 67 },
  },
  {
    id: 'bg.mountain',
    name: 'La Montagne',
    description: 'Un alpage, un vieux pin cembro, un chalet et des sommets blancs toute l’année.',
    fg: 'fg.mountain',
    ambience: 'mountain',
    price: 1500,
    level: 14,
    climate: 'alpine', // snow from mid-October to mid-April
    noParticles: ['petals'], // conifers only (the golden needles of the larches do fall)
    points: {
      perch: { x: 84, y: 178 }, // the low branch of the stone pine ends at x = 56, where perch.branch carries it on
      ground: { y: 278, xMin: 30, xMax: 160 },
      nest: { x: 160, y: 197 }, // ledge of the rock wall
      bath: { x: 134, y: 286 },
      feeder: { x: 131, y: 216 }, // pasture, foot of the wall
      pumpkin: { x: 56, y: 288 },
      planter: { x: 84, y: 290 },
      visitors: [
        { x: 28, y: 288 }, // grass, in front of the pine
        { x: 154, y: 164 }, // upper ledge of the wall
        { x: 150, y: 248 }, // boulder of the scree
        { x: 36, y: 130 }, // upper bough of the pine
      ],
      pots: { y: 282, xMin: 4, xMax: 176 }, // short grass
    },
    thumb: { x: 92, y: 122 },
  },
];

// Perches (64x32 sprites; the feet pixel is the sprite's `origin` in src/data/sprites.js).
// sway: 1 px pingpong swing (ring, swing, moon).
export const PERCHES = [
  { id: 'perch.branch', name: 'Branche de pommier', source: 'start' },
  { id: 'perch.log', name: 'Bûche moussue', source: 'shop', price: 150, level: 2 },
  { id: 'perch.ring', name: 'Anneau de corde', source: 'shop', price: 200, level: 4, sway: true },
  { id: 'perch.swing', name: 'Balançoire', source: 'days', days: 7, sway: true },
  // v1.1
  { id: 'perch.teacup', name: 'Tasse à thé', source: 'shop', price: 350, level: 9 },
  { id: 'perch.cherry', name: 'Branche de cerisier en fleurs', source: 'shop', price: 450, level: 13 },
  { id: 'perch.moon', name: 'Croissant de lune', source: 'level', level: 18, sway: true },
];
