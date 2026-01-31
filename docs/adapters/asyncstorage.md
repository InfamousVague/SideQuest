# AsyncStorage Adapter

A storage adapter for React Native's AsyncStorage.

## Overview

- **Environment:** React Native
- **Persistence:** Data persists across app restarts
- **Storage Limit:** Varies by platform (~6MB on Android, unlimited on iOS)

## Installation

First, install AsyncStorage in your React Native project:

```bash
npm install @react-native-async-storage/async-storage
```

For Expo projects:

```bash
npx expo install @react-native-async-storage/async-storage
```

## Usage

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SideQuest, createAsyncStorageAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createAsyncStorageAdapter(AsyncStorage),
});

await quest.ready;
```

## How It Works

The adapter wraps React Native's AsyncStorage API:

| Method | AsyncStorage Call |
|--------|-------------------|
| `get(key)` | `AsyncStorage.getItem(key)` |
| `set(key, value)` | `AsyncStorage.setItem(key, value)` |
| `remove(key)` | `AsyncStorage.removeItem(key)` |

## Why a Factory Function?

Unlike the `localStorageAdapter`, the AsyncStorage adapter uses a factory function (`createAsyncStorageAdapter`) that accepts the AsyncStorage instance as a parameter. This approach:

- Avoids adding React Native as a dependency to SideQuest
- Works with any AsyncStorage-compatible implementation
- Allows mocking in tests

## TypeScript

The adapter exports an `AsyncStorageLike` interface for typing custom implementations:

```typescript
import type { AsyncStorageLike } from 'sidequest';

const customStorage: AsyncStorageLike = {
  getItem: (key) => /* ... */,
  setItem: (key, value) => /* ... */,
  removeItem: (key) => /* ... */,
};
```

## Testing

Mock AsyncStorage in your tests:

```typescript
import { createAsyncStorageAdapter } from 'sidequest';

const mockStorage = {
  data: new Map<string, string>(),
  getItem(key: string) {
    return Promise.resolve(this.data.get(key) ?? null);
  },
  setItem(key: string, value: string) {
    this.data.set(key, value);
    return Promise.resolve();
  },
  removeItem(key: string) {
    this.data.delete(key);
    return Promise.resolve();
  },
};

const adapter = createAsyncStorageAdapter(mockStorage);
```

## Considerations

- **Async operations:** All AsyncStorage operations are truly asynchronous
- **String only:** Values are stored as strings; SideQuest handles serialization
- **Platform limits:** Android has a default 6MB limit; iOS has no practical limit
