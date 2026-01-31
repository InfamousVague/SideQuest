import type { StorageAdapter } from '../core/types.js';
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
export declare const localStorageAdapter: StorageAdapter;
//# sourceMappingURL=localStorage.d.ts.map