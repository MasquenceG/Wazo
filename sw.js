// Wazo — service worker (offline play once installed).
// - App shell (HTML, CSS, JS, icons): cache-first, in a cache named after
//   CACHE_VERSION. Bump CACHE_VERSION at each release: the new worker precaches
//   the shell again and deletes the old caches.
// - assets/manifest.json and assets/sprites/*: network-first (new pixel art shows
//   up without a version bump), cache as fallback offline.
// - Any other same-origin GET is cached on the fly (cache-first).
// All paths are relative to the worker's location (site at the root of
// wazo.masquence.fr, or under /Wazo/ without the custom domain).
// Not registered on localhost or with ?nosw (see src/main.js).

const CACHE_VERSION = 'wazo-v9';
const ASSETS_CACHE = 'wazo-assets';

const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/main.js',
  './src/core/animator.js',
  './src/core/assets.js',
  './src/core/audio.js',
  './src/core/gestures.js',
  './src/core/input.js',
  './src/core/loop.js',
  './src/core/pixels.js',
  './src/core/placeholders/accessories.js',
  './src/core/placeholders/bird.js',
  './src/core/placeholders/common.js',
  './src/core/placeholders/decor-mountain.js',
  './src/core/placeholders/decor-shore.js',
  './src/core/placeholders/decor-window.js',
  './src/core/placeholders/decors.js',
  './src/core/placeholders/garden.js',
  './src/core/placeholders/objects.js',
  './src/core/placeholders/season-kit.js',
  './src/core/placeholders/trinkets.js',
  './src/core/placeholders/ui.js',
  './src/core/placeholders/visitors.js',
  './src/core/prng.js',
  './src/core/raster.js',
  './src/core/renderer.js',
  './src/core/seasonal.js',
  './src/core/storage.js',
  './src/core/wear.js',
  './src/data/colors.js',
  './src/data/decors.js',
  './src/data/events.js',
  './src/data/items.js',
  './src/data/quests.js',
  './src/data/seasons.js',
  './src/data/secrets.js',
  './src/data/sprites.js',
  './src/data/texts.js',
  './src/data/tuning.js',
  './src/data/unlocks.js',
  './src/data/visitors.js',
  './src/data/weekly.js',
  './src/game/actions.js',
  './src/game/ambience.js',
  './src/game/calendar.js',
  './src/game/care.js',
  './src/game/catalog.js',
  './src/game/climate.js',
  './src/game/days.js',
  './src/game/events.js',
  './src/game/friendship.js',
  './src/game/garden.js',
  './src/game/medals.js',
  './src/game/minigame-rules.js',
  './src/game/minigames.js',
  './src/game/mood.js',
  './src/game/needs.js',
  './src/game/onboarding.js',
  './src/game/partner.js',
  './src/game/quests.js',
  './src/game/rewards.js',
  './src/game/rng.js',
  './src/game/save.js',
  './src/game/seasons.js',
  './src/game/shop.js',
  './src/game/state.js',
  './src/game/store.js',
  './src/game/style.js',
  './src/game/text.js',
  './src/game/time.js',
  './src/game/visitors.js',
  './src/game/voice.js',
  './src/game/weekly.js',
  './src/game/welcome.js',
  './src/minigames/index.js',
  './src/minigames/common.js',
  './src/minigames/berries.js',
  './src/minigames/berries-logic.js',
  './src/minigames/echo.js',
  './src/minigames/echo-logic.js',
  './src/minigames/hide.js',
  './src/minigames/hide-logic.js',
  './src/minigames/pairs.js',
  './src/minigames/pairs-logic.js',
  './src/minigames/quiz.js',
  './src/minigames/quiz-logic.js',
  './src/minigames/cozy.js',
  './src/minigames/cozy-logic.js',
  './src/minigames/voyage.js',
  './src/minigames/voyage-logic.js',
  './src/minigames/voyage-art.js',
  './src/scenes/bird-actor.js',
  './src/scenes/clock.js',
  './src/scenes/game-app.js',
  './src/scenes/main-scene.js',
  './src/scenes/partner-life.js',
  './src/scenes/mini-art.js',
  './src/scenes/minigame-scene.js',
  './src/scenes/minigames-registry.js',
  './src/scenes/onboarding-scene.js',
  './src/scenes/particles.js',
  './src/scenes/session.js',
  './src/scenes/title-scene.js',
  './src/scenes/visitor-actor.js',
  './src/scenes/world.js',
  './src/ui/dom.js',
  './src/ui/feedback.js',
  './src/ui/format.js',
  './src/ui/hud.js',
  './src/ui/minigame-ui.js',
  './src/ui/minigame-panel.js',
  './src/ui/onboarding-panels.js',
  './src/ui/panels/care.js',
  './src/ui/panels/carnet.js',
  './src/ui/panels/options.js',
  './src/ui/panels/play.js',
  './src/ui/panels/quests.js',
  './src/ui/panels/shared.js',
  './src/ui/panels/shop.js',
  './src/ui/panels/style.js',
  './src/ui/panels/walk.js',
  './src/ui/photo.js',
  './src/ui/pixel-icons.js',
  './src/ui/platform.js',
  './src/ui/popups.js',
  './src/ui/prefs.js',
  './src/ui/texts-ui.js',
  './src/ui/ui.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // One by one: a missing file (renamed module...) must not abort the install.
    await Promise.all(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_VERSION && k !== ASSETS_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isAsset(url) {
  return url.pathname.endsWith('/assets/manifest.json') || /\/assets\/(sprites|wear)\//.test(url.pathname);
}

async function networkFirst(request) {
  const cache = await caches.open(ASSETS_CACHE);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request, { navigate = false } = {}) {
  const cache = await caches.open(CACHE_VERSION);
  const hit = await cache.match(request, { ignoreSearch: navigate });
  if (hit) return hit;
  if (navigate) {
    const shell = (await cache.match('./index.html')) || (await cache.match('./'));
    if (shell) return shell;
  }
  const response = await fetch(request);
  if (response && response.ok && response.type === 'basic') cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isAsset(url)) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request, { navigate: request.mode === 'navigate' }));
});
