// Wazo — small built-in pixel icons (HTML buttons) and pixel bitmaps for the canvas
// (ghost hand, need icons, heart). One character = one pixel, '.' = transparent.
// Colors from art/_palette_wazo.pxs. Pure maps; pixelIconURL builds a crisp SVG.

export const PIXEL_COLORS = {
  K: '#2e1d26', k: '#6b4344', W: '#fff6e6', w: '#c8d2ea',
  y: '#ecd29b', Y: '#d9a066', T: '#a0663d', d: '#66402c',
  a: '#a6e0f0', A: '#4a95d1', N: '#2c5f99',
  p: '#f7a1bf', P: '#e05a7c', R: '#e0503c', o: '#ffd84f',
  g: '#b5dc63', G: '#6cb04a', F: '#3a7d44', s: '#c3b8b5', S: '#8c8088',
};

export const PIXEL_ICONS = {
  scroll: [
    '.KKKKKKKKKK.',
    'KyyyyyyyyyyK',
    'KYKKKKKKKKYK',
    '.KWWWWWWWWK.',
    '.KWKKKKKWWK.',
    '.KWWWWWWWWK.',
    '.KWKKKKKKWK.',
    '.KWWWWWWWWK.',
    '.KWKKKKWWWK.',
    'KYKKKKKKKKYK',
    'KyyyyyyyyyyK',
    '.KKKKKKKKKK.',
  ],
  gear: [
    '.....KK.....',
    '..KK.KK.KK..',
    '..KsKssKsK..',
    '...KssssK...',
    '.KKssKKssKK.',
    'KsssK..KsssK',
    'KsssK..KsssK',
    '.KKssKKssKK.',
    '...KssssK...',
    '..KsKssKsK..',
    '..KK.KK.KK..',
    '.....KK.....',
  ],
  close: [
    'KK....KK',
    'KKK..KKK',
    '.KKKKKK.',
    '..KKKK..',
    '..KKKK..',
    '.KKKKKK.',
    'KKK..KKK',
    'KK....KK',
  ],
  pause: [
    'KKK..KKK',
    'KWK..KWK',
    'KWK..KWK',
    'KWK..KWK',
    'KWK..KWK',
    'KWK..KWK',
    'KWK..KWK',
    'KKK..KKK',
  ],
  left: [
    '....KK..',
    '...KWK..',
    '..KWWKKK',
    '.KWWWWWK',
    '.KWWWWWK',
    '..KWWKKK',
    '...KWK..',
    '....KK..',
  ],
  note: [
    '.....KKK..',
    '.....KNNK.',
    '.....KNKNK',
    '.....KK.KK',
    '.....K....',
    '.....K....',
    '..KKKK....',
    '.KNNNK....',
    '.KNNNK....',
    '..KKK.....',
  ],
  drop: [
    '....KK....',
    '....KK....',
    '...KaAK...',
    '...KaAK...',
    '..KaAAAK..',
    '.KaAAAAAK.',
    '.KaAAAAAK.',
    '.KAAAAANK.',
    '..KANNNK..',
    '...KKKK...',
  ],
  // Entrain: a beach ball (red / white / yellow / blue gores). v1.0 had a red disc with a
  // white band, read as a "no entry" sign (QA v1.1).
  ball: [
    '...KKKK...',
    '..KRWoAK..',
    '.KRWWooAK.',
    'KRRWWooAAK',
    'KRRWWooAAK',
    'KRRWWooANK',
    'KRRWWooNNK',
    '.KRWWoNNK.',
    '..KRWoNK..',
    '...KKKK...',
  ],
  feather: [
    '.........KK.',
    '........KWWK',
    '.......KWWyK',
    '......KWWyK.',
    '.....KWWyK..',
    '....KWWyK...',
    '...KWWyK....',
    '..KWyyK.....',
    '..KyyK......',
    '.KKK........',
    'KK..........',
    'K...........',
  ],
  lock: [
    '..KKKK..',
    '.KK..KK.',
    '.K....K.',
    'KKKKKKKK',
    'KooooooK',
    'KoYKKYoK',
    'KoYKKYoK',
    'KooYYooK',
    'KKKKKKKK',
  ],
  check: [
    '.......K',
    '......KK',
    '.....KGK',
    'K...KGK.',
    'KK.KGK..',
    'KGKGK...',
    '.KGK....',
    '..K.....',
  ],
  // Photo mode button (v1.1).
  camera: [
    '...KKKK.....',
    '..KssssK....',
    '.KKKKKKKKKK.',
    'KsssssssssoK',
    'KssKKKKsssK.',
    'KsKaAAaKssK.',
    'KsKAaaAKssK.',
    'KsKaAAaKssK.',
    'KssKKKKsssK.',
    'KSSSSSSSSSK.',
    '.KKKKKKKKKK.',
  ],
  // Canvas bitmaps --------------------------------------------------------
  // Ghost hand pointing up; hotspot = fingertip (HAND_HOTSPOT).
  hand: [
    '....KK......',
    '...KWWK.....',
    '...KWWK.....',
    '...KWWKKK...',
    '...KWWKWWKK.',
    '.KKKWWKWWKWK',
    'KWWKWWWWWKWK',
    'KWWWWWWWWWWK',
    '.KWWWWWWWWWK',
    '.KWWWWWWWWK.',
    '..KWWWWWWWK.',
    '..KWWWWWWK..',
    '...KKKKKK...',
  ],
  // 8x8 need icons drawn in the thought bubble.
  needSatiety: [
    '........',
    '...KK...',
    '..KyyK..',
    '.KyYyyK.',
    '.KyYYyK.',
    '..KYTK..',
    '...KK...',
    '........',
  ],
  needClean: [
    '...KK...',
    '...KaK..',
    '..KaAK..',
    '.KaAAAK.',
    '.KAAAAK.',
    '.KAAANK.',
    '..KNNK..',
    '...KK...',
  ],
  needFun: [
    '..KKKK..',
    '.KRWoAK.',
    'KRRWoAAK',
    'KRRWoAAK',
    'KRRWoANK',
    'KRRWoNNK',
    '.KRWoNK.',
    '..KKKK..',
  ],
};

export const HAND_HOTSPOT = { x: 5, y: 0 };

/** Mirror a map horizontally. */
export function mirrorMap(rows) {
  return rows.map((r) => [...r].reverse().join(''));
}

PIXEL_ICONS.right = mirrorMap(PIXEL_ICONS.left);

/** Horizontal runs { x, y, w, color } of a map (for SVG / canvas). */
export function mapRuns(rows, colors = PIXEL_COLORS) {
  const runs = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !colors[ch]) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      runs.push({ x, y, w, color: colors[ch] });
      x += w;
    }
  });
  return runs;
}

const urlCache = new Map();

/** Data URL of a crisp SVG for an icon name. */
export function pixelIconURL(name) {
  if (urlCache.has(name)) return urlCache.get(name);
  const rows = PIXEL_ICONS[name] || PIXEL_ICONS.close;
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects = mapRuns(rows)
    .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="1" fill="${r.color}"/>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${rects}</svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  urlCache.set(name, url);
  return url;
}
