# localStorage Adapter

A storage adapter that uses the browser's localStorage API.

## Overview

- **Environment:** Browser
- **Persistence:** Data persists across page reloads and browser sessions
- **Storage Limit:** ~5MB (varies by browser)

## Usage

```typescript
import { SideQuest, localStorageAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: localStorageAdapter,
});

await quest.ready;
```

## How It Works

The adapter wraps the browser's native `localStorage` API:

| Method | localStorage Call |
|--------|-------------------|
| `get(key)` | `localStorage.getItem(key)` |
| `set(key, value)` | `localStorage.setItem(key, value)` |
| `remove(key)` | `localStorage.removeItem(key)` |

All methods return Promises for consistency with async storage backends.

## Considerations

- **Browser only:** This adapter requires a browser environment with `localStorage` available
- **Storage limits:** localStorage has a ~5MB limit per origin
- **Synchronous under the hood:** While the adapter returns Promises, localStorage operations are synchronous and may block the main thread for large data
- **No SSR:** Not available during server-side rendering; use the memory adapter as a fallback

## SSR Fallback Example

```typescript
import { SideQuest, localStorageAdapter, createMemoryAdapter } from 'sidequest';

const storage = typeof window !== 'undefined'
  ? localStorageAdapter
  : createMemoryAdapter();

const quest = new SideQuest({ storage });
```
