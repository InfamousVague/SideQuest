import type { StorageAdapter } from '../core/types.js';

/**
 * Options for creating an IndexedDB adapter.
 */
export interface IndexedDBAdapterOptions {
  /**
   * The name of the IndexedDB database.
   * @default 'sidequest'
   */
  dbName?: string;

  /**
   * The name of the object store within the database.
   * @default 'achievements'
   */
  storeName?: string;

  /**
   * The version of the database schema.
   * Increment this when changing the store structure.
   * @default 1
   */
  version?: number;
}

/**
 * Creates an IndexedDB storage adapter.
 *
 * @remarks
 * This adapter uses the browser's IndexedDB API for storage, which offers
 * several advantages over localStorage:
 * - No practical storage limit (localStorage is typically 5-10MB)
 * - Better performance for large datasets
 * - Supports structured data natively
 * - Asynchronous by design
 *
 * The adapter automatically creates the database and object store if they
 * don't exist.
 *
 * @param options - Configuration options for the adapter
 * @returns A new StorageAdapter instance backed by IndexedDB
 *
 * @example
 * ```typescript
 * import { SideQuest, createIndexedDBAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: createIndexedDBAdapter({
 *     dbName: 'my-app',
 *     storeName: 'achievements',
 *   }),
 * });
 * ```
 */
export function createIndexedDBAdapter(
  options: IndexedDBAdapterOptions = {}
): StorageAdapter {
  const { dbName = 'sidequest', storeName = 'achievements', version = 1 } = options;

  let dbPromise: Promise<IDBDatabase> | null = null;

  /**
   * Opens or creates the IndexedDB database.
   */
  function openDatabase(): Promise<IDBDatabase> {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, version);

      request.onerror = () => {
        reject(new Error(`Failed to open IndexedDB: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName);
        }
      };
    });

    return dbPromise;
  }

  /**
   * Executes a transaction on the object store.
   */
  async function withStore<T>(
    mode: IDBTransactionMode,
    callback: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = callback(store);

      request.onerror = () => {
        reject(new Error(`IndexedDB operation failed: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };
    });
  }

  return {
    /**
     * Retrieves a value from IndexedDB.
     * @param key - The key to look up
     * @returns The stored value, or null if the key does not exist
     */
    async get(key) {
      const result = await withStore<string | undefined>('readonly', (store) => store.get(key));
      return result ?? null;
    },

    /**
     * Stores a value in IndexedDB.
     * @param key - The key to store under
     * @param value - The value to store
     */
    async set(key, value) {
      await withStore('readwrite', (store) => store.put(value, key));
    },

    /**
     * Removes a value from IndexedDB.
     * @param key - The key to remove
     */
    async remove(key) {
      await withStore('readwrite', (store) => store.delete(key));
    },
  };
}
