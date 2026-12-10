/**
 * Pointer Events → gestures in logical coordinates (see gestures.js for the
 * event list). One pointer at a time; touch-action: none on the canvas.
 *
 *   const gestures = createGestures(canvas, screen, { tapMaxMs: 250 }, { rubTarget: (x, y) => hitBird(x, y) });
 *   const off = gestures.on((evt) => { ... });
 */
import { createRecognizer, DEFAULT_THRESHOLDS } from './gestures.js';

export { DEFAULT_THRESHOLDS };

/**
 * @param {HTMLElement} canvasEl
 * @param {{toLogical(clientX:number, clientY:number):{x:number,y:number}}} screen
 * @param {object} [thresholds] overrides of DEFAULT_THRESHOLDS (GDD §8 input.*)
 * @param {{rubTarget?: (x:number, y:number)=>boolean}} [opts]
 * @returns {{on(fn):Function, off(fn):void, setRubTarget(fn):void, setThresholds(t):void, cancel():void, destroy():void}}
 */
export function createGestures(canvasEl, screen, thresholds = {}, { rubTarget = null } = {}) {
  const listeners = new Set();
  const now = () => performance.now();
  const rec = createRecognizer({
    thresholds,
    rubTarget,
    emit(evt) {
      for (const fn of [...listeners]) {
        try {
          fn(evt);
        } catch (err) {
          console.error(err);
        }
      }
    },
  });
  let timer = 0;

  canvasEl.style.touchAction = 'none';

  function point(e) {
    return screen.toLogical(e.clientX, e.clientY);
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = point(e);
    if (!rec.down(p.x, p.y, now(), e.pointerId)) return;
    try {
      canvasEl.setPointerCapture(e.pointerId);
    } catch {
      /* not supported: moves outside the canvas are lost */
    }
    clearTimeout(timer);
    timer = setTimeout(() => rec.update(now()), rec.thresholds.longPressMs + 5);
    e.preventDefault();
  }

  function onMove(e) {
    if (rec.pointerId !== e.pointerId) return;
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const ce of events.length ? events : [e]) {
      const p = point(ce);
      rec.move(p.x, p.y, now(), e.pointerId);
    }
    rec.update(now());
  }

  function onUp(e) {
    if (rec.pointerId !== e.pointerId) return;
    clearTimeout(timer);
    const p = point(e);
    rec.update(now());
    rec.up(p.x, p.y, now(), e.pointerId);
  }

  function onCancel(e) {
    if (rec.pointerId !== e.pointerId) return;
    clearTimeout(timer);
    rec.cancel(now());
  }

  const prevent = (e) => e.preventDefault();

  canvasEl.addEventListener('pointerdown', onDown);
  canvasEl.addEventListener('pointermove', onMove);
  canvasEl.addEventListener('pointerup', onUp);
  canvasEl.addEventListener('pointercancel', onCancel);
  canvasEl.addEventListener('lostpointercapture', onCancel);
  canvasEl.addEventListener('contextmenu', prevent);

  return {
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    off(fn) {
      listeners.delete(fn);
    },
    setRubTarget(fn) {
      rec.setRubTarget(fn);
    },
    setThresholds(t) {
      rec.setThresholds(t);
    },
    cancel() {
      clearTimeout(timer);
      rec.cancel(now());
    },
    destroy() {
      clearTimeout(timer);
      canvasEl.removeEventListener('pointerdown', onDown);
      canvasEl.removeEventListener('pointermove', onMove);
      canvasEl.removeEventListener('pointerup', onUp);
      canvasEl.removeEventListener('pointercancel', onCancel);
      canvasEl.removeEventListener('lostpointercapture', onCancel);
      canvasEl.removeEventListener('contextmenu', prevent);
      listeners.clear();
    },
  };
}
