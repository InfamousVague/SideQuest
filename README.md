# SideQuest

A flexible, storage-agnostic achievement system for applications. Track user progress, unlock achievements, and drive engagement through gamification.

## Features

- **5 Achievement Types** - Trigger, Incremental, Timed, Streak, and Tiered
- **Quest System** - Multi-step progressions with sequential unlocking
- **Storage Agnostic** - Works with localStorage, IndexedDB, Redis, or any custom backend
- **Automatic Processing** - Emit events and let SideQuest handle progress tracking
- **Framework Integrations** - React, Vue, Svelte, and Solid.js support
- **Prerequisites** - Chain achievements together with unlock requirements
- **TypeScript First** - Full type safety with discriminated unions
- **Lightweight** - Zero runtime dependencies

## Installation

```bash
npm install sidequest
```

## Quick Start

```typescript
import { SideQuest, AchievementType, localStorageAdapter } from 'sidequest';

// Create instance with storage
const quest = new SideQuest({
  storage: localStorageAdapter,
});

// Wait for storage to load
await quest.ready;

// Register achievements
quest.register({
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
});

quest.register({
  type: AchievementType.Incremental,
  id: 'collector',
  name: 'Collector',
  description: 'Collect 100 items',
  trigger: 'item:collect',
  target: 100,
});

// Emit events - achievements process automatically
await quest.emit('user:login');     // Unlocks "Welcome!"
await quest.emit('item:collect');   // Progress: 1/100

// Listen for unlocks
quest.on('unlock', ({ achievement, record }) => {
  console.log(`Unlocked: ${achievement.name}`);
});
```

## Achievement Types

### Trigger

Unlocks immediately when the trigger fires.

```typescript
{
  type: AchievementType.Trigger,
  id: 'first-purchase',
  name: 'First Purchase',
  description: 'Make your first purchase',
  trigger: 'purchase:complete',
}
```

### Incremental

Tracks progress toward a target value.

```typescript
{
  type: AchievementType.Incremental,
  id: 'power-user',
  name: 'Power User',
  description: 'Complete 50 tasks',
  trigger: 'task:complete',
  target: 50,
  increment: 1, // optional, defaults to 1
}
```

### Timed

Must be completed within a time limit or before a deadline.

```typescript
// Duration-based: complete within X time of starting
{
  type: AchievementType.Timed,
  id: 'speed-run',
  name: 'Speed Run',
  description: 'Complete 10 levels in 5 minutes',
  trigger: 'level:complete',
  startTrigger: 'session:start',
  target: 10,
  timeLimit: 5 * 60 * 1000, // 5 minutes
}

// Deadline-based: complete before a specific time
{
  type: AchievementType.Timed,
  id: 'holiday-event',
  name: 'Holiday Spirit',
  description: 'Collect 100 items before the event ends',
  trigger: 'item:collect',
  target: 100,
  deadline: new Date('2024-12-31').getTime(),
}
```

### Streak

Tracks consecutive actions within a time window.

```typescript
{
  type: AchievementType.Streak,
  id: 'daily-streak',
  name: 'Dedicated',
  description: 'Log in 7 days in a row',
  trigger: 'user:login',
  target: 7,
  maxInterval: 24 * 60 * 60 * 1000, // 24 hours between actions
}
```

### Tiered

Multiple levels of the same achievement.

```typescript
{
  type: AchievementType.Tiered,
  id: 'contributor',
  name: 'Contributor',
  description: 'Submit contributions',
  trigger: 'contribution:submit',
  tiers: [
    { id: 'bronze', name: 'Bronze Contributor', target: 10 },
    { id: 'silver', name: 'Silver Contributor', target: 50 },
    { id: 'gold', name: 'Gold Contributor', target: 100 },
  ],
}
```

## Storage Adapters

### Built-in Adapters

```typescript
import {
  localStorageAdapter,        // Browser localStorage
  createIndexedDBAdapter,     // Browser IndexedDB (larger storage)
  createMemoryAdapter,        // In-memory (testing/SSR)
  createAsyncStorageAdapter,  // React Native
  createRedisAdapter,         // Server-side Redis
} from 'sidequest';

// localStorage (browser)
const quest = new SideQuest({ storage: localStorageAdapter });

// IndexedDB (browser, larger storage)
const quest = new SideQuest({
  storage: createIndexedDBAdapter({ dbName: 'my-app' }),
});

// Memory (testing or SSR)
const quest = new SideQuest({ storage: createMemoryAdapter() });

// Redis (server)
import Redis from 'ioredis';
const quest = new SideQuest({
  storage: createRedisAdapter({ client: new Redis() }),
});
```

### Wrapper Adapters

Compose adapters for additional functionality:

```typescript
import {
  createCachedAdapter,
  createNamespacedAdapter,
  createEncryptedAdapter,
} from 'sidequest';

// Add caching layer
const cached = createCachedAdapter({
  adapter: createRedisAdapter({ client: redis }),
  ttl: 60000, // 1 minute cache
});

// Namespace by user
const namespaced = createNamespacedAdapter({
  adapter: localStorageAdapter,
  namespace: `user:${userId}`,
});

// Encrypt stored data
const encrypted = createEncryptedAdapter({
  adapter: localStorageAdapter,
  encryption: myEncryptionProvider,
});

// Compose together
const storage = createCachedAdapter({
  adapter: createEncryptedAdapter({
    adapter: createNamespacedAdapter({
      adapter: createRedisAdapter({ client: redis }),
      namespace: userId,
    }),
    encryption: myEncryption,
  }),
  ttl: 60000,
});
```

## Events

```typescript
// Achievement unlocked
quest.on('unlock', ({ achievement, record }) => {
  showNotification(`Unlocked: ${achievement.name}!`);
});

// Progress updated
quest.on('progress', ({ achievement, record, previous }) => {
  console.log(`${achievement.name}: ${record.current}/${achievement.target}`);
});

// One-time listener
quest.once('unlock', handler);

// Remove listener
const unsubscribe = quest.on('unlock', handler);
unsubscribe();
```

## Prerequisites

Chain achievements with unlock requirements:

```typescript
quest.register({
  type: AchievementType.Trigger,
  id: 'completionist',
  name: 'Completionist',
  description: 'Unlock all basic achievements',
  trigger: 'manual',
  prerequisites: {
    achievements: ['first-login', 'first-purchase', 'first-post'],
  },
});

// Or require a count of any achievements
quest.register({
  type: AchievementType.Trigger,
  id: 'collector',
  name: 'Achievement Collector',
  description: 'Unlock 10 achievements',
  trigger: 'manual',
  prerequisites: {
    totalUnlocks: 10,
  },
});
```

## Secret Achievements

Hide achievements until unlocked:

```typescript
quest.register({
  type: AchievementType.Trigger,
  id: 'easter-egg',
  name: '???',
  description: 'Hidden achievement',
  trigger: 'secret:found',
  secret: true, // Hidden until unlocked
});
```

## API Reference

### Core Methods

```typescript
// Registration
quest.register(achievement)           // Register single achievement
quest.registerAll(achievements)       // Register multiple
quest.getAchievement(id)             // Get by ID
quest.getAllAchievements()           // Get all registered
quest.unregister(id)                 // Remove registration

// Trigger Processing
await quest.emit(trigger, payload?)  // Process trigger automatically

// Manual Control
await quest.unlock(id)               // Manually unlock
await quest.lock(id)                 // Re-lock achievement
quest.isUnlocked(id)                 // Check unlock status
quest.getUnlockedAchievements()      // Get all unlocked
quest.getUnlockedCount()             // Count unlocked

// Progress
quest.getProgress(id)                // Get current progress
quest.getProgressRecord(id)          // Get full record with timestamps
await quest.setProgress(id, value)   // Set progress value
await quest.incrementProgress(id, n) // Increment by n
await quest.resetProgress(id)        // Reset to 0
quest.isProgressComplete(id)         // Check if target reached

// Reset
await quest.resetAll()               // Reset all progress and unlocks
```

## React Integration

SideQuest provides a React integration via `sidequest/react`:

```tsx
import { SideQuestProvider, useSideQuest, useAchievement } from 'sidequest/react';
import { localStorageAdapter } from 'sidequest';

// Wrap your app with the provider
function App() {
  return (
    <SideQuestProvider
      storage={localStorageAdapter}
      achievements={myAchievements}
      onUnlock={(achievement) => toast(`Unlocked: ${achievement.name}!`)}
    >
      <MyApp />
    </SideQuestProvider>
  );
}

// Use hooks in components
function AchievementButton() {
  const { emit, isReady } = useSideQuest();

  if (!isReady) return <Loading />;

  return (
    <button onClick={() => emit('button:click')}>
      Click me!
    </button>
  );
}

// Get individual achievement state
function AchievementCard({ id }: { id: string }) {
  const data = useAchievement(id);

  if (!data) return null;

  return (
    <div className={data.isUnlocked ? 'unlocked' : 'locked'}>
      <h3>{data.achievement.name}</h3>
      {data.target && (
        <progress value={data.progress} max={data.target} />
      )}
    </div>
  );
}
```

### Available Hooks

```typescript
// Full context access
const {
  achievements,    // All registered achievements
  unlockedIds,     // Set of unlocked IDs (reactive)
  isReady,         // Provider initialized
  emit,            // Emit triggers
  unlock,          // Manual unlock
  // ... all SideQuest methods
} = useSideQuest();

// Single achievement with state
const { achievement, isUnlocked, progress, target } = useAchievement(id);

// Filtered achievements
const unlocked = useAchievements({ unlocked: true });
const hidden = useAchievements({ hideSecrets: true });

// Just unlock status
const unlockedIds = useUnlocked();

// Just progress
const { current, record } = useProgress(id);
```

## Vue Integration

SideQuest provides Vue 3 composables via `sidequest/vue`:

```vue
<script setup>
import { useSideQuest, useAchievement } from 'sidequest/vue';

const { emit, isReady, achievements } = useSideQuest();
const { achievement, isUnlocked, progress } = useAchievement('my-id');
</script>

<template>
  <div v-if="isReady">
    <button @click="emit('button:click')">Click me!</button>
    <div v-if="achievement" :class="{ unlocked: isUnlocked }">
      {{ achievement.name }}
    </div>
  </div>
</template>
```

### Setup

```typescript
// main.ts - Plugin approach
import { createApp } from 'vue';
import { createSideQuestPlugin } from 'sidequest/vue';
import { localStorageAdapter } from 'sidequest';

const app = createApp(App);
app.use(createSideQuestPlugin({
  storage: localStorageAdapter,
  achievements: myAchievements,
}));
app.mount('#app');

// Or use provideSideQuest in a component
import { provideSideQuest } from 'sidequest/vue';
provideSideQuest({ storage: localStorageAdapter });
```

## Svelte Integration

SideQuest provides Svelte stores via `sidequest/svelte`:

```svelte
<script>
  import { createSideQuestStore } from 'sidequest/svelte';
  import { localStorageAdapter } from 'sidequest';

  const store = createSideQuestStore({
    storage: localStorageAdapter,
    achievements: myAchievements,
  });

  const { isReady, achievements, unlockedIds, emit } = store;
</script>

{#if $isReady}
  <p>{$unlockedIds.size} / {$achievements.length} unlocked</p>
  <button on:click={() => emit('button:click')}>Click me!</button>
{/if}
```

### Derived Stores

```svelte
<script>
  // Get single achievement with reactive state
  const achievement = store.achievement('my-id');

  // Get filtered achievements
  const unlocked = store.filteredAchievements({ unlocked: true });
</script>

{#if $achievement.isUnlocked}
  <span>Unlocked!</span>
{/if}
```

### Context API

```svelte
<!-- App.svelte -->
<script>
  import { setSideQuestContext } from 'sidequest/svelte';
  setSideQuestContext({ storage: localStorageAdapter });
</script>
<slot />

<!-- Child.svelte -->
<script>
  import { getSideQuestContext } from 'sidequest/svelte';
  const { emit, isReady } = getSideQuestContext();
</script>
```

## Solid.js Integration

SideQuest provides Solid.js context and hooks via `sidequest/solid`:

```tsx
import { SideQuestContext, createSideQuestContext, useSideQuest } from 'sidequest/solid';
import { localStorageAdapter } from 'sidequest';

function App(props) {
  const context = createSideQuestContext({
    storage: localStorageAdapter,
    achievements: myAchievements,
  });

  return (
    <SideQuestContext.Provider value={context}>
      {props.children}
    </SideQuestContext.Provider>
  );
}

function MyComponent() {
  const { emit, isReady, achievements } = useSideQuest();

  return (
    <Show when={isReady()}>
      <button onClick={() => emit('button:click')}>
        Click me! ({achievements().length} achievements)
      </button>
    </Show>
  );
}
```

### Available Hooks

```typescript
// Full context
const { emit, isReady, achievements, unlockedIds } = useSideQuest();

// Single achievement (pass accessor for reactivity)
const { achievement, isUnlocked, progress } = useAchievement(() => props.id);

// Filtered achievements
const unlocked = useAchievements({ unlocked: true });

// Progress
const { current, record } = useProgress(() => props.id);
```

## Quest System

Create multi-step progressions with sequential unlocking via `sidequest/quest`:

```typescript
import { SideQuest, AchievementType, localStorageAdapter } from 'sidequest';
import { QuestManager } from 'sidequest/quest';

const sidequest = new SideQuest({ storage: localStorageAdapter });
const questManager = new QuestManager({
  sideQuest: sidequest,
  storage: localStorageAdapter,
});

await questManager.ready;

// Register achievements
sidequest.registerAll([
  {
    type: AchievementType.Incremental,
    id: 'gather-5',
    trigger: 'item:gather',
    target: 5,
  },
  {
    type: AchievementType.Incremental,
    id: 'gather-10',
    trigger: 'item:gather',
    target: 10,
  },
]);

// Register quest with steps
questManager.registerQuest({
  id: 'gathering-quest',
  name: 'The Gatherer',
  description: 'Learn to gather resources',
  steps: [
    {
      id: 'step-1',
      name: 'First Harvest',
      description: 'Gather 5 items',
      achievements: [{ achievementId: 'gather-5' }],
    },
    {
      id: 'step-2',
      name: 'Expert Gatherer',
      description: 'Gather 10 more items',
      achievements: [{ achievementId: 'gather-10' }],
    },
  ],
});

// Start quest and listen for events
await questManager.startQuest('gathering-quest');

questManager.on('quest:step:completed', ({ step }) => {
  console.log(`Completed: ${step.name}`);
});

questManager.on('quest:completed', ({ quest }) => {
  console.log(`Quest complete: ${quest.name}!`);
});

// Only active step achievements respond to triggers
await questManager.emit('item:gather');
```

Key features:
- **Sequential Steps** - Achievements in future steps are hidden until reached
- **Multi-Achievement Steps** - Steps can require multiple achievements
- **Optional Achievements** - Mark achievements as bonus/optional
- **Quest Prerequisites** - Chain quests together
- **Repeatable Quests** - Reset and complete quests multiple times
- **Events** - Listen for quest, step, and achievement completion

## Common Properties

All achievement types support these optional properties:

```typescript
{
  // Required
  type: AchievementType.Trigger,
  id: 'unique-id',
  name: 'Display Name',
  description: 'Achievement description',

  // Optional
  icon: 'trophy',           // Icon identifier
  points: 100,              // Point value
  secret: false,            // Hide until unlocked
  group: 'onboarding',      // For grouping/filtering
  metadata: { custom: 1 },  // Any custom data
  requires: ['other-id'],   // Must unlock these first
  requiredUnlockCount: 5,   // Must have N total unlocks
}
```

## Documentation

Full documentation available at [docs](./docs/).

## License

ISC
