// Wazo — dynamic access to the mini-games registry (src/minigames/index.js,
// delivered by the Dev Mini-jeux). Missing registry or missing game -> {} / null:
// the Play panel shows the game greyed out ("Bientôt").

let cache = null;
let pending = null;

/** @returns {Promise<Record<string, object>>} id -> module ({ id, create(host) }) */
export function loadMinigames() {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = import('../minigames/index.js')
      .then((m) => {
        const reg = m.MINIGAMES || (m.default && m.default.MINIGAMES) || m.default || {};
        const out = {};
        for (const [id, mod] of Object.entries(reg)) {
          const game = mod && mod.default ? mod.default : mod;
          if (game && typeof game.create === 'function') out[id] = game;
        }
        cache = out;
        return out;
      })
      .catch(() => {
        pending = null; // retry later (the registry may arrive with an update)
        return {};
      });
  }
  return pending;
}

/** Synchronous view of the registry once loaded ({} before). */
export function minigamesLoaded() {
  return cache || {};
}
