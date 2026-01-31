import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createIndexedDBAdapter } from '../../src/adapters/indexedDB.js';

// Mock IndexedDB for Node.js environment
class MockIDBRequest<T> {
  result: T | undefined;
  error: DOMException | null = null;
  onsuccess: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  _succeed(result: T) {
    this.result = result;
    if (this.onsuccess) {
      this.onsuccess(new Event('success'));
    }
  }

  _fail(error: DOMException) {
    this.error = error;
    if (this.onerror) {
      this.onerror(new Event('error'));
    }
  }
}

class MockIDBObjectStore {
  private data = new Map<string, unknown>();

  get(key: string): MockIDBRequest<unknown> {
    const request = new MockIDBRequest<unknown>();
    setTimeout(() => request._succeed(this.data.get(key)), 0);
    return request;
  }

  put(value: unknown, key: string): MockIDBRequest<string> {
    const request = new MockIDBRequest<string>();
    this.data.set(key, value);
    setTimeout(() => request._succeed(key), 0);
    return request;
  }

  delete(key: string): MockIDBRequest<undefined> {
    const request = new MockIDBRequest<undefined>();
    this.data.delete(key);
    setTimeout(() => request._succeed(undefined), 0);
    return request;
  }
}

class MockIDBTransaction {
  constructor(private store: MockIDBObjectStore) {}

  objectStore(): MockIDBObjectStore {
    return this.store;
  }
}

class MockIDBDatabase {
  objectStoreNames = { contains: () => true };
  private store = new MockIDBObjectStore();

  transaction(): MockIDBTransaction {
    return new MockIDBTransaction(this.store);
  }

  createObjectStore(): MockIDBObjectStore {
    return this.store;
  }
}

class MockIDBOpenDBRequest extends MockIDBRequest<MockIDBDatabase> {
  onupgradeneeded: ((event: IDBVersionChangeEvent) => void) | null = null;
}

describe('createIndexedDBAdapter', () => {
  let mockDB: MockIDBDatabase;
  let openRequest: MockIDBOpenDBRequest;

  beforeEach(() => {
    mockDB = new MockIDBDatabase();
    openRequest = new MockIDBOpenDBRequest();

    // Mock global indexedDB
    const mockIndexedDB = {
      open: vi.fn(() => {
        setTimeout(() => openRequest._succeed(mockDB), 0);
        return openRequest;
      }),
    };

    vi.stubGlobal('indexedDB', mockIndexedDB);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create an indexedDB adapter', () => {
    const adapter = createIndexedDBAdapter();

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should use default options', async () => {
    const adapter = createIndexedDBAdapter();

    // Trigger lazy initialization by calling get
    await adapter.get('key');

    expect(indexedDB.open).toHaveBeenCalledWith('sidequest', 1);
  });

  it('should use custom options', async () => {
    const adapter = createIndexedDBAdapter({
      dbName: 'my-game',
      storeName: 'achievements',
      version: 2,
    });

    // Trigger lazy initialization by calling get
    await adapter.get('key');

    expect(indexedDB.open).toHaveBeenCalledWith('my-game', 2);
  });

  it('should store and retrieve values', async () => {
    const adapter = createIndexedDBAdapter();

    await adapter.set('key', 'value');
    const result = await adapter.get('key');

    expect(result).toBe('value');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createIndexedDBAdapter();

    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should remove values', async () => {
    const adapter = createIndexedDBAdapter();

    await adapter.set('key', 'value');
    await adapter.remove('key');

    const result = await adapter.get('key');
    expect(result).toBeNull();
  });

  it('should overwrite existing values', async () => {
    const adapter = createIndexedDBAdapter();

    await adapter.set('key', 'first');
    await adapter.set('key', 'second');

    const result = await adapter.get('key');
    expect(result).toBe('second');
  });

  it('should handle complex JSON values', async () => {
    const adapter = createIndexedDBAdapter();

    const data = JSON.stringify({
      unlocked: ['a1', 'a2'],
      progress: { a3: 75 },
    });

    await adapter.set('state', data);
    const result = await adapter.get('state');

    expect(result).toBe(data);
  });

  it('should reuse database connection', async () => {
    const adapter = createIndexedDBAdapter();

    // Multiple operations should use same connection
    await adapter.set('key1', 'value1');
    await adapter.set('key2', 'value2');
    await adapter.get('key1');

    // open should only be called once
    expect(indexedDB.open).toHaveBeenCalledTimes(1);
  });

  it('should handle database open errors', async () => {
    const failingRequest = new MockIDBOpenDBRequest();
    vi.mocked(indexedDB.open).mockReturnValue(failingRequest as unknown as IDBOpenDBRequest);

    const adapter = createIndexedDBAdapter();

    // Trigger error
    setTimeout(() => {
      failingRequest.error = new DOMException('Access denied');
      if (failingRequest.onerror) {
        failingRequest.onerror(new Event('error'));
      }
    }, 0);

    await expect(adapter.get('key')).rejects.toThrow('Failed to open IndexedDB');
  });
});
