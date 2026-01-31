# Vue Integration

SideQuest provides first-class Vue 3 support via `sidequest/vue`.

## Installation

The Vue integration is included in the main package:

```bash
npm install sidequest
```

Vue 3+ is required as a peer dependency.

## Quick Start

```vue
<script setup>
import { useSideQuest } from 'sidequest/vue';

const { emit, isReady, achievements } = useSideQuest();
</script>

<template>
  <div v-if="isReady.value">
    <button @click="emit('button:click')">Click me!</button>
    <p>{{ achievements.value.length }} achievements</p>
  </div>
</template>
```

## Setup Options

### Plugin (Recommended)

Register as a Vue plugin in your main file:

```typescript
// main.ts
import { createApp } from 'vue';
import { createSideQuestPlugin } from 'sidequest/vue';
import { localStorageAdapter } from 'sidequest';
import App from './App.vue';

const app = createApp(App);

app.use(createSideQuestPlugin({
  storage: localStorageAdapter,
  achievements: myAchievements,
  onUnlock: (achievement) => {
    console.log(`Unlocked: ${achievement.name}`);
  },
}));

app.mount('#app');
```

### Provide in Component

Alternatively, use `provideSideQuest` in a parent component:

```vue
<script setup>
import { provideSideQuest } from 'sidequest/vue';
import { localStorageAdapter } from 'sidequest';

provideSideQuest({
  storage: localStorageAdapter,
  achievements: myAchievements,
});
</script>

<template>
  <slot />
</template>
```

## Plugin Options

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `storage` | `StorageAdapter` | Yes | Storage adapter for persistence |
| `achievements` | `Achievement[]` | No | Achievements to register on init |
| `storageKey` | `string` | No | Custom storage key (default: `'sidequest_state'`) |
| `onUnlock` | `(achievement, record) => void` | No | Callback when achievement unlocks |
| `onProgress` | `(achievement, record, previous) => void` | No | Callback when progress updates |

## Composables

### useSideQuest

Access the full SideQuest context.

```vue
<script setup>
import { useSideQuest } from 'sidequest/vue';

const {
  // Reactive refs
  isReady,        // Ref<boolean>
  achievements,   // Ref<Achievement[]>
  unlockedIds,    // Ref<Set<string>>
  progressMap,    // Ref<Map<string, ProgressRecord>>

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
</script>
```

### useAchievement

Get a single achievement with reactive state.

```vue
<script setup>
import { useAchievement } from 'sidequest/vue';

const {
  achievement,    // ComputedRef<Achievement | undefined>
  isUnlocked,     // ComputedRef<boolean>
  progress,       // ComputedRef<number>
  progressRecord, // ComputedRef<ProgressRecord | undefined>
  target,         // ComputedRef<number | undefined>
  isComplete,     // ComputedRef<boolean>
} = useAchievement('my-achievement-id');
</script>

<template>
  <div v-if="achievement" :class="{ unlocked: isUnlocked }">
    <h3>{{ achievement.name }}</h3>
    <progress v-if="target" :value="progress" :max="target" />
  </div>
</template>
```

### useAchievements

Get filtered achievements with reactive state.

```vue
<script setup>
import { useAchievements } from 'sidequest/vue';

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
</script>

<template>
  <div v-for="item in all.value" :key="item.achievement.id">
    <span>{{ item.achievement.name }}</span>
    <span v-if="item.isUnlocked">✓</span>
  </div>
</template>
```

### useUnlocked

Get the set of unlocked achievement IDs.

```vue
<script setup>
import { useUnlocked } from 'sidequest/vue';

const unlockedIds = useUnlocked();
</script>

<template>
  <span>{{ unlockedIds.value.size }} achievements unlocked</span>
</template>
```

### useProgress

Get progress for a specific achievement.

```vue
<script setup>
import { useProgress } from 'sidequest/vue';

const { current, record } = useProgress('my-achievement');
</script>

<template>
  <div>
    <progress :value="current.value" max="100" />
    <span v-if="record.value">
      Started: {{ new Date(record.value.startedAt).toLocaleDateString() }}
    </span>
  </div>
</template>
```

## Examples

### Achievement List Component

```vue
<script setup>
import { useAchievements, useSideQuest } from 'sidequest/vue';

const achievements = useAchievements({ hideSecrets: true });
const { getUnlockedCount } = useSideQuest();
</script>

<template>
  <div class="achievement-list">
    <h2>Achievements ({{ getUnlockedCount() }} / {{ achievements.value.length }})</h2>

    <div
      v-for="{ achievement, isUnlocked, progress } in achievements.value"
      :key="achievement.id"
      :class="['achievement', { unlocked: isUnlocked }]"
    >
      <span class="icon">{{ achievement.icon }}</span>
      <div class="info">
        <h3>{{ achievement.name }}</h3>
        <p>{{ achievement.description }}</p>
        <progress
          v-if="'target' in achievement"
          :value="progress"
          :max="achievement.target"
        />
      </div>
    </div>
  </div>
</template>
```

### Toast Notifications

```vue
<script setup>
import { ref } from 'vue';
import { createSideQuestPlugin } from 'sidequest/vue';

const toasts = ref([]);

// In plugin setup
createSideQuestPlugin({
  storage: localStorageAdapter,
  onUnlock: (achievement) => {
    const id = Date.now();
    toasts.value.push({ id, achievement });
    setTimeout(() => {
      toasts.value = toasts.value.filter(t => t.id !== id);
    }, 5000);
  },
});
</script>

<template>
  <Teleport to="body">
    <div class="toast-container">
      <div v-for="toast in toasts" :key="toast.id" class="toast">
        Achievement Unlocked: {{ toast.achievement.name }}!
      </div>
    </div>
  </Teleport>
</template>
```
