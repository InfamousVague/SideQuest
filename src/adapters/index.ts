// Core adapters
export { localStorageAdapter } from './localStorage.js';
export { createMemoryAdapter } from './memory.js';
export { createAsyncStorageAdapter } from './asyncStorage.js';
export type { AsyncStorageLike } from './asyncStorage.js';

// IndexedDB adapter
export { createIndexedDBAdapter } from './indexedDB.js';
export type { IndexedDBAdapterOptions } from './indexedDB.js';

// Redis adapter
export { createRedisAdapter } from './redis.js';
export type { RedisLike, RedisAdapterOptions } from './redis.js';

// Wrapper adapters
export { createNamespacedAdapter } from './namespaced.js';
export type { NamespacedAdapterOptions } from './namespaced.js';

export { createCachedAdapter, createManagedCachedAdapter } from './cached.js';
export type { CachedAdapterOptions, CachedStorageAdapter } from './cached.js';

export { createEncryptedAdapter, createBase64Provider } from './encrypted.js';
export type {
  EncryptedAdapterOptions,
  EncryptionProvider,
} from './encrypted.js';
