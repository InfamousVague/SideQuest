import type { StorageAdapter } from '../core/types.js';
/**
 * Interface matching React Native's AsyncStorage API.
 * This allows the adapter to work without directly depending on the package.
 */
export interface AsyncStorageLike {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
}
/**
 * Creates a storage adapter for React Native's AsyncStorage.
 *
 * @remarks
 * This adapter wraps React Native's AsyncStorage API for use with SideQuest.
 * You must install `@react-native-async-storage/async-storage` separately
 * in your React Native project.
 *
 * @param asyncStorage - The AsyncStorage instance from React Native
 * @returns A StorageAdapter that persists data using AsyncStorage
 *
 * @example
 * ```typescript
 * import AsyncStorage from '@react-native-async-storage/async-storage';
 * import { SideQuest, createAsyncStorageAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: createAsyncStorageAdapter(AsyncStorage),
 * });
 * ```
 */
export declare function createAsyncStorageAdapter(asyncStorage: AsyncStorageLike): StorageAdapter;
//# sourceMappingURL=asyncStorage.d.ts.map