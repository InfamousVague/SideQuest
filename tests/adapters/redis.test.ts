import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRedisAdapter } from '../../src/adapters/redis.js';
import type { RedisLike } from '../../src/adapters/redis.js';

describe('createRedisAdapter', () => {
  let mockRedis: RedisLike;

  beforeEach(() => {
    const store = new Map<string, string>();

    mockRedis = {
      get: vi.fn(async (key: string) => store.get(key) ?? null),
      set: vi.fn(async (key: string, value: string) => {
        store.set(key, value);
        return 'OK';
      }),
      del: vi.fn(async (key: string) => {
        store.delete(key);
        return 1;
      }),
    };
  });

  it('should create a redis adapter', () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should use default prefix', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    await adapter.set('key', 'value');
    expect(mockRedis.set).toHaveBeenCalledWith('sidequest:key', 'value');

    await adapter.get('key');
    expect(mockRedis.get).toHaveBeenCalledWith('sidequest:key');
  });

  it('should use custom prefix', async () => {
    const adapter = createRedisAdapter({
      client: mockRedis,
      prefix: 'game:achievements:',
    });

    await adapter.set('key', 'value');
    expect(mockRedis.set).toHaveBeenCalledWith('game:achievements:key', 'value');
  });

  it('should store and retrieve values', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    await adapter.set('key', 'value');
    const result = await adapter.get('key');

    expect(result).toBe('value');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should remove values', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    await adapter.set('key', 'value');
    await adapter.remove('key');

    expect(mockRedis.del).toHaveBeenCalledWith('sidequest:key');
    expect(await adapter.get('key')).toBeNull();
  });

  it('should use TTL with setex when available', async () => {
    const mockRedisWithSetex = {
      ...mockRedis,
      setex: vi.fn(async () => 'OK'),
    };

    const adapter = createRedisAdapter({
      client: mockRedisWithSetex,
      ttl: 3600,
    });

    await adapter.set('key', 'value');

    expect(mockRedisWithSetex.setex).toHaveBeenCalledWith(
      'sidequest:key',
      3600,
      'value'
    );
  });

  it('should use TTL with EX flag when setex not available', async () => {
    const setSpy = vi.fn(async () => 'OK');
    const mockRedisNoSetex: RedisLike = {
      get: mockRedis.get,
      set: setSpy,
      del: mockRedis.del,
    };

    const adapter = createRedisAdapter({
      client: mockRedisNoSetex,
      ttl: 3600,
    });

    await adapter.set('key', 'value');

    expect(setSpy).toHaveBeenCalledWith('sidequest:key', 'value', 'EX', 3600);
  });

  it('should not use TTL when not specified', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    await adapter.set('key', 'value');

    expect(mockRedis.set).toHaveBeenCalledWith('sidequest:key', 'value');
    expect(mockRedis.set).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      'EX',
      expect.anything()
    );
  });

  it('should handle empty prefix', async () => {
    const adapter = createRedisAdapter({
      client: mockRedis,
      prefix: '',
    });

    await adapter.set('key', 'value');
    expect(mockRedis.set).toHaveBeenCalledWith('key', 'value');
  });

  it('should handle complex values', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    const complexValue = JSON.stringify({
      unlocked: ['a1', 'a2', 'a3'],
      progress: { a4: 50, a5: 100 },
      timestamps: { a1: Date.now() },
    });

    await adapter.set('state', complexValue);
    const result = await adapter.get('state');

    expect(result).toBe(complexValue);
  });

  it('should overwrite existing values', async () => {
    const adapter = createRedisAdapter({ client: mockRedis });

    await adapter.set('key', 'first');
    await adapter.set('key', 'second');

    const result = await adapter.get('key');
    expect(result).toBe('second');
  });
});
