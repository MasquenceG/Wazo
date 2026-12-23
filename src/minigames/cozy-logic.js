/**
 * Nid douillet — pure rules (docs/V1.3.md §1), no DOM: a rectangular hollow is cut into
 * pieces of 2 to 5 cells (so it can always be filled again), the pieces are turned and
 * the player puts them back. `P` = cozyParams(). Cells = [x, y] with min x = min y = 0,
 * in reading order. A set of cells of the grid is a bit mask (25 cells at most).
 */
import { shuffle } from './pairs-logic.js';

/** Moves the shape to (0, 0) and sorts its cells in reading order. */
export function normalizeCells(cells) {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/** Quarter turn, clockwise, `times` times. */
export function rotateCells(cells, times = 1) {
  let out = normalizeCells(cells);
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) out = normalizeCells(out.map(([x, y]) => [-y, x]));
  return out;
}

export function sizeOf(cells) {
  return { w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 };
}

const keyOf = (cells) => cells.map((c) => c.join(',')).join(' ');

/** Turns (0-3) giving different shapes. */
export function distinctTurns(cells) {
  const seen = new Set();
  const out = [];
  for (let r = 0; r < 4; r++) {
    const k = keyOf(rotateCells(cells, r));
    if (!seen.has(k)) {
      seen.add(k);
      out.push(r);
    }
  }
  return out;
}

/** Bit mask of the shape at (x, y), or 0 if it goes out of the grid. */
export function maskAt(cells, x, y, cols, rows) {
  let m = 0;
  for (const [cx, cy] of cells) {
    const gx = x + cx;
    const gy = y + cy;
    if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return 0;
    m |= 1 << (gy * cols + gx);
  }
  return m;
}

/** Usual sizes: mostly 3-5 cells ; at most one piece of 2. */
const SIZES = [3, 3, 3, 4, 4, 4, 5];
const MAX_SIDE = 4; // a piece always fits in its place of the reserve

function tryCut(cols, rows, piece, rand) {
  const owner = new Array(cols * rows).fill(-1);
  const pieces = [];
  const around = (i) => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    const out = [];
    if (x > 0) out.push(i - 1);
    if (x < cols - 1) out.push(i + 1);
    if (y > 0) out.push(i - cols);
    if (y < rows - 1) out.push(i + cols);
    return out.filter((k) => owner[k] < 0);
  };
  for (;;) {
    // start from the free cell with the fewest free neighbours: no orphan left behind
    const free = shuffle(owner.map((o, i) => (o < 0 ? i : -1)).filter((i) => i >= 0), rand);
    if (!free.length) break;
    free.sort((a, b) => around(a).length - around(b).length);
    const want = Math.min(piece.max, Math.max(piece.min, SIZES[Math.floor(rand() * SIZES.length)]));
    const id = pieces.length;
    const cells = [free[0]];
    owner[free[0]] = id;
    while (cells.length < want) {
      const next = shuffle([...new Set(cells.flatMap(around))], rand).sort((a, b) => around(a).length - around(b).length);
      const ok = next.find((i) => {
        const { w, h } = sizeOf(normalizeCells([...cells, i].map((k) => [k % cols, Math.floor(k / cols)])));
        return Math.max(w, h) <= MAX_SIDE;
      });
      if (ok == null) break;
      owner[ok] = id;
      cells.push(ok);
    }
    if (cells.length < piece.min) return null;
    pieces.push(cells.map((k) => [k % cols, Math.floor(k / cols)]));
  }
  if (pieces.filter((p) => p.length === 2).length > 1) return null;
  return pieces;
}

/**
 * Cuts a cols × rows grid into pieces of piece.min to piece.max cells.
 * @returns {number[][][]} cells of each piece, at their place in the grid
 */
export function cutGrid(cols, rows, piece, rand) {
  for (let i = 0; i < 400; i++) {
    const out = tryCut(cols, rows, piece, rand);
    if (out) return out;
  }
  // never seen in practice: rows cut in two
  const out = [];
  for (let y = 0; y < rows; y++) {
    const row = Array.from({ length: cols }, (_, x) => [x, y]);
    const half = Math.floor(cols / 2);
    out.push(row.slice(0, half), row.slice(half));
  }
  return out;
}

export const MATERIALS = ['twig', 'moss', 'feather', 'leaf'];

/**
 * A nest to fill: pieces shuffled and turned, all in the reserve.
 * piece = { cells (reference shape), rot, at: null | {x, y}, material }
 */
export function createNest({ cols, rows }, P, rand) {
  const cut = shuffle(cutGrid(cols, rows, P.piece, rand), rand);
  const first = Math.floor(rand() * MATERIALS.length);
  return {
    cols,
    rows,
    full: 2 ** (cols * rows) - 1,
    pieces: cut.map((cells, i) => ({
      cells: normalizeCells(cells),
      rot: Math.floor(rand() * 4),
      at: null,
      material: MATERIALS[(first + i) % MATERIALS.length],
    })),
    order: [], // pieces in the nest, first put first
    hints: 0,
  };
}

export const cellsOf = (piece, rot = piece.rot) => rotateCells(piece.cells, rot);

const pieceMask = (nest, i) => {
  const p = nest.pieces[i];
  return p.at ? maskAt(cellsOf(p), p.at.x, p.at.y, nest.cols, nest.rows) : 0;
};

/** Cells covered, piece `except` left out. */
export function covered(nest, except = -1) {
  let m = 0;
  nest.pieces.forEach((_, i) => {
    if (i !== except) m |= pieceMask(nest, i);
  });
  return m;
}

export function cellsLeft(nest) {
  let m = nest.full & ~covered(nest);
  let n = 0;
  while (m) {
    n += m & 1;
    m >>>= 1;
  }
  return n;
}

export const isFull = (nest) => covered(nest) === nest.full;

export function canPlace(nest, i, x, y, rot = nest.pieces[i].rot) {
  const m = maskAt(cellsOf(nest.pieces[i], rot), x, y, nest.cols, nest.rows);
  return m !== 0 && (m & covered(nest, i)) === 0;
}

/** Puts piece i at (x, y). @returns {boolean} */
export function placePiece(nest, i, x, y, rot = nest.pieces[i].rot) {
  if (!canPlace(nest, i, x, y, rot)) return false;
  const p = nest.pieces[i];
  p.rot = rot;
  p.at = { x, y };
  nest.order = nest.order.filter((k) => k !== i);
  nest.order.push(i);
  return true;
}

/** Back to the reserve. */
export function liftPiece(nest, i) {
  nest.pieces[i].at = null;
  nest.order = nest.order.filter((k) => k !== i);
}

/** Quarter turn of a piece of the reserve. */
export function turnPiece(nest, i) {
  const p = nest.pieces[i];
  if (p.at) return false;
  p.rot = (p.rot + 1) % 4;
  return true;
}

/** Magnet: nearest free place around the float position (in cells), or null. */
export function snapPlace(nest, i, fx, fy, radius) {
  let best = null;
  for (let y = Math.floor(fy); y <= Math.floor(fy) + 1; y++) {
    for (let x = Math.floor(fx); x <= Math.floor(fx) + 1; x++) {
      const d = Math.hypot(x - fx, y - fy);
      if (d <= radius && (!best || d < best.d) && canPlace(nest, i, x, y)) best = { x, y, d };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

/**
 * Fills the free cells with exactly the pieces of the reserve.
 * @returns {{ i, rot, x, y }[] | null}
 */
export function solveNest(nest) {
  const { cols, rows, full } = nest;
  const left = nest.pieces.map((_, i) => i).filter((i) => !nest.pieces[i].at);
  const shapes = new Map(left.map((i) => [i, distinctTurns(nest.pieces[i].cells).map((rot) => ({ rot, cells: cellsOf(nest.pieces[i], rot) }))]));
  const out = [];
  const go = (mask, rest) => {
    if (mask === full) return rest.length === 0;
    let k = 0;
    while (mask & (1 << k)) k += 1; // first free cell, covered by the first cell of a piece
    const gx = k % cols;
    const gy = Math.floor(k / cols);
    for (const i of rest) {
      for (const { rot, cells } of shapes.get(i)) {
        const x = gx - cells[0][0];
        const m = maskAt(cells, x, gy, cols, rows);
        if (!m || m & mask) continue;
        out.push({ i, rot, x, y: gy });
        if (go(mask | m, rest.filter((r) => r !== i))) return true;
        out.pop();
      }
    }
    return false;
  };
  return go(covered(nest), left) ? out : null;
}

/**
 * Helping hand: puts one right piece (the biggest one). If the pieces already there
 * cannot lead to a full nest, the fewest possible (the latest ones) go back first.
 * @returns {{ i, rot, x, y, removed: number[] } | null} null when the nest is already full
 */
export function helpNest(nest) {
  if (isFull(nest)) return null;
  const placed = nest.order.slice().reverse(); // latest first
  const at = new Map(placed.map((i) => [i, { ...nest.pieces[i].at }]));
  const sets = [];
  for (let m = 0; m < 1 << placed.length; m++) sets.push(placed.filter((_, k) => m & (1 << k)));
  sets.sort((a, b) => a.length - b.length); // stable: the latest pieces go back first
  for (const removed of sets) {
    for (const i of removed) nest.pieces[i].at = null;
    const plan = solveNest(nest);
    if (plan) {
      const s = plan.reduce((a, b) => (nest.pieces[b.i].cells.length > nest.pieces[a.i].cells.length ? b : a));
      for (const i of removed) liftPiece(nest, i);
      placePiece(nest, s.i, s.x, s.y, s.rot);
      nest.hints += 1;
      return { ...s, removed };
    }
    for (const i of removed) nest.pieces[i].at = { ...at.get(i) };
  }
  return null;
}
