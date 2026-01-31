import type { StorageAdapter } from '../core/types.js';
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
export declare function createMemoryAdapter(): StorageAdapter;
//# sourceMappingURL=memory.d.ts.map