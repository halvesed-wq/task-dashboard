/**
 * Thin, defensive wrapper around window.localStorage.
 *
 * Every access is wrapped in try/catch because localStorage can throw
 * (private browsing, disabled storage, quota exceeded) and stored values
 * may be corrupted or from an incompatible shape.
 */
export const STORAGE_PREFIX = 'task-dashboard';

export const STORAGE_KEYS = {
  tasks: `${STORAGE_PREFIX}:tasks`,
  tags: `${STORAGE_PREFIX}:tags`,
  taskLists: `${STORAGE_PREFIX}:taskLists`,
};

const getStorage = () => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

/**
 * Read and parse a JSON value.
 * @param {string} key
 * @param {(value: unknown) => boolean} [validate] returns false to reject the stored value
 * @returns {{ found: boolean, value?: unknown }}
 */
export const loadFromStorage = (key, validate) => {
  const storage = getStorage();
  if (!storage) return { found: false };
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { found: false };
    const value = JSON.parse(raw);
    if (validate && !validate(value)) return { found: false };
    return { found: true, value };
  } catch {
    return { found: false };
  }
};

/**
 * Serialize and save a value. Returns false if it could not be saved.
 */
export const saveToStorage = (key, value) => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const removeFromStorage = (key) => {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
};
