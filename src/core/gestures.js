/**
 * Pure gesture recogniser (no DOM): fed with abstract pointer events in
 * logical coordinates and a time in ms. input.js plugs it on Pointer Events.
 *
 * Emitted events: { type, x, y, dx, dy, t, x0, y0, duration, ... }
 *   press      pointer down (always first)
 *   tap        up after < tapMaxMs and never moved >= tapMaxPx (x, y = press point)
 *   longpress  held >= longPressMs without moving >= tapMaxPx (needs update(t))
 *   rubstart / rub / rubend   pressed on the rub target, cumulative path >= rubMinPx;
 *                             `rub` events carry `inside` (still on the target) and `path`
 *   dragstart / drag / dragend  moved >= tapMaxPx (outside the rub target)
 *   release    pointer up or cancel (always last): { kind, cancelled }
 * dx, dy = movement since the previous event of the gesture (0 for press/tap/longpress);
 * x0, y0 = press point; duration = t - press time.
 */

/** Defaults = docs/GDD.md §8 (input.*). */
export const DEFAULT_THRESHOLDS = Object.freeze({
  tapMaxMs: 250,
  tapMaxPx: 6,
  rubMinPx: 12,
  longPressMs: 300,
});

/**
 * @param {object} opts
 * @param {(evt:object)=>void} opts.emit
 * @param {object} [opts.thresholds]  overrides of DEFAULT_THRESHOLDS
 * @param {(x:number,y:number)=>boolean} [opts.rubTarget]  e.g. hit test of the bird
 */
export function createRecognizer({ emit, thresholds = {}, rubTarget = null } = {}) {
  const th = { ...DEFAULT_THRESHOLDS, ...thresholds };
  let target = rubTarget;
  let g = null;

  function send(type, x, y, t, extra = {}) {
    const evt = { type, x, y, dx: 0, dy: 0, t, x0: g ? g.x0 : x, y0: g ? g.y0 : y, duration: g ? t - g.t0 : 0, ...extra };
    if (emit) emit(evt);
  }

  const api = {
    thresholds: th,
    get active() {
      return g !== null;
    },
    get pointerId() {
      return g ? g.id : null;
    },
    setThresholds(t) {
      Object.assign(th, t);
    },
    setRubTarget(fn) {
      target = fn || null;
    },

    /** @returns {boolean} false if another pointer is already tracked */
    down(x, y, t, id = 0) {
      if (g) return false;
      g = {
        id, x0: x, y0: y, t0: t, lx: x, ly: y, path: 0, maxDist: 0,
        mode: 'pending', long: false, onTarget: target ? !!target(x, y) : false,
      };
      send('press', x, y, t);
      return true;
    },

    move(x, y, t, id = 0) {
      if (!g || id !== g.id) return;
      const dx = x - g.lx;
      const dy = y - g.ly;
      if (dx === 0 && dy === 0) return;
      g.lx = x;
      g.ly = y;
      g.path += Math.hypot(dx, dy);
      g.maxDist = Math.max(g.maxDist, Math.hypot(x - g.x0, y - g.y0));

      if (g.mode === 'pending') {
        if (g.onTarget && target && g.path >= th.rubMinPx) {
          g.mode = 'rub';
          send('rubstart', x, y, t, { dx: x - g.x0, dy: y - g.y0, path: g.path });
          return;
        }
        const offTarget = !g.onTarget || !target || !target(x, y);
        if (g.maxDist >= th.tapMaxPx && offTarget) {
          g.mode = 'drag';
          send('dragstart', x, y, t, { dx: x - g.x0, dy: y - g.y0 });
        }
        return;
      }
      if (g.mode === 'rub') {
        send('rub', x, y, t, { dx, dy, path: g.path, inside: target ? !!target(x, y) : true });
      } else if (g.mode === 'drag') {
        send('drag', x, y, t, { dx, dy });
      }
    },

    up(x, y, t, id = 0) {
      if (!g || id !== g.id) return;
      if (x !== g.lx || y !== g.ly) api.move(x, y, t, id);
      let kind = g.mode;
      if (g.mode === 'rub') {
        send('rubend', x, y, t, { path: g.path });
      } else if (g.mode === 'drag') {
        send('dragend', x, y, t);
      } else if (g.long) {
        kind = 'longpress';
      } else if (t - g.t0 < th.tapMaxMs && g.maxDist < th.tapMaxPx) {
        kind = 'tap';
        send('tap', g.x0, g.y0, t);
      } else {
        kind = 'press';
      }
      send('release', x, y, t, { kind, cancelled: false });
      g = null;
    },

    cancel(t) {
      if (!g) return;
      const { lx, ly } = g;
      if (g.mode === 'rub') send('rubend', lx, ly, t, { path: g.path, cancelled: true });
      else if (g.mode === 'drag') send('dragend', lx, ly, t, { cancelled: true });
      send('release', lx, ly, t, { kind: g.long ? 'longpress' : g.mode, cancelled: true });
      g = null;
    },

    /** Call regularly (or from a timer) so long presses fire without movement. */
    update(t) {
      if (g && g.mode === 'pending' && !g.long && t - g.t0 >= th.longPressMs && g.maxDist < th.tapMaxPx) {
        g.long = true;
        send('longpress', g.x0, g.y0, t);
      }
    },
  };
  return api;
}
