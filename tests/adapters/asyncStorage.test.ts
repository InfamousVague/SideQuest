import { describe, it, expect, beforeEach } from 'vitest';
import {
  createAsyncStorageAdapter,
  type AsyncStorageLike,
} from '../../src/adapters/asyncStorage.js';

function createMockAsyncStorage(): AsyncStorageLike {
  const data = new Map<string, string>();

  return {
    getItem: (key) => Promise.resolve(data.get(key) ?? null),
    setItem: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
    removeItem: (key) => {
      data.delete(key);
      return Promise.resolve();
    },
  };
}

describe('createAsyncStorageAdapter', () => {
  let mockAsyncStorage: AsyncStorageLike;

  beforeEach(() => {
    mockAsyncStorage = createMockAsyncStorage();
  });

  it('should create an adapter from AsyncStorage instance', () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    const result = await adapter.get('missing');

    expect(result).toBeNull();
  });

  it('should store and retrieve values', async () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    await adapter.set('key', 'value');
    const result = await adapter.get('key');

    expect(result).toBe('value');
  });

  it('should overwrite existing values', async () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    await adapter.set('key', 'first');
    await adapter.set('key', 'second');
    const result = await adapter.get('key');

    expect(result).toBe('second');
  });

  it('should remove values', async () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    await adapter.set('key', 'value');
    await adapter.remove('key');
    const result = await adapter.get('key');

    expect(result).toBeNull();
  });

  it('should delegate to the provided AsyncStorage instance', async () => {
    const adapter = createAsyncStorageAdapter(mockAsyncStorage);

    await adapter.set('shared', 'data');

    const directResult = await mockAsyncStorage.getItem('shared');
    expect(directResult).toBe('data');
  });
});
