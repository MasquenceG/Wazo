/**
 * Jeu des paires — pure rules (GDD §4.4 D, Normal and Défi « Grand jeu »), no
 * DOM: faces drawn from the collection, deal, layout, flips, moves, end.
 * `P` = pairsParams(mode) of src/game/minigame-rules.js. All randomness comes from `rand`
 * (a seeded generator per game, so a deal can be replayed from its seed).
 */

/** Collection sources in drawing order: observed species, owned treasures, foods. */
export const FACE_SOURCES = [
  { key: 'species', kind: 'species', prefix: 'visitor.' },
  { key: 'treasures', kind: 'treasure', prefix: 'treasure.' },
  { key: 'foods', kind: 'food', prefix: 'item.' },
];

/** 'robin' → 'visitor.robin' (ids of the collection may come with or without their prefix). */
export function fullId(id, prefix) {
  const s = String(id);
  return s.includes('.') ? s : prefix + s;
}

/** Kind of a face from its sprite id. */
export function faceKind(id) {
  if (id.startsWith('visitor.')) return 'species';
  if (id.startsWith('treasure.')) return 'treasure';
  return 'food';
}

/** Fisher-Yates shuffle in place with `rand`. */
export function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * The `count` distinct faces of a deal: observed species first, then owned
 * treasures if species are missing, then foods; `extra` ids complete the deal
 * only if the collection is still too short. Inside a source the pick is
 * random. Ids without a sprite (`has(id)` false) are skipped. Never twice the
 * same id, so never two identical pairs.
 * @param {{species?:string[], treasures?:string[], foods?:string[]}|null} collection
 * @returns {{id:string, kind:'species'|'treasure'|'food'}[]}
 */
export function pickFaces(collection, count, rand, { has = () => true, extra = [] } = {}) {
  const out = [];
  const taken = new Set();
  const sources = FACE_SOURCES.map((s) => ({ prefix: s.prefix, list: (collection && collection[s.key]) || [] }));
  sources.push({ prefix: '', list: extra });
  for (const { prefix, list } of sources) {
    if (out.length >= count) break;
    const pool = [];
    for (const raw of list) {
      if (raw == null) continue;
      const id = fullId(raw, prefix);
      if (taken.has(id) || pool.includes(id) || !has(id)) continue;
      pool.push(id);
    }
    shuffle(pool, rand);
    for (const id of pool) {
      if (out.length >= count) break;
      taken.add(id);
      out.push({ id, kind: faceKind(id) });
    }
  }
  return out;
}

/** Deck of 2 × faces.length cards: each face index exactly twice, shuffled. */
export function dealDeck(faceCount, rand) {
  const deck = [];
  for (let f = 0; f < faceCount; f++) deck.push(f, f);
  return shuffle(deck, rand);
}

/**
 * Card slots (top-left corners) in reading order: columns P.colsX, rows P.rowsY
 * (4 × 3 in Normal, 4 × 4 in « Grand jeu »).
 * @returns {{x:number, y:number}[]}
 */
export function cardSlots(P) {
  const out = [];
  for (const y of P.rowsY) for (const x of P.colsX) out.push({ x, y });
  return out;
}

/** Index of the card whose rectangle (w × h, enlarged by `pad` px) contains (x, y), else -1. */
export function cardAt(x, y, slots, { w, h }, pad = 2) {
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (x >= s.x - pad && x < s.x + w + pad && y >= s.y - pad && y < s.y + h + pad) return i;
  }
  return -1;
}

/** Run state of a deck (face index per card). */
export function createPairsRun(deck) {
  return {
    cards: deck.map((face) => ({ face, up: false, matched: false })),
    open: [], // indices of the face-up cards not matched yet (0, 1 or 2)
    moves: 0, // a move = two cards turned over
    found: 0,
    total: Math.floor(deck.length / 2),
    over: false,
  };
}

/**
 * The player turns card i over. Mutates `run`.
 * @returns {'ignored'|'first'|'match'|'mismatch'|'win'}
 *   ignored: game over, card already up or matched, or two cards still shown ;
 *   first: first card of a move ; match: pair found ; win: last pair found ;
 *   mismatch: not a pair, both stay up until hideOpen().
 */
export function flipCard(run, i) {
  const card = run.cards[i];
  if (run.over || !card || card.up || card.matched || run.open.length >= 2) return 'ignored';
  card.up = true;
  run.open.push(i);
  if (run.open.length === 1) return 'first';
  run.moves += 1;
  const [a, b] = run.open;
  if (run.cards[a].face !== run.cards[b].face) return 'mismatch';
  run.cards[a].matched = true;
  run.cards[b].matched = true;
  run.open = [];
  run.found += 1;
  if (run.found >= run.total) {
    run.over = true;
    return 'win';
  }
  return 'match';
}

/** Turns back the two cards of a mismatch. @returns {number[]} their indices */
export function hideOpen(run) {
  if (run.open.length < 2) return [];
  const back = run.open;
  for (const i of back) run.cards[i].up = false;
  run.open = [];
  return back;
}
