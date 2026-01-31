import type { StorageAdapter } from '../core/types.js';

/**
 * Options for creating a namespaced adapter.
 */
export interface NamespacedAdapterOptions {
  /**
   * The underlying storage adapter to wrap.
   */
  adapter: StorageAdapter;

  /**
   * The namespace prefix to add to all keys.
   * A separator will be added automatically.
   */
  namespace: string;

  /**
   * The separator between namespace and key.
   * @default ':'
   */
  separator?: string;
}

/**
 * Creates a namespaced storage adapter wrapper.
 *
 * @remarks
 * This adapter wraps another storage adapter and prefixes all keys with a
 * namespace. This is useful for:
 * - Multi-user applications (namespace by user ID)
 * - Multi-tenant systems (namespace by tenant)
 * - Multiple saves or profiles
 * - Isolating test data from production data
 *
 * The namespace is prepended to every key, ensuring complete isolation
 * between different namespaces even when using the same underlying storage.
 *
 * @param options - Configuration options including the base adapter and namespace
 * @returns A new StorageAdapter that namespaces all operations
 *
 * @example
 * ```typescript
 * import { SideQuest, localStorageAdapter, createNamespacedAdapter } from 'sidequest';
 *
 * // Create a user-specific achievement store
 * const userId = 'user-123';
 * const quest = new SideQuest({
 *   storage: createNamespacedAdapter({
 *     adapter: localStorageAdapter,
 *     namespace: userId,
 *   }),
 * });
 * // Keys will be stored as 'user-123:sidequest_state', etc.
 * ```
 *
 * @example
 * ```typescript
 * // Multiple profiles
 * function createProfileStorage(profileName: string) {
 *   return createNamespacedAdapter({
 *     adapter: localStorageAdapter,
 *     namespace: `profile:${profileName}`,
 *     separator: '/',
 *   });
 * }
 *
 * const profile1Quest = new SideQuest({ storage: createProfileStorage('slot1') });
 * const profile2Quest = new SideQuest({ storage: createProfileStorage('slot2') });
 * ```
 */
export function createNamespacedAdapter(
  options: NamespacedAdapterOptions
): StorageAdapter {
  const { adapter, namespace, separator = ':' } = options;

  /**
   * Constructs the full key with namespace prefix.
   */
  function getKey(key: string): string {
    return `${namespace}${separator}${key}`;
  }

  return {
    /**
     * Retrieves a value from the underlying adapter using the namespaced key.
     * @param key - The key to look up (will be prefixed with namespace)
     * @returns The stored value, or null if the key does not exist
     */
    get(key) {
      return adapter.get(getKey(key));
    },

    /**
     * Stores a value in the underlying adapter using the namespaced key.
     * @param key - The key to store under (will be prefixed with namespace)
     * @param value - The value to store
     */
    set(key, value) {
      return adapter.set(getKey(key), value);
    },

    /**
     * Removes a value from the underlying adapter using the namespaced key.
     * @param key - The key to remove (will be prefixed with namespace)
     */
    remove(key) {
      return adapter.remove(getKey(key));
    },
  };
}
