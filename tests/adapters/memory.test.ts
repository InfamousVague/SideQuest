import { describe, it, expect } from 'vitest';
import { createMemoryAdapter } from '../../src/adapters/memory.js';

describe('createMemoryAdapter', () => {
  it('should create a new adapter instance', () => {
    const adapter = createMemoryAdapter();

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createMemoryAdapter();

    const result = await adapter.get('missing');

    expect(result).toBeNull();
  });

  it('should store and retrieve values', async () => {
    const adapter = createMemoryAdapter();

    await adapter.set('key', 'value');
    const result = await adapter.get('key');

    expect(result).toBe('value');
  });

  it('should overwrite existing values', async () => {
    const adapter = createMemoryAdapter();

    await adapter.set('key', 'first');
    await adapter.set('key', 'second');
    const result = await adapter.get('key');

    expect(result).toBe('second');
  });

  it('should remove values', async () => {
    const adapter = createMemoryAdapter();

    await adapter.set('key', 'value');
    await adapter.remove('key');
    const result = await adapter.get('key');

    expect(result).toBeNull();
  });

  it('should isolate data between adapter instances', async () => {
    const adapter1 = createMemoryAdapter();
    const adapter2 = createMemoryAdapter();

    await adapter1.set('key', 'value1');
    await adapter2.set('key', 'value2');

    expect(await adapter1.get('key')).toBe('value1');
    expect(await adapter2.get('key')).toBe('value2');
  });
});
