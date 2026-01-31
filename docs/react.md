# React Integration

SideQuest provides first-class React support via `sidequest/react`.

## Installation

The React integration is included in the main package:

```bash
npm install sidequest
```

React 17+ is required as a peer dependency.

## Quick Start

```tsx
import { SideQuestProvider, useSideQuest } from 'sidequest/react';
import { localStorageAdapter } from 'sidequest';
import { achievements } from './achievements';

function App() {
  return (
    <SideQuestProvider
      storage={localStorageAdapter}
      achievements={achievements}
    >
      <MyApp />
    </SideQuestProvider>
  );
}

function MyComponent() {
  const { emit, isReady } = useSideQuest();

  if (!isReady) return <div>Loading...</div>;

  return (
    <button onClick={() => emit('button:click')}>
      Click me!
    </button>
  );
}
```

## SideQuestProvider

The provider initializes SideQuest and provides context to all child components.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `storage` | `StorageAdapter` | Yes | Storage adapter for persistence |
| `achievements` | `Achievement[]` | No | Achievements to register on init |
| `storageKey` | `string` | No | Custom storage key (default: `'sidequest_state'`) |
| `onUnlock` | `(achievement, record) => void` | No | Callback when achievement unlocks |
| `onProgress` | `(achievement, record, previous) => void` | No | Callback when progress updates |

### Example with Callbacks

```tsx
<SideQuestProvider
  storage={localStorageAdapter}
  achievements={myAchievements}
  onUnlock={(achievement, record) => {
    toast.success(`Unlocked: ${achievement.name}!`);
    analytics.track('achievement_unlock', { id: achievement.id });
  }}
  onProgress={(achievement, record, previous) => {
    console.log(`${achievement.name}: ${previous} -> ${record.current}`);
  }}
>
  <App />
</SideQuestProvider>
```

## Hooks

### useSideQuest

Access the full SideQuest context.

```tsx
const {
  // State (reactive)
  quest,           // Underlying SideQuest instance
  achievements,    // All registered achievements
  unlockedIds,     // Set<string> of unlocked IDs
  progressMap,     // Map<string, ProgressRecord>
  isReady,         // Whether provider is initialized

  // Actions
  emit,            // (trigger, payload?) => Promise<TriggerResult>
  unlock,          // (id) => Promise<{ unlocked, record }>
  lock,            // (id) => Promise<boolean>
  setProgress,     // (id, value) => Promise<ProgressRecord>
  incrementProgress, // (id, amount?) => Promise<{ previous, current, added }>
  resetProgress,   // (id) => Promise<boolean>
  resetAll,        // () => Promise<void>
  register,        // (achievement) => void
  registerAll,     // (achievements) => void
  unregister,      // (id) => boolean

  // Getters
  getAchievement,     // (id) => Achievement | undefined
  isUnlocked,         // (id) => boolean
  getProgress,        // (id) => number
  getProgressRecord,  // (id) => ProgressRecord | undefined
  getUnlockedCount,   // () => number
  isProgressComplete, // (id) => boolean
} = useSideQuest();
```

### useAchievement

Get a single achievement with its state.

```tsx
function AchievementCard({ id }: { id: string }) {
  const data = useAchievement(id);

  if (!data) return null;

  const { achievement, isUnlocked, progress, target, isComplete } = data;

  return (
    <div className={isUnlocked ? 'unlocked' : 'locked'}>
      <h3>{achievement.secret && !isUnlocked ? '???' : achievement.name}</h3>
      <p>{achievement.description}</p>
      {target && (
        <div>
          <progress value={progress} max={target} />
          <span>{progress} / {target}</span>
        </div>
      )}
    </div>
  );
}
```

### useAchievements

Get multiple achievements with filtering.

```tsx
// All achievements
const all = useAchievements();

// Only unlocked
const unlocked = useAchievements({ unlocked: true });

// Only locked
const locked = useAchievements({ unlocked: false });

// By group
const onboarding = useAchievements({ group: 'onboarding' });

// Hide secrets that aren't unlocked
const visible = useAchievements({ hideSecrets: true });
```

Each item in the returned array has:

```typescript
{
  achievement: Achievement;
  isUnlocked: boolean;
  progress: number;
  progressRecord: ProgressRecord | undefined;
}
```

### useUnlocked

Get the set of unlocked achievement IDs.

```tsx
function UnlockCounter() {
  const unlockedIds = useUnlocked();
  return <span>{unlockedIds.size} achievements unlocked</span>;
}
```

### useProgress

Get progress for a specific achievement.

```tsx
function ProgressBar({ id, target }: { id: string; target: number }) {
  const { current, record } = useProgress(id);

  return (
    <div>
      <progress value={current} max={target} />
      <span>{current} / {target}</span>
      {record?.startedAt && (
        <small>Started: {new Date(record.startedAt).toLocaleDateString()}</small>
      )}
    </div>
  );
}
```

## Examples

### Achievement List

```tsx
function AchievementList() {
  const achievements = useAchievements({ hideSecrets: true });
  const { getUnlockedCount } = useSideQuest();

  return (
    <div>
      <h2>Achievements ({getUnlockedCount()} / {achievements.length})</h2>
      <div className="grid">
        {achievements.map(({ achievement, isUnlocked, progress }) => (
          <div
            key={achievement.id}
            className={`card ${isUnlocked ? 'unlocked' : 'locked'}`}
          >
            <span className="icon">{achievement.icon}</span>
            <h3>{achievement.name}</h3>
            <p>{achievement.description}</p>
            {'target' in achievement && (
              <progress value={progress} max={achievement.target} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### Toast Notifications

```tsx
function AchievementToasts() {
  const [toasts, setToasts] = useState<Achievement[]>([]);

  return (
    <SideQuestProvider
      storage={localStorageAdapter}
      achievements={achievements}
      onUnlock={(achievement) => {
        setToasts((prev) => [...prev, achievement]);
        setTimeout(() => {
          setToasts((prev) => prev.filter((a) => a.id !== achievement.id));
        }, 5000);
      }}
    >
      <App />
      <div className="toast-container">
        {toasts.map((achievement) => (
          <div key={achievement.id} className="toast">
            Achievement Unlocked: {achievement.name}!
          </div>
        ))}
      </div>
    </SideQuestProvider>
  );
}
```

### Conditional Rendering

```tsx
function PremiumFeature() {
  const data = useAchievement('complete-onboarding');

  if (!data?.isUnlocked) {
    return <LockedMessage>Complete onboarding to unlock this feature</LockedMessage>;
  }

  return <PremiumContent />;
}
```

### Dynamic Achievement Registration

```tsx
function AdminPanel() {
  const { register, unregister, achievements } = useSideQuest();
  const [newAchievement, setNewAchievement] = useState({ ... });

  const handleAdd = () => {
    register(newAchievement);
  };

  const handleRemove = (id: string) => {
    unregister(id);
  };

  return (
    <div>
      <form onSubmit={handleAdd}>
        {/* form fields */}
      </form>
      <ul>
        {achievements.map((a) => (
          <li key={a.id}>
            {a.name}
            <button onClick={() => handleRemove(a.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## TypeScript

All hooks are fully typed. Import types from the main package:

```typescript
import type { Achievement, ProgressRecord, TriggerResult } from 'sidequest';
import { useSideQuest, useAchievement } from 'sidequest/react';
```

## Server-Side Rendering

For SSR, use `createMemoryAdapter` during server rendering and switch to persistent storage on the client:

```tsx
import { createMemoryAdapter, localStorageAdapter } from 'sidequest';

function App() {
  const storage = typeof window === 'undefined'
    ? createMemoryAdapter()
    : localStorageAdapter;

  return (
    <SideQuestProvider storage={storage} achievements={achievements}>
      <MyApp />
    </SideQuestProvider>
  );
}
```

## React Native

The React integration works with React Native. All hooks and the provider are identical - only the storage adapter and components differ.

### Setup

Use `AsyncStorage` instead of `localStorage`:

```tsx
import { SideQuestProvider, useSideQuest } from 'sidequest/react';
import { createAsyncStorageAdapter } from 'sidequest';
import AsyncStorage from '@react-native-async-storage/async-storage';

const storage = createAsyncStorageAdapter({ storage: AsyncStorage });

function App() {
  return (
    <SideQuestProvider storage={storage} achievements={achievements}>
      <MyApp />
    </SideQuestProvider>
  );
}
```

### Example Component

```tsx
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSideQuest, useAchievement } from 'sidequest/react';

function AchievementButton() {
  const { emit, isReady } = useSideQuest();

  if (!isReady) return <Text>Loading...</Text>;

  return (
    <Pressable onPress={() => emit('button:press')} style={styles.button}>
      <Text style={styles.buttonText}>Press me!</Text>
    </Pressable>
  );
}

function AchievementCard({ id }: { id: string }) {
  const data = useAchievement(id);

  if (!data) return null;

  const { achievement, isUnlocked, progress, target } = data;

  return (
    <View style={[styles.card, isUnlocked && styles.unlocked]}>
      <Text style={styles.icon}>{achievement.icon}</Text>
      <Text style={styles.name}>{achievement.name}</Text>
      <Text style={styles.description}>{achievement.description}</Text>
      {target && (
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(progress / target) * 100}%` }]} />
        </View>
      )}
    </View>
  );
}
```

### Toast Notifications

```tsx
import { useEffect, useState } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import { SideQuestProvider } from 'sidequest/react';
import type { Achievement } from 'sidequest';

function App() {
  const [toast, setToast] = useState<Achievement | null>(null);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const showToast = (achievement: Achievement) => {
    setToast(achievement);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(3000),
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToast(null));
  };

  return (
    <SideQuestProvider
      storage={storage}
      achievements={achievements}
      onUnlock={showToast}
    >
      <MyApp />
      {toast && (
        <Animated.View style={[styles.toast, { opacity: fadeAnim }]}>
          <Text style={styles.toastText}>Unlocked: {toast.name}!</Text>
        </Animated.View>
      )}
    </SideQuestProvider>
  );
}
```
