// Wazo — color swatches (GDD §4.6). Data only.
// ramp = [light, mid, dark]: replaces the 3 key colors of a zone (TECH.md).
// source: 'start' | 'shop' | 'days' | 'level' | 'collection'
//   shop: price (+ event: only sold while that calendar event is active)
//   days: days together milestone ; level: friendship level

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
  { id: 'lagoon', name: 'Lagon', ramp: ['#a8ece4', '#40bab2', '#227c7a'], source: 'days', days: 21 },
  { id: 'aurora', name: 'Aurore', ramp: ['#ffd0e8', '#c890f0', '#6070d0'], source: 'days', days: 100 },
  { id: 'frost', name: 'Givre', ramp: ['#f2fbff', '#bfe3f2', '#7aaccc'], source: 'shop', price: 120, event: 'winter' },
  { id: 'gold', name: 'Or', ramp: ['#fff2a8', '#e8c040', '#a8801c'], source: 'level', level: 10 },
  { id: 'pearl', name: 'Nacre', ramp: ['#fffaf2', '#f0dce4', '#b8a2bc'], source: 'collection' },
];

// Starting robes (onboarding step 4): one swatch id per zone.
export const ROBES = [
  { id: 'robin', name: 'Rouge-gorge', palette: { body: 'hazel', wing: 'hazel', belly: 'apricot', accent: 'apricot' } },
  { id: 'tit', name: 'Mésange', palette: { body: 'moss', wing: 'forgetmenot', belly: 'buttercup', accent: 'snow' } },
  { id: 'canary', name: 'Canari', palette: { body: 'buttercup', wing: 'buttercup', belly: 'snow', accent: 'apricot' } },
  { id: 'bluedream', name: 'Rêve bleu', palette: { body: 'forgetmenot', wing: 'night', belly: 'snow', accent: 'candy' } },
];
