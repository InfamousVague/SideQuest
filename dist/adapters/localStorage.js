/**
 * A storage adapter that uses the browser's localStorage API.
 *
 * @remarks
 * This adapter is suitable for web applications running in a browser environment.
 * Data persists across page reloads and browser sessions until explicitly cleared.
 *
 * @example
 * ```typescript
 * import { SideQuest, localStorageAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: localStorageAdapter,
 * });
 * ```
 */
export const localStorageAdapter = {
    /**
     * Retrieves a value from localStorage.
     * @param key - The key to look up
     * @returns The stored value, or null if the key does not exist
     */
    get(key) {
        return Promise.resolve(localStorage.getItem(key));
    },
    /**
     * Stores a value in localStorage.
     * @param key - The key to store under
     * @param value - The value to store
     */
    set(key, value) {
        localStorage.setItem(key, value);
        return Promise.resolve();
    },
    /**
     * Removes a value from localStorage.
     * @param key - The key to remove
     */
    remove(key) {
        localStorage.removeItem(key);
        return Promise.resolve();
    },
};
//# sourceMappingURL=localStorage.js.map