import type { StorageAdapter } from '../core/types.js';

/**
 * Options for creating a cached adapter.
 */
export interface CachedAdapterOptions {
  /**
   * The underlying storage adapter to wrap.
   */
  adapter: StorageAdapter;

  /**
   * Optional TTL (time-to-live) in milliseconds for cached entries.
   * After this time, entries are considered stale and will be re-fetched.
   * If not set, cache entries never expire.
   */
  ttl?: number;

  /**
   * Maximum number of entries to keep in the cache.
   * When exceeded, the oldest entries are evicted (LRU-style).
   * @default Infinity
   */
  maxSize?: number;
}

interface CacheEntry {
  value: string | null;
  timestamp: number;
}

/**
 * Creates a cached storage adapter wrapper.
 *
 * @remarks
 * This adapter adds an in-memory cache layer on top of another storage adapter.
 * This is useful for:
 * - Reducing latency for frequently accessed data
 * - Decreasing load on slower storage backends (Redis, databases)
 * - Improving performance in read-heavy applications
 *
 * The cache is write-through, meaning writes go to both the cache and the
 * underlying storage immediately. Reads check the cache first and only
 * hit the underlying storage on cache misses.
 *
 * @param options - Configuration options including the base adapter
 * @returns A new StorageAdapter with caching capabilities
 *
 * @example
 * ```typescript
 * import { SideQuest, createRedisAdapter, createCachedAdapter } from 'sidequest';
 *
 * const redis = new Redis();
 * const quest = new SideQuest({
 *   storage: createCachedAdapter({
 *     adapter: createRedisAdapter({ client: redis }),
 *     ttl: 60000, // Cache for 1 minute
 *     maxSize: 1000, // Keep max 1000 entries in memory
 *   }),
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Simple caching without TTL
 * import { SideQuest, localStorageAdapter, createCachedAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: createCachedAdapter({
 *     adapter: localStorageAdapter,
 *   }),
 * });
 * ```
 */
export function createCachedAdapter(options: CachedAdapterOptions): StorageAdapter {
  const { adapter, ttl, maxSize = Infinity } = options;

  /** In-memory cache */
  const cache = new Map<string, CacheEntry>();

  /** Order of key access for LRU eviction */
  const accessOrder: string[] = [];

  /**
   * Updates the access order for LRU tracking.
   */
  function touchKey(key: string): void {
    const index = accessOrder.indexOf(key);
    if (index > -1) {
      accessOrder.splice(index, 1);
    }
    accessOrder.push(key);
  }

  /**
   * Evicts old entries if cache exceeds maxSize.
   */
  function evictIfNeeded(): void {
    while (cache.size > maxSize && accessOrder.length > 0) {
      const oldestKey = accessOrder.shift();
      if (oldestKey) {
        cache.delete(oldestKey);
      }
    }
  }

  /**
   * Checks if a cache entry is still valid.
   */
  function isValid(entry: CacheEntry): boolean {
    if (!ttl) return true;
    return Date.now() - entry.timestamp < ttl;
  }

  return {
    /**
     * Retrieves a value, checking the cache first.
     * @param key - The key to look up
     * @returns The stored value, or null if the key does not exist
     */
    async get(key) {
      // Check cache first
      const cached = cache.get(key);
      if (cached && isValid(cached)) {
        touchKey(key);
        return cached.value;
      }

      // Cache miss or stale - fetch from underlying storage
      const value = await adapter.get(key);

      // Update cache
      cache.set(key, { value, timestamp: Date.now() });
      touchKey(key);
      evictIfNeeded();

      return value;
    },

    /**
     * Stores a value in both cache and underlying storage.
     * @param key - The key to store under
     * @param value - The value to store
     */
    async set(key, value) {
      // Write-through: update both cache and storage
      cache.set(key, { value, timestamp: Date.now() });
      touchKey(key);
      evictIfNeeded();

      await adapter.set(key, value);
    },

    /**
     * Removes a value from both cache and underlying storage.
     * @param key - The key to remove
     */
    async remove(key) {
      // Remove from cache
      cache.delete(key);
      const index = accessOrder.indexOf(key);
      if (index > -1) {
        accessOrder.splice(index, 1);
      }

      // Remove from underlying storage
      await adapter.remove(key);
    },
  };
}

/**
 * Extended cached adapter with cache management methods.
 */
export interface CachedStorageAdapter extends StorageAdapter {
  /**
   * Clears all entries from the cache without affecting underlying storage.
   */
  clearCache(): void;

  /**
   * Returns the current number of entries in the cache.
   */
  cacheSize(): number;

  /**
   * Invalidates a specific key in the cache.
   * The next get() will fetch from underlying storage.
   */
  invalidate(key: string): void;
}

/**
 * Creates a cached adapter with additional cache management methods.
 *
 * @remarks
 * This is similar to `createCachedAdapter` but returns an extended interface
 * with methods to manage the cache directly.
 *
 * @param options - Configuration options including the base adapter
 * @returns A CachedStorageAdapter with cache management capabilities
 *
 * @example
 * ```typescript
 * const cached = createManagedCachedAdapter({
 *   adapter: localStorageAdapter,
 *   ttl: 60000,
 * });
 *
 * // Use normally
 * await cached.set('key', 'value');
 *
 * // Cache management
 * console.log(cached.cacheSize()); // 1
 * cached.invalidate('key'); // Force re-fetch on next get
 * cached.clearCache(); // Clear all cached entries
 * ```
 */
export function createManagedCachedAdapter(
  options: CachedAdapterOptions
): CachedStorageAdapter {
  const { adapter, ttl, maxSize = Infinity } = options;

  const cache = new Map<string, CacheEntry>();
  const accessOrder: string[] = [];

  function touchKey(key: string): void {
    const index = accessOrder.indexOf(key);
    if (index > -1) {
      accessOrder.splice(index, 1);
    }
    accessOrder.push(key);
  }

  function evictIfNeeded(): void {
    while (cache.size > maxSize && accessOrder.length > 0) {
      const oldestKey = accessOrder.shift();
      if (oldestKey) {
        cache.delete(oldestKey);
      }
    }
  }

  function isValid(entry: CacheEntry): boolean {
    if (!ttl) return true;
    return Date.now() - entry.timestamp < ttl;
  }

  return {
    async get(key) {
      const cached = cache.get(key);
      if (cached && isValid(cached)) {
        touchKey(key);
        return cached.value;
      }

      const value = await adapter.get(key);
      cache.set(key, { value, timestamp: Date.now() });
      touchKey(key);
      evictIfNeeded();

      return value;
    },

    async set(key, value) {
      cache.set(key, { value, timestamp: Date.now() });
      touchKey(key);
      evictIfNeeded();
      await adapter.set(key, value);
    },

    async remove(key) {
      cache.delete(key);
      const index = accessOrder.indexOf(key);
      if (index > -1) {
        accessOrder.splice(index, 1);
      }
      await adapter.remove(key);
    },

    clearCache() {
      cache.clear();
      accessOrder.length = 0;
    },

    cacheSize() {
      return cache.size;
    },

    invalidate(key) {
      cache.delete(key);
      const index = accessOrder.indexOf(key);
      if (index > -1) {
        accessOrder.splice(index, 1);
      }
    },
  };
}
