# Memory Adapter

An in-memory storage adapter for testing and temporary storage.

## Overview

- **Environment:** Any (browser, Node.js, React Native)
- **Persistence:** None - data is lost when the process ends or page reloads
- **Storage Limit:** Available memory

## Usage

```typescript
import { SideQuest, createMemoryAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createMemoryAdapter(),
});

await quest.ready;
```

## How It Works

The adapter uses a JavaScript `Map` to store key-value pairs in memory. Each call to `createMemoryAdapter()` returns a new isolated instance with its own data store.

## Use Cases

### Unit Testing

The memory adapter is ideal for testing because each test can have isolated storage:

```typescript
import { describe, it, expect } from 'vitest';
import { SideQuest, createMemoryAdapter } from 'sidequest';

describe('MyFeature', () => {
  it('should track achievements', async () => {
    const quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;

    // Test with isolated storage
  });
});
```

### SSR Fallback

Use as a fallback when localStorage is unavailable:

```typescript
import { SideQuest, localStorageAdapter, createMemoryAdapter } from 'sidequest';

const storage = typeof window !== 'undefined'
  ? localStorageAdapter
  : createMemoryAdapter();

const quest = new SideQuest({ storage });
```

### Development & Prototyping

Useful when you don't need persistence during development:

```typescript
const quest = new SideQuest({
  storage: createMemoryAdapter(),
});
```

## Instance Isolation

Each call to `createMemoryAdapter()` creates an independent storage instance:

```typescript
const adapter1 = createMemoryAdapter();
const adapter2 = createMemoryAdapter();

await adapter1.set('key', 'value1');
await adapter2.set('key', 'value2');

await adapter1.get('key'); // 'value1'
await adapter2.get('key'); // 'value2'
```
