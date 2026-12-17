/**
 * Wazo — entry point.
 *   ?debug=sprites   sprite gallery (src/debug/gallery.js)
 *   ?debug=minigame  mini-game test bench (src/debug/minigame-harness.js, owns screen / loop / gestures)
 *   otherwise        the game (src/scenes/game-app.js)
 *   ?cheats=1        QA helpers: window.wazo.cheats
 *   ?nosw            never register the service worker
 * Service worker: registered with a relative path (site at the root of wazo.masquence.fr, or under /Wazo/ without the custom domain),
 * except with ?nosw and on localhost / 127.0.0.1 (dev: plain reload always shows
 * the latest files; force it with ?sw=1).
 */

const params = new URLSearchParams(location.search);
const debug = params.get('debug');
const canvas = document.getElementById('screen');
const ui = document.getElementById('ui');

function showFatal(err) {
  console.error(err);
  if (!ui) return;
  ui.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'fatal card';
  box.textContent = `Oups, Wazo n'a pas pu démarrer. Recharge la page. (${err && err.message ? err.message : err})`;
  ui.append(box);
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (params.has('nosw')) return;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (local && !params.has('sw')) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Wazo: service worker non enregistré', err));
  });
}

if (debug === 'sprites') {
  document.documentElement.classList.add('debug');
  import('./debug/gallery.js').then((m) => m.startGallery(document.body)).catch(showFatal);
} else if (debug === 'minigame') {
  import('./debug/minigame-harness.js').then((m) => m.default({ canvas, ui })).catch(showFatal);
} else {
  registerServiceWorker();
  import('./scenes/game-app.js')
    .then(({ GameApp }) => {
      const app = new GameApp(canvas, ui, { cheats: params.get('cheats') === '1' });
      return app.boot();
    })
    .catch(showFatal);
}
