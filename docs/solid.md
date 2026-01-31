# Solid.js Integration

SideQuest provides first-class Solid.js support via `sidequest/solid`.

## Installation

The Solid.js integration is included in the main package:

```bash
npm install sidequest
```

Solid.js 1.0+ is required as a peer dependency.

## Quick Start

```tsx
import { SideQuestContext, createSideQuestContext, useSideQuest } from 'sidequest/solid';
import { localStorageAdapter } from 'sidequest';
import { Show } from 'solid-js';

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

## Context Options

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `storage` | `StorageAdapter` | Yes | Storage adapter for persistence |
| `achievements` | `Achievement[]` | No | Achievements to register on init |
| `storageKey` | `string` | No | Custom storage key (default: `'sidequest_state'`) |
| `onUnlock` | `(achievement, record) => void` | No | Callback when achievement unlocks |
| `onProgress` | `(achievement, record, previous) => void` | No | Callback when progress updates |

## Context API

### createSideQuestContext

Creates a context value to use with the provider:

```tsx
import { SideQuestContext, createSideQuestContext } from 'sidequest/solid';
import { localStorageAdapter } from 'sidequest';

function App(props) {
  const context = createSideQuestContext({
    storage: localStorageAdapter,
    achievements: myAchievements,
    onUnlock: (achievement) => {
      console.log(`Unlocked: ${achievement.name}`);
    },
  });

  return (
    <SideQuestContext.Provider value={context}>
      {props.children}
    </SideQuestContext.Provider>
  );
}
```

## Hooks

### useSideQuest

Access the full SideQuest context with reactive signals.

```tsx
import { useSideQuest } from 'sidequest/solid';

function MyComponent() {
  const {
    // Reactive signals (call as functions)
    isReady,        // Accessor<boolean>
    achievements,   // Accessor<Achievement[]>
    unlockedIds,    // Accessor<Set<string>>
    progressMap,    // Accessor<Map<string, ProgressRecord>>

    // Actions
    emit,
    unlock,
    lock,
    setProgress,
    incrementProgress,
    resetProgress,
    resetAll,
    register,
    registerAll,
    unregister,

    // Getters
    getAchievement,
    isUnlocked,
    getProgress,
    getProgressRecord,
    getUnlockedCount,
    isProgressComplete,
  } = useSideQuest();

  return (
    <Show when={isReady()}>
      <p>{unlockedIds().size} achievements unlocked</p>
    </Show>
  );
}
```

### useAchievement

Get a single achievement with reactive state. Pass an accessor for reactive ID.

```tsx
import { useAchievement } from 'sidequest/solid';

function AchievementCard(props) {
  const {
    achievement,    // Accessor<Achievement | undefined>
    isUnlocked,     // Accessor<boolean>
    progress,       // Accessor<number>
    progressRecord, // Accessor<ProgressRecord | undefined>
    target,         // Accessor<number | undefined>
    isComplete,     // Accessor<boolean>
  } = useAchievement(() => props.id);

  return (
    <Show when={achievement()}>
      <div classList={{ unlocked: isUnlocked() }}>
        <h3>{achievement().name}</h3>
        <Show when={target()}>
          <progress value={progress()} max={target()} />
        </Show>
      </div>
    </Show>
  );
}
```

### useAchievements

Get filtered achievements with reactive state.

```tsx
import { useAchievements } from 'sidequest/solid';

function AchievementList() {
  // All achievements
  const all = useAchievements();

  // Only unlocked
  const unlocked = useAchievements({ unlocked: true });

  // Only locked
  const locked = useAchievements({ unlocked: false });

  // By group
  const onboarding = useAchievements({ group: 'onboarding' });

  // Hide secrets
  const visible = useAchievements({ hideSecrets: true });

  return (
    <For each={visible()}>
      {(item) => (
        <div classList={{ unlocked: item.isUnlocked }}>
          <span>{item.achievement.name}</span>
          <Show when={item.isUnlocked}>
            <span>✓</span>
          </Show>
        </div>
      )}
    </For>
  );
}
```

### useUnlocked

Get the set of unlocked achievement IDs.

```tsx
import { useUnlocked } from 'sidequest/solid';

function UnlockedCount() {
  const unlockedIds = useUnlocked();

  return <span>{unlockedIds().size} achievements unlocked</span>;
}
```

### useProgress

Get progress for a specific achievement.

```tsx
import { useProgress } from 'sidequest/solid';

function ProgressTracker(props) {
  const { current, record } = useProgress(() => props.id);

  return (
    <div>
      <progress value={current()} max={100} />
      <Show when={record()}>
        <span>
          Started: {new Date(record().startedAt).toLocaleDateString()}
        </span>
      </Show>
    </div>
  );
}
```

## Examples

### Achievement List Component

```tsx
import { useAchievements, useSideQuest } from 'sidequest/solid';
import { For, Show } from 'solid-js';

function AchievementList() {
  const achievements = useAchievements({ hideSecrets: true });
  const { getUnlockedCount } = useSideQuest();

  return (
    <div class="achievement-list">
      <h2>Achievements ({getUnlockedCount()} / {achievements().length})</h2>

      <For each={achievements()}>
        {({ achievement, isUnlocked, progress }) => (
          <div classList={{ achievement: true, unlocked: isUnlocked }}>
            <span class="icon">{achievement.icon}</span>
            <div class="info">
              <h3>{achievement.name}</h3>
              <p>{achievement.description}</p>
              <Show when={'target' in achievement}>
                <progress value={progress} max={achievement.target} />
              </Show>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}
```

### Toast Notifications

```tsx
import { createSignal, For } from 'solid-js';
import { SideQuestContext, createSideQuestContext } from 'sidequest/solid';
import { localStorageAdapter } from 'sidequest';

function App(props) {
  const [toasts, setToasts] = createSignal([]);

  const context = createSideQuestContext({
    storage: localStorageAdapter,
    achievements: myAchievements,
    onUnlock: (achievement) => {
      const id = Date.now();
      setToasts((t) => [...t, { id, achievement }]);
      setTimeout(() => {
        setToasts((t) => t.filter((toast) => toast.id !== id));
      }, 5000);
    },
  });

  return (
    <SideQuestContext.Provider value={context}>
      {props.children}
      <div class="toast-container">
        <For each={toasts()}>
          {(toast) => (
            <div class="toast">
              Achievement Unlocked: {toast.achievement.name}!
            </div>
          )}
        </For>
      </div>
    </SideQuestContext.Provider>
  );
}
```

### Progress Tracker

```tsx
import { useAchievement } from 'sidequest/solid';
import { Show } from 'solid-js';

function ProgressTracker() {
  const { achievement, progress, target } = useAchievement(() => 'collector');

  return (
    <Show when={achievement()}>
      <div class="tracker">
        <h3>{achievement().name}</h3>
        <div class="progress-bar">
          <div
            class="fill"
            style={{ width: `${(progress() / target()) * 100}%` }}
          />
        </div>
        <span>{progress()} / {target()}</span>
      </div>
    </Show>
  );
}
```

### Action Button

```tsx
import { useSideQuest } from 'sidequest/solid';
import { Show } from 'solid-js';

function ActionButton() {
  const { emit, isReady, isUnlocked } = useSideQuest();

  const handleClick = async () => {
    await emit('button:click');
  };

  return (
    <Show when={isReady()}>
      <button onClick={handleClick} disabled={isUnlocked('click-achievement')}>
        {isUnlocked('click-achievement') ? 'Already clicked!' : 'Click me!'}
      </button>
    </Show>
  );
}
```

## Reactivity Notes

Solid.js uses fine-grained reactivity with signals. All state from hooks is returned as accessors (functions) that you call to get the current value:

```tsx
// Correct - call the accessor
const { isReady, achievements } = useSideQuest();
if (isReady()) {
  console.log(achievements().length);
}

// Wrong - don't forget the parentheses
if (isReady) {  // This is always truthy (it's a function)
  console.log(achievements.length);  // This won't work
}
```

For reactive props (like achievement IDs), pass an accessor function:

```tsx
// Correct - pass accessor for reactive updates
const data = useAchievement(() => props.id);

// Works but won't update if props.id changes
const data = useAchievement(() => 'static-id');
```
