// Wazo — color swatches (GDD §4.6). Data only.
// ramp = [light, mid, dark]: replaces the 3 key colors of a zone (TECH.md).
// source: 'start' | 'shop' | 'days' | 'level' | 'collection' | 'carnet' | 'weekly'
//   shop: price (+ level: friendship level required ; event: only sold while that calendar event is active)
//   days: days together milestone ; level: friendship level ; collection: first treasure shelf complete
//   carnet: species = number of species seen ; weekly: weekly = id of the theme (first success)

export const ZONES = ['body', 'wing', 'belly', 'accent'];

export const COLORS = [
  { id: 'hazel', name: 'Noisette', ramp: ['#d9b48a', '#a87a4f', '#6f4c2e'], source: 'start' },
  { id: 'apricot', name: 'Abricot', ramp: ['#ffc58a', '#f08a3c', '#b35a1f'], source: 'start' },
  { id: 'buttercup', name: "Bouton-d'or", ramp: ['#fff09a', '#f2cf3c', '#b8901c'], source: 'start' },
  { id: 'moss', name: 'Mousse', ramp: ['#c4e08a', '#84b04a', '#4f7a2a'], source: 'start' },
  { id: 'forgetmenot', name: 'Myosotis', ramp: ['#b8d4ff', '#6f9be8', '#3f62ad'], source: 'start' },
  { id: 'night', name: 'Nuit', ramp: ['#7f8fcf', '#46509a', '#262c5e'], source: 'start' },
  { id: 'snow', name: 'Neige', ramp: ['#ffffff', '#e4e6f0', '#b4b8cc'], source: 'start' },
  { id: 'candy', name: 'Rose dragée', ramp: ['#ffd0dc', '#f29ab2', '#c0607e'], source: 'start' },
  { id: 'poppy', name: 'Coquelicot', ramp: ['#ff9c8c', '#e0503c', '#9c2a22'], source: 'shop', price: 60 },
  { id: 'sand', name: 'Sable', ramp: ['#f4e6c4', '#dcc492', '#a88f62'], source: 'shop', price: 60 },
  { id: 'ash', name: 'Cendre', ramp: ['#cfcfd4', '#9a9aa2', '#64646e'], source: 'shop', price: 60 },
  { id: 'sage', name: 'Sauge', ramp: ['#cddcb8', '#98ae82', '#627656'], source: 'shop', price: 80 },
  { id: 'cinnamon', name: 'Cannelle', ramp: ['#e8a878', '#b8703e', '#7a4424'], source: 'shop', price: 80 },
  { id: 'plum', name: 'Prune', ramp: ['#d095bb', '#94507e', '#5c2c50'], source: 'shop', price: 100 },
  { id: 'charcoal', name: 'Charbon', ramp: ['#74747e', '#44444e', '#22222a'], source: 'shop', price: 100 },
  { id: 'lavender', name: 'Lavande', ramp: ['#e0d0f6', '#ac90dc', '#6e56a0'], source: 'days', days: 5 },
  { id: 'lagoon', name: 'Lagon', ramp: ['#a8ece4', '#40bab2', '#227c7a'], source: 'days', days: 24 },
  { id: 'aurora', name: 'Aurore', ramp: ['#ffd0e8', '#c890f0', '#6070d0'], source: 'days', days: 100 },
  { id: 'frost', name: 'Givre', ramp: ['#f2fbff', '#bfe3f2', '#7aaccc'], source: 'shop', price: 120, event: 'winter' },
  { id: 'gold', name: 'Or', ramp: ['#fff2a8', '#e8c040', '#a8801c'], source: 'level', level: 10 },
  { id: 'pearl', name: 'Nacre', ramp: ['#fffaf2', '#f0dce4', '#b8a2bc'], source: 'collection' },
  // v1.1
  { id: 'honey', name: 'Miel', ramp: ['#ffe2a4', '#e4a444', '#a46c1e'], source: 'shop', price: 150, level: 8 },
  { id: 'slate', name: 'Ardoise', ramp: ['#bcc6d6', '#7c8ca6', '#4a5670'], source: 'shop', price: 150, level: 8 },
  { id: 'coral', name: 'Corail', ramp: ['#ffcab4', '#f8846a', '#b84e3c'], source: 'shop', price: 180, level: 10 },
  { id: 'cocoa', name: 'Cacao', ramp: ['#c8a490', '#7e5a48', '#4a3226'], source: 'shop', price: 220, level: 12 },
  { id: 'fir', name: 'Sapin', ramp: ['#90c4a4', '#3e7c5c', '#1e4a36'], source: 'shop', price: 220, level: 12 },
  { id: 'chestnut', name: 'Châtaigne', ramp: ['#d89c7c', '#9c5636', '#5e2e1a'], source: 'shop', price: 250, level: 14 },
  { id: 'bilberry', name: 'Myrtille', ramp: ['#aab4f4', '#5a62c8', '#30347c'], source: 'shop', price: 250, level: 14 },
  { id: 'peach', name: 'Pêche', ramp: ['#ffe4d0', '#ffb894', '#d0805c'], source: 'days', days: 19 },
  { id: 'blackberry', name: 'Mûre', ramp: ['#b49cce', '#6c4c8e', '#3a2452'], source: 'days', days: 40 },
  { id: 'mint', name: 'Menthe', ramp: ['#d4f8e6', '#8ee0b8', '#4ca07c'], source: 'level', level: 13 },
  { id: 'sunset', name: 'Couchant', ramp: ['#ffd0a0', '#ff8c6a', '#c04e6e'], source: 'level', level: 15 },
  { id: 'emerald', name: 'Émeraude', ramp: ['#a0f0c4', '#26b46e', '#0e6a3c'], source: 'level', level: 17 },
  { id: 'amethyst', name: 'Améthyste', ramp: ['#dcb0ff', '#9c4ce2', '#5a1e96'], source: 'level', level: 19 },
  { id: 'moonlight', name: 'Clair de lune', ramp: ['#f4f4ff', '#c8c8f0', '#8c8cc0'], source: 'level', level: 20 },
  { id: 'opal', name: 'Opale', ramp: ['#f8fffc', '#cfeee8', '#8cbcc4'], source: 'carnet', species: 20 },
  { id: 'sapphire', name: 'Saphir', ramp: ['#a4bcff', '#3c5ef0', '#1c2c9c'], source: 'weekly', weekly: 'tits' },
  { id: 'cherry', name: 'Cerise', ramp: ['#ff9aa8', '#e03c5a', '#8e1c34'], source: 'weekly', weekly: 'berries' },
  { id: 'lime', name: 'Citron vert', ramp: ['#e8ffa0', '#b4e03c', '#6e9a14'], source: 'weekly', weekly: 'treats' },
  { id: 'fuchsia', name: 'Fuchsia', ramp: ['#ffb0e8', '#e83cb4', '#9a1474'], source: 'weekly', weekly: 'games' },
  { id: 'olive', name: 'Olive', ramp: ['#d8d49c', '#a09c4c', '#62601e'], source: 'weekly', weekly: 'garden' },
  { id: 'dustyrose', name: 'Vieux rose', ramp: ['#f0c4c8', '#c88890', '#8a5058'], source: 'weekly', weekly: 'cuddles' },
];

// Starting robes (onboarding step 4): one swatch id per zone.
export const ROBES = [
  { id: 'robin', name: 'Rouge-gorge', palette: { body: 'hazel', wing: 'hazel', belly: 'apricot', accent: 'apricot' } },
  { id: 'tit', name: 'Mésange', palette: { body: 'moss', wing: 'forgetmenot', belly: 'buttercup', accent: 'snow' } },
  { id: 'canary', name: 'Canari', palette: { body: 'buttercup', wing: 'buttercup', belly: 'snow', accent: 'apricot' } },
  { id: 'bluedream', name: 'Rêve bleu', palette: { body: 'forgetmenot', wing: 'night', belly: 'snow', accent: 'candy' } },
];
