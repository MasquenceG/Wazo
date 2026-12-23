/**
 * L'œil du naturaliste — pure rules (docs/V1.3.md §1), no DOM. Ten questions,
 * four names each, about the species pages of src/data/visitors.js:
 *   silhouette  the bird as a shadow ; glimpse  a small round hole on the sprite ;
 *   clues       latin name, months and decors, no picture.
 * The player knows her birds: a question must have exactly one right answer.
 *   - silhouette: no decoy with nearly the same outline (silhouetteIoU) ;
 *   - glimpse: no decoy with nearly the same colours at the same spot (glimpseDiff) ;
 *   - clues: no decoy whose own page agrees with every season and place shown (fitsClues).
 * `P` = quizParams(). `pixels(id)` → { w, h, data } RGBA of the idle frame, or null (then the
 * picture checks are skipped). All randomness comes from `rand`.
 */
import { shuffle } from './pairs-logic.js';

const RARITY_ORDER = { C: 0, PC: 1, R: 2 };
export const RARITIES = ['C', 'PC', 'R'];

/** Decor id → rarity of a species, '*' spread over every known decor. */
export function decorsOf(v, decorIds = []) {
  const out = {};
  if (v.decors['*']) for (const d of decorIds) out[d] = v.decors['*'];
  for (const [d, r] of Object.entries(v.decors)) if (d !== '*') out[d] = r;
  return out;
}

/**
 * Would the page of `other` also agree with the clues of `answer` (latin name aside)?
 * True when it comes at least in the same months, and in the same decors with the same rarity.
 * A bird of the night does not fit… unless the clues do not say « night »: then it still counts.
 */
export function fitsClues(answer, other, decorIds = []) {
  if (answer.night && !other.night) return false; // the season line says « la nuit »
  if (!answer.months.every((m) => other.months.includes(m))) return false;
  const a = decorsOf(answer, decorIds);
  const o = decorsOf(other, decorIds);
  return Object.entries(a).every(([d, r]) => o[d] === r);
}

const opaque = (px, x, y) => x >= 0 && y >= 0 && x < px.w && y < px.h && px.data[(y * px.w + x) * 4 + 3] > 127;

/** Likeness (0-1) of two outlines: best overlap / union while sliding by ±2 px. */
export function silhouetteIoU(a, b) {
  let best = 0;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      let inter = 0;
      let union = 0;
      for (let y = -2; y < a.h + 2; y++) {
        for (let x = -2; x < a.w + 2; x++) {
          const p = opaque(a, x, y);
          const q = opaque(b, x + dx, y + dy);
          if (p && q) inter += 1;
          if (p || q) union += 1;
        }
      }
      if (union) best = Math.max(best, inter / union);
    }
  }
  return best;
}

/** Calls fn(x, y) for every pixel of the round hole. */
function eachInhole(spot, r, fn) {
  for (let y = spot.y - r; y <= spot.y + r; y++) {
    for (let x = spot.x - r; x <= spot.x + r; x++) {
      if ((x - spot.x) ** 2 + (y - spot.y) ** 2 <= r * r + 1) fn(x, y);
    }
  }
}

/** Mean colour difference (0-1) of two sprites inside the hole ; plumage against nothing = 1. */
export function glimpseDiff(a, b, spot, r) {
  let sum = 0;
  let n = 0;
  eachInhole(spot, r, (x, y) => {
    const p = opaque(a, x, y);
    const q = opaque(b, x, y);
    if (!p && !q) return;
    n += 1;
    if (p !== q) {
      sum += 1;
      return;
    }
    const i = (y * a.w + x) * 4;
    const j = (y * b.w + x) * 4;
    sum += (Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2])) / 765;
  });
  return n ? sum / n : 0;
}

/**
 * Spots worth a glimpse, the most telling first: well filled by the bird (≥ 60 %) and
 * rich in colours (head, wing bar, tail… rather than a plain belly).
 */
export function glimpseSpots(px, r) {
  const spots = [];
  for (let y = 2; y < px.h - 2; y++) {
    for (let x = 2; x < px.w - 2; x++) {
      let filled = 0;
      let total = 0;
      const colours = new Map();
      eachInhole({ x, y }, r, (i, j) => {
        total += 1;
        if (!opaque(px, i, j)) return;
        filled += 1;
        const k = (j * px.w + i) * 4;
        const key = `${px.data[k] >> 4}.${px.data[k + 1] >> 4}.${px.data[k + 2] >> 4}`;
        colours.set(key, (colours.get(key) || 0) + 1);
      });
      if (filled / total < 0.6) continue;
      const rich = [...colours.values()].filter((n) => n >= 3).length;
      spots.push({ x, y, rich, fill: filled / total });
    }
  }
  return spots.sort((a, b) => b.rich - a.rich || b.fill - a.fill || a.y - b.y || a.x - b.x);
}

/** Decoys, the most believable first: shared decor, same rarity, already met, then chance. */
export function rankDecoys(answer, pool, { seen, decorIds, rand }) {
  const mine = decorsOf(answer, decorIds);
  const score = (v) => {
    const d = decorsOf(v, decorIds);
    return (Object.keys(mine).some((k) => d[k]) ? 2 : 0) + (v.rarity === answer.rarity ? 1 : 0) + (seen.has(v.id) ? 0.5 : 0) + rand() * 1.6;
  };
  return pool.filter((v) => v.id !== answer.id).map((v) => ({ v, s: score(v) })).sort((a, b) => b.s - a.s).map((x) => x.v);
}

/** First sentence of an anecdote. */
export function firstSentence(text) {
  const m = /^.*?[.!?…](?=\s+[A-ZÀ-ÖØ-Þ«]|$)/.exec(String(text || ''));
  return m ? m[0] : String(text || '');
}

/** Places of a species by rarity, for the clue card: [{ rarity: 'C', decors: [names] }]. */
export function placesByRarity(v, decors) {
  const mine = decorsOf(v, decors.map((d) => d.id));
  return RARITIES
    .map((rarity) => ({ rarity, decors: decors.filter((d) => mine[d.id] === rarity).map((d) => d.name) }))
    .filter((g) => g.decors.length);
}

/**
 * The questions of a game.
 * @param {{ visitors: object[], seen: Iterable<string>, decors: {id,name}[], P: object, rand: () => number,
 *   pixels?: (id: string) => ({w,h,data}|null) }} opts
 * @returns {{ type: 'silhouette'|'glimpse'|'clues', answer: string, options: string[], spot: {x,y}|null }[]}
 */
export function buildQuiz({ visitors, seen, decors, P, rand, pixels = () => null }) {
  const met = new Set(seen);
  const decorIds = decors.map((d) => d.id);
  // a secret page not met yet never shows up, not even as a decoy
  const pool = visitors.filter((v) => !v.secret || met.has(v.id));
  const need = P.choices - 1;

  // pictures: species met ; under `minPictures`, completed by the most common ones
  const pictures = shuffle(pool.filter((v) => met.has(v.id)), rand);
  if (pictures.length < P.minPictures) {
    const rest = shuffle(pool.filter((v) => !met.has(v.id)), rand).sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity]);
    pictures.push(...rest.slice(0, P.minPictures - pictures.length));
  }

  const px = new Map();
  const pixelsOf = (id) => {
    if (!px.has(id)) px.set(id, pixels(id));
    return px.get(id);
  };
  const rank = (v) => rankDecoys(v, pool, { seen: met, decorIds, rand });

  function silhouette(v) {
    const mine = pixelsOf(v.id);
    const decoys = [];
    for (const d of rank(v)) {
      const other = mine && pixelsOf(d.id);
      if (other && silhouetteIoU(mine, other) > P.maxSilhouetteIoU) continue;
      decoys.push(d);
      if (decoys.length === need) return { type: 'silhouette', answer: v.id, decoys, spot: null };
    }
    return null;
  }

  function glimpse(v) {
    const mine = pixelsOf(v.id);
    const ranked = rank(v);
    if (!mine) return { type: 'glimpse', answer: v.id, decoys: ranked.slice(0, need), spot: { x: 14, y: 9 } };
    const spots = glimpseSpots(mine, P.glimpseRadius);
    for (const spot of shuffle(spots.slice(0, 24), rand)) {
      const decoys = [];
      for (const d of ranked) {
        const other = pixelsOf(d.id);
        if (other && glimpseDiff(mine, other, spot, P.glimpseRadius) < P.minGlimpseDiff) continue;
        decoys.push(d);
        if (decoys.length === need) return { type: 'glimpse', answer: v.id, decoys, spot: { x: spot.x, y: spot.y } };
      }
    }
    return null;
  }

  function clues(v) {
    const decoys = rank(v).filter((d) => !fitsClues(v, d, decorIds)).slice(0, need);
    return decoys.length === need ? { type: 'clues', answer: v.id, decoys, spot: null } : null;
  }

  const used = new Set();
  const out = [];
  const take = (list, make, count) => {
    let n = 0;
    for (const v of list) {
      if (n >= count) break;
      if (used.has(v.id)) continue;
      const q = make(v);
      if (!q) continue;
      used.add(v.id);
      out.push(q);
      n += 1;
    }
    return n;
  };
  const wanted = P.mix.silhouette + P.mix.glimpse;
  const pictured = Math.min(wanted, pictures.length);
  const shadows = Math.round((pictured * P.mix.silhouette) / wanted);
  take(pictures, silhouette, shadows);
  take(pictures, glimpse, pictured - out.length);
  // clues: any page (secret ones once met), species met or not
  take(shuffle(pool.slice(), rand), clues, P.questions - out.length);

  return shuffle(out, rand).map((q) => ({
    type: q.type,
    answer: q.answer,
    options: shuffle([q.answer, ...q.decoys.map((d) => d.id)], rand),
    spot: q.spot,
  }));
}

/** Run state of a quiz. */
export function createQuizRun(questions) {
  return { questions, index: 0, found: 0, picked: null, over: questions.length === 0 };
}

/** The player picks a name. @returns {'ignored'|'good'|'bad'} */
export function answerQuiz(run, id) {
  const q = run.questions[run.index];
  if (run.over || run.picked != null || !q || !q.options.includes(id)) return 'ignored';
  run.picked = id;
  if (id !== q.answer) return 'bad';
  run.found += 1;
  return 'good';
}

/** Next question ; false when it was the last one. */
export function nextQuestion(run) {
  if (run.over || run.picked == null) return !run.over;
  run.picked = null;
  run.index += 1;
  if (run.index >= run.questions.length) run.over = true;
  return !run.over;
}
