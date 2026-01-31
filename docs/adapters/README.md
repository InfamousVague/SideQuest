# Storage Adapters

SideQuest uses storage adapters to persist achievement data. The library includes built-in adapters for common use cases, and you can create custom adapters for other storage backends.

## Built-in Adapters

| Adapter | Environment | Persistence |
|---------|-------------|-------------|
| [localStorage](adapters/localstorage.md) | Browser | Persistent |
| [AsyncStorage](adapters/asyncstorage.md) | React Native | Persistent |
| [Memory](adapters/memory.md) | Any | Session only |

## StorageAdapter Interface

All adapters implement the `StorageAdapter` interface:

```typescript
interface StorageAdapter {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
```

## Creating a Custom Adapter

You can create adapters for any storage backend by implementing the interface:

```typescript
import type { StorageAdapter } from 'sidequest';

const myAdapter: StorageAdapter = {
  async get(key) {
    // Return stored value or null
  },
  async set(key, value) {
    // Store the value
  },
  async remove(key) {
    // Remove the value
  },
};
```

See the [Getting Started](getting-started/) guide for more examples including React Native's AsyncStorage.
