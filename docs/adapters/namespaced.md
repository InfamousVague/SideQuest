# Namespaced Adapter

A wrapper adapter that prefixes all keys with a namespace for isolation.

## Overview

- **Type:** Wrapper adapter
- **Wraps:** Any StorageAdapter
- **Use Case:** Multi-user apps, multiple profiles, tenant isolation

## Usage

```typescript
import { SideQuest, localStorageAdapter, createNamespacedAdapter } from 'sidequest';

const userId = 'user-123';
const quest = new SideQuest({
  storage: createNamespacedAdapter({
    adapter: localStorageAdapter,
    namespace: userId,
  }),
});

await quest.ready;
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `adapter` | `StorageAdapter` | *required* | The underlying storage adapter to wrap |
| `namespace` | `string` | *required* | The namespace prefix for all keys |
| `separator` | `string` | `':'` | Separator between namespace and key |

## How It Works

The adapter prepends the namespace to every key operation:

```typescript
const adapter = createNamespacedAdapter({
  adapter: localStorageAdapter,
  namespace: 'player1',
  separator: '/',
});

// These operations:
await adapter.set('state', data);
await adapter.get('state');
await adapter.remove('state');

// Become:
localStorage.setItem('player1/state', data);
localStorage.getItem('player1/state');
localStorage.removeItem('player1/state');
```

## Use Cases

### Multi-User Applications

```typescript
function createUserStorage(userId: string) {
  return createNamespacedAdapter({
    adapter: localStorageAdapter,
    namespace: `user:${userId}`,
  });
}

// Each user gets isolated achievement storage
const user1Quest = new SideQuest({ storage: createUserStorage('alice') });
const user2Quest = new SideQuest({ storage: createUserStorage('bob') });
```

### Multiple Profiles

```typescript
function createProfileStorage(slot: number) {
  return createNamespacedAdapter({
    adapter: localStorageAdapter,
    namespace: `save-slot-${slot}`,
  });
}

const profile1 = new SideQuest({ storage: createProfileStorage(1) });
const profile2 = new SideQuest({ storage: createProfileStorage(2) });
const profile3 = new SideQuest({ storage: createProfileStorage(3) });
```

### Multi-Tenant Systems

```typescript
function createTenantStorage(tenantId: string) {
  return createNamespacedAdapter({
    adapter: createRedisAdapter({ client: redis }),
    namespace: `tenant:${tenantId}`,
  });
}
```

### Environment Isolation

```typescript
const namespace = process.env.NODE_ENV === 'test' ? 'test' : 'prod';

const quest = new SideQuest({
  storage: createNamespacedAdapter({
    adapter: localStorageAdapter,
    namespace,
  }),
});
```

## Composing with Other Adapters

The namespaced adapter can wrap any storage adapter:

```typescript
// Namespaced + Cached + Redis
const storage = createNamespacedAdapter({
  adapter: createCachedAdapter({
    adapter: createRedisAdapter({ client: redis }),
    ttl: 60000,
  }),
  namespace: userId,
});
```
