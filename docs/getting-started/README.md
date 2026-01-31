# Getting Started

## Installation

```bash
npm install sidequest
```

## Basic Usage

SideQuest requires a storage adapter to persist achievement data. The library includes a `localStorageAdapter` for web applications, or you can create your own.

### Creating an Instance

```typescript
import { SideQuest, localStorageAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: localStorageAdapter,
});

// Wait for data to load before using
await quest.ready;
```

### Custom Storage Key

By default, SideQuest stores data under the key `"sidequest"`. You can customize this:

```typescript
const quest = new SideQuest({
  storage: localStorageAdapter,
  storageKey: 'my-app-achievements',
});
```

## Creating a Custom Storage Adapter

A storage adapter is any object that implements the `StorageAdapter` interface:

```typescript
import type { StorageAdapter } from 'sidequest';

const myAdapter: StorageAdapter = {
  async get(key: string): Promise<string | null> {
    // Return stored value or null
  },
  async set(key: string, value: string): Promise<void> {
    // Store the value
  },
  async remove(key: string): Promise<void> {
    // Remove the value
  },
};
```

### React Native Example

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter } from 'sidequest';

const asyncStorageAdapter: StorageAdapter = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};

const quest = new SideQuest({
  storage: asyncStorageAdapter,
});
```

### In-Memory Adapter (for testing)

SideQuest includes a `createMemoryAdapter` factory for testing or non-persistent use cases:

```typescript
import { SideQuest, createMemoryAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createMemoryAdapter(),
});
```

## Registering Achievements

Before tracking progress, you need to register achievement definitions:

```typescript
import { SideQuest, localStorageAdapter, AchievementType } from 'sidequest';

const quest = new SideQuest({
  storage: localStorageAdapter,
});

await quest.ready;

// Register a single achievement
quest.register({
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
  points: 10,
});

// Register multiple achievements at once
quest.registerAll([
  {
    type: AchievementType.Incremental,
    id: 'collector',
    name: 'Collector',
    description: 'Collect 100 items',
    trigger: 'item:collected',
    target: 100,
  },
  {
    type: AchievementType.Streak,
    id: 'daily-warrior',
    name: 'Daily Warrior',
    description: 'Log in 7 days in a row',
    trigger: 'daily:login',
    target: 7,
  },
]);
```

## Querying Achievements

```typescript
// Get a specific achievement
const achievement = quest.getAchievement('first-login');
console.log(achievement?.name); // "Welcome!"

// Get all registered achievements
const all = quest.getAllAchievements();
console.log(`${all.length} achievements registered`);
```

## Next Steps

- Learn about [Achievement Types](achievements/) to understand the different types available
- See the [API Reference](api/) for complete method documentation
