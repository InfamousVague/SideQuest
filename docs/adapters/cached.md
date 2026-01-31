# Cached Adapter

A wrapper adapter that adds an in-memory cache layer for improved performance.

## Overview

- **Type:** Wrapper adapter
- **Wraps:** Any StorageAdapter
- **Use Case:** Reduce latency, decrease load on slow storage backends

## Usage

```typescript
import { SideQuest, createRedisAdapter, createCachedAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createCachedAdapter({
    adapter: createRedisAdapter({ client: redis }),
    ttl: 60000, // Cache for 1 minute
    maxSize: 1000, // Keep max 1000 entries
  }),
});

await quest.ready;
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `adapter` | `StorageAdapter` | *required* | The underlying storage adapter to wrap |
| `ttl` | `number` | `undefined` | Cache TTL in milliseconds (entries never expire if not set) |
| `maxSize` | `number` | `Infinity` | Maximum cache entries (LRU eviction when exceeded) |

## How It Works

The cache uses a **write-through** strategy:

- **Reads:** Check cache first, fetch from storage on miss
- **Writes:** Update both cache and underlying storage immediately
- **Deletes:** Remove from both cache and underlying storage

```
┌─────────┐     ┌─────────┐     ┌─────────────────┐
│  App    │ ──► │  Cache  │ ──► │ Underlying      │
│         │ ◄── │ (memory)│ ◄── │ Storage (Redis) │
└─────────┘     └─────────┘     └─────────────────┘
                    │
                    ▼
             Fast reads on
             cache hit!
```

## TTL (Time-to-Live)

When TTL is specified, cached entries expire and are re-fetched:

```typescript
const cached = createCachedAdapter({
  adapter: storageAdapter,
  ttl: 30000, // 30 seconds
});

await cached.get('key'); // Fetches from storage, caches result
await cached.get('key'); // Returns cached value (fast!)
// ... 30 seconds later ...
await cached.get('key'); // Cache expired, fetches from storage again
```

## LRU Eviction

When `maxSize` is set, the cache evicts least-recently-used entries:

```typescript
const cached = createCachedAdapter({
  adapter: storageAdapter,
  maxSize: 100, // Keep only 100 entries
});

// When the 101st unique key is accessed,
// the least recently used entry is evicted
```

## Managed Cache

For more control, use `createManagedCachedAdapter`:

```typescript
import { createManagedCachedAdapter } from 'sidequest';

const cached = createManagedCachedAdapter({
  adapter: storageAdapter,
  ttl: 60000,
});

// Standard operations
await cached.set('key', 'value');
await cached.get('key');

// Cache management
console.log(cached.cacheSize()); // 1
cached.invalidate('key'); // Force re-fetch on next get
cached.clearCache(); // Clear all cached entries
```

### Additional Methods

| Method | Description |
|--------|-------------|
| `cacheSize()` | Returns the current number of cached entries |
| `invalidate(key)` | Removes a specific key from cache (next get will fetch from storage) |
| `clearCache()` | Clears all entries from cache |

## Use Cases

### Caching Redis Calls

```typescript
const storage = createCachedAdapter({
  adapter: createRedisAdapter({ client: redis }),
  ttl: 60000, // 1 minute cache
});
```

### Reducing API Latency

```typescript
// Custom adapter that calls an API
const apiAdapter: StorageAdapter = {
  async get(key) { /* fetch from API */ },
  async set(key, value) { /* post to API */ },
  async remove(key) { /* delete from API */ },
};

const cached = createCachedAdapter({
  adapter: apiAdapter,
  ttl: 300000, // 5 minute cache
  maxSize: 500,
});
```

## Composing Adapters

```typescript
// Cached + Encrypted + Redis
const storage = createCachedAdapter({
  adapter: createEncryptedAdapter({
    adapter: createRedisAdapter({ client: redis }),
    encryption: myEncryption,
  }),
  ttl: 60000,
});
```
