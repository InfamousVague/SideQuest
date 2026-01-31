# IndexedDB Adapter

A storage adapter that uses the browser's IndexedDB API for larger storage needs.

## Overview

- **Environment:** Browser
- **Persistence:** Data persists across page reloads and browser sessions
- **Storage Limit:** No practical limit (gigabytes available)

## Usage

```typescript
import { SideQuest, createIndexedDBAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createIndexedDBAdapter({
    dbName: 'my-app',
    storeName: 'achievements',
  }),
});

await quest.ready;
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `dbName` | `string` | `'sidequest'` | The name of the IndexedDB database |
| `storeName` | `string` | `'achievements'` | The object store name within the database |
| `version` | `number` | `1` | Database schema version (increment when changing structure) |

## How It Works

The adapter wraps the browser's native IndexedDB API:

| Method | IndexedDB Operation |
|--------|---------------------|
| `get(key)` | Transaction with `store.get(key)` |
| `set(key, value)` | Transaction with `store.put(value, key)` |
| `remove(key)` | Transaction with `store.delete(key)` |

The database connection is lazily initialized on first use and reused for subsequent operations.

## Why Use IndexedDB?

IndexedDB offers several advantages over localStorage:

- **No practical storage limit** - localStorage is typically 5-10MB per origin
- **Better performance** - Asynchronous by design, won't block the main thread
- **Structured data** - Supports storing objects natively (though this adapter uses strings for consistency)
- **Transactional** - Operations are atomic and consistent

## Considerations

- **Browser only:** Requires a browser environment with IndexedDB available
- **Async operations:** All operations are truly asynchronous
- **No SSR:** Not available during server-side rendering

## SSR Fallback Example

```typescript
import { SideQuest, createIndexedDBAdapter, createMemoryAdapter } from 'sidequest';

const storage = typeof indexedDB !== 'undefined'
  ? createIndexedDBAdapter()
  : createMemoryAdapter();

const quest = new SideQuest({ storage });
```

## Multiple Databases Example

```typescript
// Separate databases for different features
const achievementsQuest = new SideQuest({
  storage: createIndexedDBAdapter({
    dbName: 'app-achievements',
    storeName: 'unlocked',
  }),
});

const statsQuest = new SideQuest({
  storage: createIndexedDBAdapter({
    dbName: 'app-stats',
    storeName: 'progress',
  }),
});
```
