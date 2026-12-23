// Wazo — local snow cover of a decor (v1.3). Pure utility without any import, shared by the
// game (snow caps of the props) and by the decor painters, like rng.js.
//
// The nature calendar (src/data/seasons.js) describes the lowlands. A decor may declare a
// `climate` (src/data/decors.js) that derives its own snow from the same parameters:
//   mild    seaside: a light powder at most, melting near the water ;
//   alpine  mountain: snow from mid-October to mid-April, deep from late November to early March.
// Derived from `snow` and `cold` only, so it stays continuous (<= 0.08 a day, see the tests).

const MILD = 0.22;
const ALPINE = { from: 0.14, full: 0.42 }; // `cold` values where the alpine cover starts / is complete

/**
 * @param {{ snow: number, cold: number }} p parameters of the day (seasonState().p)
 * @param {'mild'|'alpine'|undefined} climate
 * @returns {number} snow cover 0-1 of the decor
 */
export function localSnow(p, climate) {
  const snow = (p && p.snow) || 0;
  if (climate === 'mild') return snow * MILD;
  if (climate === 'alpine') {
    const c = (((p && p.cold) || 0) - ALPINE.from) / (ALPINE.full - ALPINE.from);
    return Math.max(snow, Math.min(1, Math.max(0, c)));
  }
  return snow;
}
