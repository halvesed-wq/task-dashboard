import { useState, useEffect } from 'react';
import { loadFromStorage, saveToStorage } from '../utils/storage';

/**
 * useState that is initialized from localStorage (when a valid value exists)
 * and written back to localStorage whenever it changes.
 *
 * @param {string} key localStorage key
 * @param {() => any} getDefault returns the initial value when nothing valid is stored
 * @param {{ validate?: (v: unknown) => boolean, normalize?: (v: any) => any }} [options]
 */
export const usePersistentState = (key, getDefault, options = {}) => {
  const { validate, normalize } = options;

  const [state, setState] = useState(() => {
    const { found, value } = loadFromStorage(key, validate);
    if (!found) return getDefault();
    return normalize ? normalize(value) : value;
  });

  useEffect(() => {
    saveToStorage(key, state);
  }, [key, state]);

  return [state, setState];
};
