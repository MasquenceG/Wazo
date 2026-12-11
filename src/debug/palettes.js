/**
 * Debug copy of the 42 tints (21 v1.0 + 21 v1.1) and starting robes of
 * docs/GDD.md §4.6, used only by the sprite gallery. The game reads them from
 * src/data/colors.js (Dev Systèmes). v1.1 keys = the GDD ids.
 */
export const TINTS = {
  noisette: { name: 'Noisette', ramp: ['#d9b48a', '#a87a4f', '#6f4c2e'] },
  abricot: { name: 'Abricot', ramp: ['#ffc58a', '#f08a3c', '#b35a1f'] },
  boutondor: { name: "Bouton-d'or", ramp: ['#fff09a', '#f2cf3c', '#b8901c'] },
  mousse: { name: 'Mousse', ramp: ['#c4e08a', '#84b04a', '#4f7a2a'] },
  myosotis: { name: 'Myosotis', ramp: ['#b8d4ff', '#6f9be8', '#3f62ad'] },
  nuit: { name: 'Nuit', ramp: ['#7f8fcf', '#46509a', '#262c5e'] },
  neige: { name: 'Neige', ramp: ['#ffffff', '#e4e6f0', '#b4b8cc'] },
  rose: { name: 'Rose dragée', ramp: ['#ffd0dc', '#f29ab2', '#c0607e'] },
  coquelicot: { name: 'Coquelicot', ramp: ['#ff9c8c', '#e0503c', '#9c2a22'] },
  sable: { name: 'Sable', ramp: ['#f4e6c4', '#dcc492', '#a88f62'] },
  cendre: { name: 'Cendre', ramp: ['#cfcfd4', '#9a9aa2', '#64646e'] },
  sauge: { name: 'Sauge', ramp: ['#cddcb8', '#98ae82', '#627656'] },
  cannelle: { name: 'Cannelle', ramp: ['#e8a878', '#b8703e', '#7a4424'] },
  prune: { name: 'Prune', ramp: ['#d095bb', '#94507e', '#5c2c50'] },
  charbon: { name: 'Charbon', ramp: ['#74747e', '#44444e', '#22222a'] },
  lavande: { name: 'Lavande', ramp: ['#e0d0f6', '#ac90dc', '#6e56a0'] },
  lagon: { name: 'Lagon', ramp: ['#a8ece4', '#40bab2', '#227c7a'] },
  aurore: { name: 'Aurore', ramp: ['#ffd0e8', '#c890f0', '#6070d0'] },
  givre: { name: 'Givre', ramp: ['#f2fbff', '#bfe3f2', '#7aaccc'] },
  or: { name: 'Or', ramp: ['#fff2a8', '#e8c040', '#a8801c'] },
  nacre: { name: 'Nacre', ramp: ['#fffaf2', '#f0dce4', '#b8a2bc'] },
  // v1.1
  honey: { name: 'Miel', ramp: ['#ffe2a4', '#e4a444', '#a46c1e'] },
  slate: { name: 'Ardoise', ramp: ['#bcc6d6', '#7c8ca6', '#4a5670'] },
  coral: { name: 'Corail', ramp: ['#ffcab4', '#f8846a', '#b84e3c'] },
  cocoa: { name: 'Cacao', ramp: ['#c8a490', '#7e5a48', '#4a3226'] },
  fir: { name: 'Sapin', ramp: ['#90c4a4', '#3e7c5c', '#1e4a36'] },
  chestnut: { name: 'Châtaigne', ramp: ['#d89c7c', '#9c5636', '#5e2e1a'] },
  bilberry: { name: 'Myrtille', ramp: ['#aab4f4', '#5a62c8', '#30347c'] },
  peach: { name: 'Pêche', ramp: ['#ffe4d0', '#ffb894', '#d0805c'] },
  blackberry: { name: 'Mûre', ramp: ['#b49cce', '#6c4c8e', '#3a2452'] },
  mint: { name: 'Menthe', ramp: ['#d4f8e6', '#8ee0b8', '#4ca07c'] },
  sunset: { name: 'Couchant', ramp: ['#ffd0a0', '#ff8c6a', '#c04e6e'] },
  emerald: { name: 'Émeraude', ramp: ['#a0f0c4', '#26b46e', '#0e6a3c'] },
  amethyst: { name: 'Améthyste', ramp: ['#dcb0ff', '#9c4ce2', '#5a1e96'] },
  moonlight: { name: 'Clair de lune', ramp: ['#f4f4ff', '#c8c8f0', '#8c8cc0'] },
  opal: { name: 'Opale', ramp: ['#f8fffc', '#cfeee8', '#8cbcc4'] },
  sapphire: { name: 'Saphir', ramp: ['#a4bcff', '#3c5ef0', '#1c2c9c'] },
  cherry: { name: 'Cerise', ramp: ['#ff9aa8', '#e03c5a', '#8e1c34'] },
  lime: { name: 'Citron vert', ramp: ['#e8ffa0', '#b4e03c', '#6e9a14'] },
  fuchsia: { name: 'Fuchsia', ramp: ['#ffb0e8', '#e83cb4', '#9a1474'] },
  olive: { name: 'Olive', ramp: ['#d8d49c', '#a09c4c', '#62601e'] },
  dustyrose: { name: 'Vieux rose', ramp: ['#f0c4c8', '#c88890', '#8a5058'] },
};

/** Starting robes: tint id per zone. */
export const ROBES = {
  robin: { name: 'Rouge-gorge', body: 'noisette', wing: 'noisette', belly: 'abricot', accent: 'abricot' },
  tit: { name: 'Mésange', body: 'mousse', wing: 'myosotis', belly: 'boutondor', accent: 'neige' },
  canary: { name: 'Canari', body: 'boutondor', wing: 'boutondor', belly: 'neige', accent: 'abricot' },
  dream: { name: 'Rêve bleu', body: 'myosotis', wing: 'nuit', belly: 'neige', accent: 'rose' },
};

/** { body:[...], wing, belly, accent } ramps of a robe (or of a {zone: tintId} map). */
export function robeRamps(robeOrMap) {
  const m = typeof robeOrMap === 'string' ? ROBES[robeOrMap] : robeOrMap;
  const out = {};
  if (!m) return out;
  for (const zone of ['body', 'wing', 'belly', 'accent']) if (m[zone] && TINTS[m[zone]]) out[zone] = TINTS[m[zone]].ramp;
  return out;
}
