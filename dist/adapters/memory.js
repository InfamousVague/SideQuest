/**
 * Creates an in-memory storage adapter.
 *
 * @remarks
 * This adapter stores data in memory and does not persist across page reloads.
 * Each call to `createMemoryAdapter` returns a new isolated instance with its
 * own data store, making it ideal for testing or temporary storage scenarios.
 *
 * @returns A new StorageAdapter instance backed by an in-memory Map
 *
 * @example
 * ```typescript
 * import { SideQuest, createMemoryAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: createMemoryAdapter(),
 * });
 * ```
 */
export function createMemoryAdapter() {
    /** Internal data store for this adapter instance */
    const data = new Map();
    return {
        /**
         * Retrieves a value from the in-memory store.
         * @param key - The key to look up
         * @returns The stored value, or null if the key does not exist
         */
        get(key) {
            return Promise.resolve(data.get(key) ?? null);
        },
        /**
         * Stores a value in the in-memory store.
         * @param key - The key to store under
         * @param value - The value to store
         */
        set(key, value) {
            data.set(key, value);
            return Promise.resolve();
        },
        /**
         * Removes a value from the in-memory store.
         * @param key - The key to remove
         */
        remove(key) {
            data.delete(key);
            return Promise.resolve();
        },
    };
}
//# sourceMappingURL=memory.js.map