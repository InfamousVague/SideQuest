import type { StorageAdapter } from '../core/types.js';

/**
 * Interface for Redis-like clients.
 *
 * @remarks
 * This interface is compatible with popular Redis clients like:
 * - ioredis
 * - redis (node-redis v4+)
 * - Any client that implements these basic methods
 */
export interface RedisLike {
  /**
   * Get the value of a key.
   */
  get(key: string): Promise<string | null>;

  /**
   * Set the value of a key.
   */
  set(key: string, value: string): Promise<unknown>;

  /**
   * Delete a key.
   */
  del(key: string): Promise<unknown>;
}

/**
 * Options for creating a Redis adapter.
 */
export interface RedisAdapterOptions {
  /**
   * The Redis client instance.
   */
  client: RedisLike;

  /**
   * Optional prefix for all keys.
   * Useful for namespacing in shared Redis instances.
   * @default 'sidequest:'
   */
  prefix?: string;

  /**
   * Optional TTL (time-to-live) in seconds for stored values.
   * If not set, values persist indefinitely.
   */
  ttl?: number;
}

/**
 * Extended Redis interface for clients that support TTL.
 */
interface RedisWithTTL extends RedisLike {
  set(key: string, value: string, mode?: string, duration?: number): Promise<unknown>;
  setex?(key: string, seconds: number, value: string): Promise<unknown>;
}

/**
 * Creates a Redis storage adapter.
 *
 * @remarks
 * This adapter stores achievement data in a Redis database, making it ideal for:
 * - Server-side applications
 * - Shared state across multiple server instances
 * - High-performance, low-latency storage
 * - Distributed systems
 *
 * The adapter is designed to work with any Redis client that implements
 * the basic get/set/del interface, including ioredis and node-redis.
 *
 * @param options - Configuration options including the Redis client
 * @returns A new StorageAdapter instance backed by Redis
 *
 * @example
 * ```typescript
 * import Redis from 'ioredis';
 * import { SideQuest, createRedisAdapter } from 'sidequest';
 *
 * const redis = new Redis();
 * const quest = new SideQuest({
 *   storage: createRedisAdapter({
 *     client: redis,
 *     prefix: 'app:achievements:',
 *     ttl: 86400, // 24 hours
 *   }),
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With node-redis v4+
 * import { createClient } from 'redis';
 * import { SideQuest, createRedisAdapter } from 'sidequest';
 *
 * const client = createClient();
 * await client.connect();
 *
 * const quest = new SideQuest({
 *   storage: createRedisAdapter({ client }),
 * });
 * ```
 */
export function createRedisAdapter(options: RedisAdapterOptions): StorageAdapter {
  const { client, prefix = 'sidequest:', ttl } = options;

  /**
   * Constructs the full Redis key with prefix.
   */
  function getKey(key: string): string {
    return `${prefix}${key}`;
  }

  return {
    /**
     * Retrieves a value from Redis.
     * @param key - The key to look up
     * @returns The stored value, or null if the key does not exist
     */
    async get(key) {
      const result = await client.get(getKey(key));
      return result;
    },

    /**
     * Stores a value in Redis.
     * @param key - The key to store under
     * @param value - The value to store
     */
    async set(key, value) {
      const fullKey = getKey(key);

      if (ttl) {
        const redisClient = client as RedisWithTTL;
        // Try setex first (ioredis style), fall back to set with EX
        if (redisClient.setex) {
          await redisClient.setex(fullKey, ttl, value);
        } else {
          await redisClient.set(fullKey, value, 'EX', ttl);
        }
      } else {
        await client.set(fullKey, value);
      }
    },

    /**
     * Removes a value from Redis.
     * @param key - The key to remove
     */
    async remove(key) {
      await client.del(getKey(key));
    },
  };
}
