import { describe, it, expect, vi } from 'vitest';
import { createNamespacedAdapter } from '../../src/adapters/namespaced.js';
import { createMemoryAdapter } from '../../src/adapters/memory.js';

describe('createNamespacedAdapter', () => {
  it('should create a namespaced adapter', () => {
    const adapter = createNamespacedAdapter({
      adapter: createMemoryAdapter(),
      namespace: 'test',
    });

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should prefix keys with namespace', async () => {
    const baseAdapter = createMemoryAdapter();
    const getSpy = vi.spyOn(baseAdapter, 'get');
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'user123',
    });

    await adapter.set('key', 'value');
    expect(setSpy).toHaveBeenCalledWith('user123:key', 'value');

    await adapter.get('key');
    expect(getSpy).toHaveBeenCalledWith('user123:key');
  });

  it('should use custom separator', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'user123',
      separator: '/',
    });

    await adapter.set('key', 'value');
    expect(setSpy).toHaveBeenCalledWith('user123/key', 'value');
  });

  it('should isolate data between namespaces', async () => {
    const baseAdapter = createMemoryAdapter();

    const adapter1 = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'user1',
    });

    const adapter2 = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'user2',
    });

    await adapter1.set('key', 'value1');
    await adapter2.set('key', 'value2');

    expect(await adapter1.get('key')).toBe('value1');
    expect(await adapter2.get('key')).toBe('value2');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createNamespacedAdapter({
      adapter: createMemoryAdapter(),
      namespace: 'test',
    });

    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should remove values with namespaced key', async () => {
    const baseAdapter = createMemoryAdapter();
    const removeSpy = vi.spyOn(baseAdapter, 'remove');

    const adapter = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'test',
    });

    await adapter.set('key', 'value');
    await adapter.remove('key');

    expect(removeSpy).toHaveBeenCalledWith('test:key');
    expect(await adapter.get('key')).toBeNull();
  });

  it('should work with empty namespace', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: '',
    });

    await adapter.set('key', 'value');
    expect(setSpy).toHaveBeenCalledWith(':key', 'value');
  });

  it('should handle complex namespace strings', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createNamespacedAdapter({
      adapter: baseAdapter,
      namespace: 'app:v2:users:123',
      separator: '::',
    });

    await adapter.set('achievements', 'data');
    expect(setSpy).toHaveBeenCalledWith('app:v2:users:123::achievements', 'data');
  });
});
