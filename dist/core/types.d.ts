/**
 * Interface for storage adapters used by SideQuest.
 *
 * @remarks
 * Implement this interface to create custom storage backends.
 * All methods return Promises to support both synchronous (localStorage)
 * and asynchronous (AsyncStorage, IndexedDB) storage mechanisms.
 *
 * @example
 * ```typescript
 * const myAdapter: StorageAdapter = {
 *   get: (key) => Promise.resolve(myStore.get(key)),
 *   set: (key, value) => Promise.resolve(myStore.set(key, value)),
 *   remove: (key) => Promise.resolve(myStore.delete(key)),
 * };
 * ```
 */
export interface StorageAdapter {
    /**
     * Retrieves a value from storage.
     * @param key - The key to look up
     * @returns The stored value, or null if the key does not exist
     */
    get(key: string): Promise<string | null>;
    /**
     * Stores a value in storage.
     * @param key - The key to store under
     * @param value - The value to store
     */
    set(key: string, value: string): Promise<void>;
    /**
     * Removes a value from storage.
     * @param key - The key to remove
     */
    remove(key: string): Promise<void>;
}
//# sourceMappingURL=types.d.ts.map