import { describe, it, expect, vi, afterEach } from 'vitest';
import { loadFromStorage, saveToStorage, removeFromStorage } from './storage';

describe('storage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves and loads JSON values', () => {
    expect(saveToStorage('k', [{ id: 1 }])).toBe(true);
    expect(loadFromStorage('k')).toEqual({ found: true, value: [{ id: 1 }] });
  });

  it('reports not found for missing keys', () => {
    expect(loadFromStorage('missing')).toEqual({ found: false });
  });

  it('ignores corrupted JSON', () => {
    window.localStorage.setItem('k', '{not json');
    expect(loadFromStorage('k')).toEqual({ found: false });
  });

  it('rejects values that fail validation', () => {
    saveToStorage('k', { not: 'an array' });
    expect(loadFromStorage('k', Array.isArray)).toEqual({ found: false });
  });

  it('removes values', () => {
    saveToStorage('k', 1);
    removeFromStorage('k');
    expect(window.localStorage.getItem('k')).toBeNull();
  });

  it('does not throw when localStorage throws (quota / private mode)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(saveToStorage('k', 1)).toBe(false);
    expect(loadFromStorage('k')).toEqual({ found: false });
  });
});
