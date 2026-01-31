# Svelte Integration

SideQuest provides first-class Svelte support via `sidequest/svelte`.

## Installation

The Svelte integration is included in the main package:

```bash
npm install sidequest
```

Svelte 4+ is required as a peer dependency.

## Quick Start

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

## Store Options

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `storage` | `StorageAdapter` | Yes | Storage adapter for persistence |
| `achievements` | `Achievement[]` | No | Achievements to register on init |
| `storageKey` | `string` | No | Custom storage key (default: `'sidequest_state'`) |
| `onUnlock` | `(achievement, record) => void` | No | Callback when achievement unlocks |
| `onProgress` | `(achievement, record, previous) => void` | No | Callback when progress updates |

## Store API

### Reactive Stores

```svelte
<script>
  const { isReady, achievements, unlockedIds, progressMap } = store;
</script>

{#if $isReady}
  <p>Achievements: {$achievements.length}</p>
  <p>Unlocked: {$unlockedIds.size}</p>
{/if}
```

### Actions

```typescript
const store = createSideQuestStore({ storage });

// Emit triggers
await store.emit('button:click');
await store.emit('item:collect', { value: 5 });

// Manual unlock/lock
await store.unlock('achievement-id');
await store.lock('achievement-id');

// Progress management
await store.setProgress('achievement-id', 50);
await store.incrementProgress('achievement-id', 10);
await store.resetProgress('achievement-id');

// Reset everything
await store.resetAll();

// Registration
store.register(newAchievement);
store.registerAll(achievements);
store.unregister('achievement-id');
```

### Getters

```typescript
const achievement = store.getAchievement('my-id');
const isUnlocked = store.isUnlocked('my-id');
const progress = store.getProgress('my-id');
const record = store.getProgressRecord('my-id');
const count = store.getUnlockedCount();
const complete = store.isProgressComplete('my-id');
```

## Derived Stores

### Single Achievement

Get reactive state for a single achievement:

```svelte
<script>
  const achievement = store.achievement('my-achievement-id');
</script>

{#if $achievement.achievement}
  <div class:unlocked={$achievement.isUnlocked}>
    <h3>{$achievement.achievement.name}</h3>
    {#if $achievement.target}
      <progress value={$achievement.progress} max={$achievement.target} />
    {/if}
  </div>
{/if}
```

### Filtered Achievements

Get reactive filtered lists:

```svelte
<script>
  // All achievements
  const all = store.filteredAchievements();

  // Only unlocked
  const unlocked = store.filteredAchievements({ unlocked: true });

  // Only locked
  const locked = store.filteredAchievements({ unlocked: false });

  // By group
  const onboarding = store.filteredAchievements({ group: 'onboarding' });

  // Hide secrets
  const visible = store.filteredAchievements({ hideSecrets: true });
</script>

{#each $visible as { achievement, isUnlocked, progress }}
  <div class:unlocked={isUnlocked}>
    <span>{achievement.name}</span>
    {#if isUnlocked}
      <span>✓</span>
    {/if}
  </div>
{/each}
```

## Context API

Share the store across components using Svelte's context API:

### Parent Component

```svelte
<!-- App.svelte -->
<script>
  import { setSideQuestContext } from 'sidequest/svelte';
  import { localStorageAdapter } from 'sidequest';
  import { achievements } from './achievements';

  setSideQuestContext({
    storage: localStorageAdapter,
    achievements,
    onUnlock: (achievement) => {
      console.log(`Unlocked: ${achievement.name}`);
    },
  });
</script>

<slot />
```

### Child Component

```svelte
<!-- ChildComponent.svelte -->
<script>
  import { getSideQuestContext } from 'sidequest/svelte';

  const { isReady, achievements, emit } = getSideQuestContext();
</script>

{#if $isReady}
  <button on:click={() => emit('action')}>
    Click ({$achievements.length} achievements)
  </button>
{/if}
```

## Examples

### Achievement List

```svelte
<script>
  import { createSideQuestStore } from 'sidequest/svelte';
  import { localStorageAdapter } from 'sidequest';

  const store = createSideQuestStore({
    storage: localStorageAdapter,
    achievements: myAchievements,
  });

  const visible = store.filteredAchievements({ hideSecrets: true });
</script>

<div class="achievement-list">
  <h2>Achievements ({store.getUnlockedCount()} / {$visible.length})</h2>

  {#each $visible as { achievement, isUnlocked, progress }}
    <div class="achievement" class:unlocked={isUnlocked}>
      <span class="icon">{achievement.icon}</span>
      <div class="info">
        <h3>{achievement.name}</h3>
        <p>{achievement.description}</p>
        {#if 'target' in achievement}
          <progress value={progress} max={achievement.target} />
        {/if}
      </div>
    </div>
  {/each}
</div>
```

### Toast Notifications

```svelte
<script>
  import { createSideQuestStore } from 'sidequest/svelte';

  let toasts = [];

  const store = createSideQuestStore({
    storage: localStorageAdapter,
    achievements,
    onUnlock: (achievement) => {
      const id = Date.now();
      toasts = [...toasts, { id, achievement }];
      setTimeout(() => {
        toasts = toasts.filter(t => t.id !== id);
      }, 5000);
    },
  });
</script>

<div class="toast-container">
  {#each toasts as toast (toast.id)}
    <div class="toast" transition:fly={{ y: -50 }}>
      Achievement Unlocked: {toast.achievement.name}!
    </div>
  {/each}
</div>
```

### Progress Tracker

```svelte
<script>
  const achievement = store.achievement('collector');
</script>

{#if $achievement.achievement}
  <div class="tracker">
    <h3>{$achievement.achievement.name}</h3>
    <div class="progress-bar">
      <div
        class="fill"
        style="width: {($achievement.progress / $achievement.target) * 100}%"
      />
    </div>
    <span>{$achievement.progress} / {$achievement.target}</span>
  </div>
{/if}
```
