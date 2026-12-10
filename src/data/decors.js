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
//   visitors   4 arrival points of wild visitors (feet)
// thumb: top-left corner of the 60x60 crop used as the decor card in the Walk panel.
// ambience: key of the generative ambience loop (src/core/audio.js).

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
      perch: { x: 104, y: 176 },
      ground: { y: 276, xMin: 24, xMax: 156 },
      nest: { x: 40, y: 132 },
      bath: { x: 132, y: 280 },
      feeder: { x: 156, y: 200 },
      pumpkin: { x: 64, y: 286 },
      visitors: [
        { x: 30, y: 276 },
        { x: 70, y: 170 },
        { x: 150, y: 240 },
        { x: 120, y: 276 },
      ],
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
      // water on the left two thirds of the ground, wooden pontoon on the right
      perch: { x: 56, y: 182 }, // old post rising from the reeds
      ground: { y: 270, xMin: 98, xMax: 164 }, // pontoon + bank
      nest: { x: 150, y: 128 }, // in the willow on the right
      bath: { x: 146, y: 284 },
      feeder: { x: 22, y: 206 }, // on the left bank
      pumpkin: { x: 112, y: 284 },
      visitors: [
        { x: 40, y: 258 }, // lily pad
        { x: 86, y: 150 }, // reed tip
        { x: 120, y: 270 }, // pontoon
        { x: 162, y: 228 }, // mooring post
      ],
    },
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
      perch: { x: 72, y: 170 }, // low oak branch
      ground: { y: 278, xMin: 20, xMax: 160 },
      nest: { x: 140, y: 126 }, // hollow of the big oak on the right
      bath: { x: 42, y: 282 },
      feeder: { x: 158, y: 206 },
      pumpkin: { x: 118, y: 284 },
      visitors: [
        { x: 28, y: 228 }, // mossy stump
        { x: 150, y: 160 }, // oak trunk
        { x: 96, y: 278 }, // ground, among dead leaves
        { x: 122, y: 236 }, // fern
      ],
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
      perch: { x: 60, y: 184 }, // planted in the hillside
      ground: { y: 280, xMin: 16, xMax: 164 },
      nest: { x: 150, y: 200 }, // hawthorn bush at the foot of the hill
      bath: { x: 108, y: 284 },
      feeder: { x: 22, y: 214 },
      pumpkin: { x: 82, y: 286 },
      visitors: [
        { x: 138, y: 150 }, // fence post top
        { x: 96, y: 128 }, // hill crest
        { x: 40, y: 280 }, // grass
        { x: 150, y: 258 }, // poppies
      ],
    },
    thumb: { x: 100, y: 140 },
  },
];

// Perches (64x32 sprites; the feet pixel is the sprite's `origin` in src/data/sprites.js).
// sway: 1 px pingpong swing (ring, swing).
export const PERCHES = [
  { id: 'perch.branch', name: 'Branche de pommier', source: 'start' },
  { id: 'perch.log', name: 'Bûche moussue', source: 'shop', price: 150, level: 2 },
  { id: 'perch.ring', name: 'Anneau de corde', source: 'shop', price: 200, level: 4, sway: true },
  { id: 'perch.swing', name: 'Balançoire', source: 'days', days: 7, sway: true },
];
