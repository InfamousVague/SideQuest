# Redis Adapter

A storage adapter for Redis, ideal for server-side applications and distributed systems.

## Overview

- **Environment:** Node.js / Server
- **Persistence:** Configurable (in-memory with optional disk persistence)
- **Use Case:** Server-side apps, shared state across instances

## Usage

```typescript
import Redis from 'ioredis';
import { SideQuest, createRedisAdapter } from 'sidequest';

const redis = new Redis();
const quest = new SideQuest({
  storage: createRedisAdapter({
    client: redis,
    prefix: 'app:achievements:',
    ttl: 86400, // 24 hours
  }),
});

await quest.ready;
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `client` | `RedisLike` | *required* | The Redis client instance |
| `prefix` | `string` | `'sidequest:'` | Prefix for all keys (for namespacing) |
| `ttl` | `number` | `undefined` | Time-to-live in seconds for stored values |

## Compatible Clients

The adapter works with any Redis client that implements the basic interface:

```typescript
interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  del(key: string): Promise<unknown>;
}
```

### ioredis

```typescript
import Redis from 'ioredis';

const redis = new Redis();
// or with options
const redis = new Redis({
  host: 'localhost',
  port: 6379,
  password: 'secret',
});

const quest = new SideQuest({
  storage: createRedisAdapter({ client: redis }),
});
```

### node-redis (v4+)

```typescript
import { createClient } from 'redis';

const client = createClient();
await client.connect();

const quest = new SideQuest({
  storage: createRedisAdapter({ client }),
});
```

## TTL (Time-to-Live)

When TTL is specified, values automatically expire after the given number of seconds:

```typescript
const quest = new SideQuest({
  storage: createRedisAdapter({
    client: redis,
    ttl: 3600, // Expire after 1 hour
  }),
});
```

The adapter uses `SETEX` if available, falling back to `SET ... EX` for compatibility.

## Key Prefixing

Keys are automatically prefixed to avoid collisions in shared Redis instances:

```typescript
const adapter = createRedisAdapter({
  client: redis,
  prefix: 'user:123:achievements:',
});

// adapter.set('state', data)
// Actually stores at: 'user:123:achievements:state'
```

## Use Cases

- **Server-side applications** - Store achievements on the server
- **Distributed systems** - Share achievement state across multiple servers
- **Session-based systems** - Use TTL to auto-expire stale data
- **Microservices** - Centralized achievement storage accessible by multiple services
