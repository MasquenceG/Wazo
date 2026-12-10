// Wazo — UI-only preferences kept apart from the game save (localStorage
// 'wazo.ui'): "new" badges of the bottom bar, tips already shown.

const KEY = 'wazo.ui';

function read() {
  try {
    const raw = globalThis.localStorage && localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

function write(v) {
  try {
    if (globalThis.localStorage) localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode / quota: badges just won't persist */
  }
}

export function createPrefs() {
  const data = { badges: {}, tips: {}, ...read() };
  data.badges = data.badges || {};
  data.tips = data.tips || {};
  return {
    get badges() {
      return data.badges;
    },
    setBadge(name, on = true) {
      if (!!data.badges[name] === on) return;
      if (on) data.badges[name] = true;
      else delete data.badges[name];
      write(data);
    },
    tip(name) {
      return !!data.tips[name];
    },
    setTip(name) {
      data.tips[name] = true;
      write(data);
    },
    reset() {
      data.badges = {};
      data.tips = {};
      write(data);
    },
  };
}
