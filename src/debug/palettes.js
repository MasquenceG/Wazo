/**
 * Debug copy of the tints and starting robes of docs/GDD.md §4.6, used only by
 * the sprite gallery. The game reads them from src/data/colors.js (Dev Systèmes).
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
