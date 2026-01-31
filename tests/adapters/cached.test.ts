import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createCachedAdapter,
  createManagedCachedAdapter,
} from '../../src/adapters/cached.js';
import { createMemoryAdapter } from '../../src/adapters/memory.js';

describe('createCachedAdapter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create a cached adapter', () => {
    const adapter = createCachedAdapter({
      adapter: createMemoryAdapter(),
    });

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should cache values on get', async () => {
    const baseAdapter = createMemoryAdapter();
    await baseAdapter.set('key', 'value');
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({ adapter: baseAdapter });

    // First get - cache miss
    const result1 = await adapter.get('key');
    expect(result1).toBe('value');
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Second get - cache hit
    const result2 = await adapter.get('key');
    expect(result2).toBe('value');
    expect(getSpy).toHaveBeenCalledTimes(1); // Still 1, served from cache
  });

  it('should cache values on set', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({ adapter: baseAdapter });

    await adapter.set('key', 'value');

    // Should serve from cache without hitting base adapter
    const result = await adapter.get('key');
    expect(result).toBe('value');
    expect(getSpy).not.toHaveBeenCalled();
  });

  it('should write through to underlying adapter', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createCachedAdapter({ adapter: baseAdapter });

    await adapter.set('key', 'value');

    expect(setSpy).toHaveBeenCalledWith('key', 'value');
    expect(await baseAdapter.get('key')).toBe('value');
  });

  it('should invalidate cache on remove', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({ adapter: baseAdapter });

    await adapter.set('key', 'value');
    await adapter.remove('key');

    // Should hit base adapter since cache was invalidated
    const result = await adapter.get('key');
    expect(result).toBeNull();
    expect(getSpy).toHaveBeenCalled();
  });

  it('should respect TTL', async () => {
    const baseAdapter = createMemoryAdapter();
    await baseAdapter.set('key', 'value');
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({
      adapter: baseAdapter,
      ttl: 1000,
    });

    // First get - cache miss
    await adapter.get('key');
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Second get within TTL - cache hit
    vi.advanceTimersByTime(500);
    await adapter.get('key');
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Third get after TTL - cache miss (stale)
    vi.advanceTimersByTime(600);
    await adapter.get('key');
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('should respect maxSize with LRU eviction', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({
      adapter: baseAdapter,
      maxSize: 2,
    });

    // Fill cache
    await adapter.set('key1', 'value1');
    await adapter.set('key2', 'value2');

    // Both should be cached
    await adapter.get('key1');
    await adapter.get('key2');
    expect(getSpy).not.toHaveBeenCalled();

    // Add third item, should evict oldest (key1)
    await adapter.set('key3', 'value3');

    // key1 should require fetch from base adapter
    await baseAdapter.set('key1', 'value1'); // Ensure it's in base
    getSpy.mockClear();
    await adapter.get('key1');
    expect(getSpy).toHaveBeenCalledWith('key1');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createCachedAdapter({
      adapter: createMemoryAdapter(),
    });

    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should cache null values', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createCachedAdapter({ adapter: baseAdapter });

    // First get - cache miss, stores null
    await adapter.get('missing');
    expect(getSpy).toHaveBeenCalledTimes(1);

    // Second get - cache hit (null is cached)
    await adapter.get('missing');
    expect(getSpy).toHaveBeenCalledTimes(1);
  });
});

describe('createManagedCachedAdapter', () => {
  it('should provide cache management methods', () => {
    const adapter = createManagedCachedAdapter({
      adapter: createMemoryAdapter(),
    });

    expect(adapter.clearCache).toBeTypeOf('function');
    expect(adapter.cacheSize).toBeTypeOf('function');
    expect(adapter.invalidate).toBeTypeOf('function');
  });

  it('should report cache size', async () => {
    const adapter = createManagedCachedAdapter({
      adapter: createMemoryAdapter(),
    });

    expect(adapter.cacheSize()).toBe(0);

    await adapter.set('key1', 'value1');
    expect(adapter.cacheSize()).toBe(1);

    await adapter.set('key2', 'value2');
    expect(adapter.cacheSize()).toBe(2);
  });

  it('should clear cache', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createManagedCachedAdapter({ adapter: baseAdapter });

    await adapter.set('key', 'value');
    expect(adapter.cacheSize()).toBe(1);

    adapter.clearCache();
    expect(adapter.cacheSize()).toBe(0);

    // Should fetch from base adapter after clear
    await adapter.get('key');
    expect(getSpy).toHaveBeenCalled();
  });

  it('should invalidate specific keys', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createManagedCachedAdapter({ adapter: baseAdapter });

    await adapter.set('key1', 'value1');
    await adapter.set('key2', 'value2');

    adapter.invalidate('key1');

    // key1 should fetch from base
    await adapter.get('key1');
    expect(getSpy).toHaveBeenCalledWith('key1');

    // key2 should still be cached
    getSpy.mockClear();
    await adapter.get('key2');
    expect(getSpy).not.toHaveBeenCalled();
  });
});
