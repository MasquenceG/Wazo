/**
 * localStorage access for the save (key 'wazo.save'). Never throws: private
 * browsing or a full quota returns null / false.
 */
export const SAVE_KEY = 'wazo.save';

function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/** @returns {string|null} the saved JSON text, or null */
export function readSave(key = SAVE_KEY) {
  try {
    const s = store();
    return s ? s.getItem(key) : null;
  } catch {
    return null;
  }
}

/** @returns {boolean} true if written */
export function writeSave(text, key = SAVE_KEY) {
  try {
    const s = store();
    if (!s) return false;
    s.setItem(key, text);
    return true;
  } catch (err) {
    console.warn('[storage] sauvegarde impossible', err);
    return false;
  }
}

/** @returns {boolean} true if removed */
export function clearSave(key = SAVE_KEY) {
  try {
    const s = store();
    if (!s) return false;
    s.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** Asks the browser not to evict the storage. @returns {Promise<boolean>} */
export async function requestPersist() {
  try {
    const st = globalThis.navigator && navigator.storage;
    if (!st || !st.persist) return false;
    if (st.persisted && (await st.persisted())) return true;
    return await st.persist();
  } catch {
    return false;
  }
}
