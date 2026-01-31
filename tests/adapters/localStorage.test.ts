import { describe, it, expect, beforeEach, vi } from 'vitest';
import { localStorageAdapter } from '../../src/adapters/localStorage.js';

describe('localStorageAdapter', () => {
  const mockStorage = new Map<string, string>();

  beforeEach(() => {
    mockStorage.clear();

    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mockStorage.get(key) ?? null,
      setItem: (key: string, value: string) => mockStorage.set(key, value),
      removeItem: (key: string) => mockStorage.delete(key),
    });
  });

  it('should have get, set, and remove methods', () => {
    expect(localStorageAdapter.get).toBeTypeOf('function');
    expect(localStorageAdapter.set).toBeTypeOf('function');
    expect(localStorageAdapter.remove).toBeTypeOf('function');
  });

  it('should return null for non-existent keys', async () => {
    const result = await localStorageAdapter.get('missing');

    expect(result).toBeNull();
  });

  it('should store and retrieve values', async () => {
    await localStorageAdapter.set('key', 'value');
    const result = await localStorageAdapter.get('key');

    expect(result).toBe('value');
  });

  it('should remove values', async () => {
    await localStorageAdapter.set('key', 'value');
    await localStorageAdapter.remove('key');
    const result = await localStorageAdapter.get('key');

    expect(result).toBeNull();
  });
});
