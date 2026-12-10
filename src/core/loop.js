/**
 * Main loop: requestAnimationFrame, dt clamped (default 100 ms), paused while
 * the tab is hidden (no catch-up burst on return: the game computes elapsed
 * real time itself from `now`).
 *
 *   const loop = startLoop({ update(dtMs) {}, render() {}, onPause() {}, onResume() {} });
 *   loop.stop();
 */
export function startLoop({ update, render, onPause, onResume, maxDt = 100 } = {}) {
  let raf = 0;
  let last = 0;
  let running = true;
  let paused = false;
  let errors = 0;

  function report(err) {
    if (errors++ < 3) console.error(err);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = last ? now - last : 1000 / 60;
    last = now;
    if (dt < 0) dt = 0;
    if (dt > maxDt) dt = maxDt;
    if (update) {
      try { update(dt); } catch (err) { report(err); }
    }
    if (render) {
      try { render(); } catch (err) { report(err); }
    }
  }

  function pause() {
    if (paused || !running) return;
    paused = true;
    cancelAnimationFrame(raf);
    raf = 0;
    if (onPause) onPause();
  }

  function resume() {
    if (!paused || !running) return;
    paused = false;
    last = 0;
    raf = requestAnimationFrame(frame);
    if (onResume) onResume();
  }

  function onVisibility() {
    if (document.hidden) pause();
    else resume();
  }

  document.addEventListener('visibilitychange', onVisibility);
  if (document.hidden) paused = true;
  else raf = requestAnimationFrame(frame);

  return {
    pause,
    resume,
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    },
    get paused() {
      return paused;
    },
    get running() {
      return running;
    },
  };
}
