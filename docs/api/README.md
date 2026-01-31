# API Reference

Complete API documentation for the SideQuest library.

## SideQuest Class

The main class for managing achievements.

### Constructor

```typescript
new SideQuest(options: SideQuestOptions)
```

Creates a new SideQuest instance.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options.storage` | `StorageAdapter` | Yes | Storage adapter for persistence |
| `options.storageKey` | `string` | No | Custom storage key (default: `'sidequest'`) |

**Example:**

```typescript
import { SideQuest, localStorageAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: localStorageAdapter,
  storageKey: 'my-app-achievements',
});

await quest.ready;
```

### Properties

#### `ready`

```typescript
readonly ready: Promise<void>
```

Promise that resolves when initial data load is complete. Always await this before using the instance.

---

## Events

SideQuest emits events when achievements are unlocked or progress changes. Use these to update your UI reactively.

### Event Types

| Event | Payload | When Fired |
|-------|---------|------------|
| `unlock` | `UnlockEventPayload` | Achievement is newly unlocked |
| `progress` | `ProgressEventPayload` | Progress is set or incremented |

### `on()`

```typescript
on<K extends SideQuestEventName>(
  event: K,
  listener: EventListener<SideQuestEventMap[K]>
): Unsubscribe
```

Adds a listener for an event. Returns an unsubscribe function.

**Example:**

```typescript
const unsubscribe = quest.on('unlock', (payload) => {
  console.log(`🏆 Unlocked: ${payload.achievement.name}`);
  console.log(`At: ${new Date(payload.record.unlockedAt)}`);
});

// Later: stop listening
unsubscribe();
```

---

### `once()`

```typescript
once<K extends SideQuestEventName>(
  event: K,
  listener: EventListener<SideQuestEventMap[K]>
): Unsubscribe
```

Adds a one-time listener that removes itself after firing once.

**Example:**

```typescript
quest.once('unlock', (payload) => {
  showWelcomeModal('You earned your first achievement!');
});
```

---

### `off()`

```typescript
off<K extends SideQuestEventName>(
  event: K,
  listener: EventListener<SideQuestEventMap[K]>
): boolean
```

Removes a specific listener. Returns `true` if removed.

---

### `removeAllListeners()`

```typescript
removeAllListeners(event?: SideQuestEventName): void
```

Removes all listeners for an event, or all events if no event specified.

---

### Event Payloads

#### UnlockEventPayload

```typescript
interface UnlockEventPayload {
  achievement: Achievement;  // The unlocked achievement
  record: UnlockRecord;      // { unlockedAt: number }
}
```

#### ProgressEventPayload

```typescript
interface ProgressEventPayload {
  achievement: Achievement;  // The achievement
  record: ProgressRecord;    // { current, startedAt, lastUpdatedAt }
  previous: number;          // Previous progress value
}
```

---

### Event Examples

```typescript
// Show notification on unlock
quest.on('unlock', ({ achievement }) => {
  showNotification(`🏆 ${achievement.name} unlocked!`);
});

// Update progress bar
quest.on('progress', ({ achievement, record, previous }) => {
  const target = getMaxTarget(achievement);
  const percent = (record.current / target) * 100;
  updateProgressBar(achievement.id, percent);
});

// Track analytics
quest.on('unlock', ({ achievement, record }) => {
  analytics.track('achievement_unlocked', {
    id: achievement.id,
    name: achievement.name,
    timestamp: record.unlockedAt,
  });
});
```

---

## Achievement Registration

### `register()`

```typescript
register(achievement: Achievement): void
```

Registers a single achievement definition.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `achievement` | `Achievement` | The achievement definition to register |

**Throws:** `Error` if an achievement with the same ID is already registered.

**Example:**

```typescript
quest.register({
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
});
```

---

### `registerAll()`

```typescript
registerAll(achievements: Achievement[]): void
```

Registers multiple achievement definitions.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `achievements` | `Achievement[]` | Array of achievements to register |

**Throws:** `Error` if any achievement ID is already registered. Registration stops at the first duplicate.

**Example:**

```typescript
quest.registerAll([
  { type: AchievementType.Trigger, id: 'first-login', ... },
  { type: AchievementType.Incremental, id: 'collector', ... },
]);
```

---

### `getAchievement()`

```typescript
getAchievement(id: string): Achievement | undefined
```

Retrieves an achievement definition by ID.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `id` | `string` | The achievement ID to look up |

**Returns:** The achievement definition, or `undefined` if not found.

**Example:**

```typescript
const achievement = quest.getAchievement('first-login');
if (achievement) {
  console.log(achievement.name); // "Welcome!"
}
```

---

### `getAllAchievements()`

```typescript
getAllAchievements(): Achievement[]
```

Retrieves all registered achievement definitions.

**Returns:** Array of all registered achievements (new array each call).

**Example:**

```typescript
const all = quest.getAllAchievements();
console.log(`${all.length} achievements registered`);

// Filter by type
const triggers = all.filter(a => a.type === AchievementType.Trigger);
```

---

### `unregister()`

```typescript
unregister(id: string): boolean
```

Unregisters an achievement definition.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `id` | `string` | The achievement ID to unregister |

**Returns:** `true` if unregistered, `false` if not found.

> **Note:** This removes the definition but not stored unlock/progress data. Re-registering the same ID will restore its previous state.

**Example:**

```typescript
quest.unregister('old-achievement');
```

---

## Unlock Tracking

### `unlock()`

```typescript
async unlock(id: string): Promise<{ unlocked: boolean; record: UnlockRecord }>
```

Unlocks an achievement.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `id` | `string` | The achievement ID to unlock |

**Returns:** Object with:
- `unlocked`: `true` if newly unlocked, `false` if already unlocked
- `record`: The unlock record with `unlockedAt` timestamp

**Throws:** `Error` if achievement ID is not registered.

**Example:**

```typescript
const result = await quest.unlock('first-login');
if (result.unlocked) {
  console.log(`Unlocked at ${new Date(result.record.unlockedAt)}`);
} else {
  console.log('Already unlocked');
}
```

---

### `isUnlocked()`

```typescript
isUnlocked(id: string): boolean
```

Checks if an achievement is unlocked.

**Example:**

```typescript
if (quest.isUnlocked('first-login')) {
  console.log('Welcome back!');
}
```

---

### `getUnlock()`

```typescript
getUnlock(id: string): UnlockRecord | undefined
```

Gets the unlock record for an achievement.

**Returns:** Object with `unlockedAt` timestamp, or `undefined` if not unlocked.

**Example:**

```typescript
const record = quest.getUnlock('first-login');
if (record) {
  console.log(`Unlocked on ${new Date(record.unlockedAt)}`);
}
```

---

### `getUnlockedAchievements()`

```typescript
getUnlockedAchievements(): Achievement[]
```

Gets all unlocked achievement definitions.

**Example:**

```typescript
const unlocked = quest.getUnlockedAchievements();
console.log(`${unlocked.length} achievements unlocked!`);
```

---

### `getUnlockedCount()`

```typescript
getUnlockedCount(): number
```

Gets the count of unlocked achievements.

---

### `lock()`

```typescript
async lock(id: string): Promise<boolean>
```

Locks a previously unlocked achievement (removes unlock record).

**Returns:** `true` if locked, `false` if wasn't unlocked.

> **Note:** Use with caution - primarily for testing or admin functionality.

---

## Progress Tracking

### `getProgress()`

```typescript
getProgress(id: string): number
```

Gets the current progress value for an achievement.

**Returns:** Current progress, or `0` if no progress recorded.

**Example:**

```typescript
const progress = quest.getProgress('collector');
console.log(`Collected ${progress} of 100 items`);
```

---

### `getProgressRecord()`

```typescript
getProgressRecord(id: string): ProgressRecord | undefined
```

Gets the full progress record for an achievement.

**Returns:** Object with:
- `current`: Current progress value
- `startedAt`: Timestamp when tracking started
- `lastUpdatedAt`: Timestamp of last update

**Example:**

```typescript
const record = quest.getProgressRecord('speed-runner');
if (record) {
  const elapsed = Date.now() - record.startedAt;
  console.log(`Started ${elapsed}ms ago, progress: ${record.current}`);
}
```

---

### `setProgress()`

```typescript
async setProgress(id: string, value: number): Promise<ProgressRecord>
```

Sets the progress value for an achievement.

**Throws:** `Error` if achievement ID is not registered.

**Example:**

```typescript
await quest.setProgress('collector', 50);
```

---

### `incrementProgress()`

```typescript
async incrementProgress(id: string, amount?: number): Promise<{
  previous: number;
  current: number;
  added: number;
}>
```

Increments progress for an achievement.

**Parameters:**

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `id` | `string` | - | The achievement ID |
| `amount` | `number` | `1` | Amount to add |

**Throws:** `Error` if achievement ID is not registered.

**Example:**

```typescript
const result = await quest.incrementProgress('collector', 5);
console.log(`Progress: ${result.previous} -> ${result.current}`);
```

---

### `resetProgress()`

```typescript
async resetProgress(id: string): Promise<boolean>
```

Resets progress for an achievement.

**Returns:** `true` if progress was reset, `false` if no progress existed.

---

### `isProgressComplete()`

```typescript
isProgressComplete(id: string): boolean
```

Checks if an achievement's progress has reached its target.

**Returns:**
- `true` if progress >= target
- `false` for trigger achievements (no target)
- For tiered achievements, checks against highest tier

**Throws:** `Error` if achievement ID is not registered.

**Example:**

```typescript
if (quest.isProgressComplete('collector')) {
  await quest.unlock('collector');
}
```

---

## Reset

### `resetAll()`

```typescript
async resetAll(): Promise<void>
```

Resets all unlock and progress state.

> **Warning:** This permanently removes all unlock records and progress data. Achievement definitions are not affected.

---

## Trigger Processing

Trigger processing automates achievement updates based on application events. Instead of manually tracking progress and unlocking achievements, you emit triggers and SideQuest handles the rest.

### `emit()`

```typescript
async emit(
  trigger: string,
  payload?: TriggerPayload
): Promise<TriggerResult>
```

Emits a trigger to process all matching achievements automatically.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| `trigger` | `string` | The trigger name to emit |
| `payload.value` | `number` | Optional custom value for progress (overrides achievement default) |

**Returns:** `TriggerResult` with details of what was processed.

**Example:**

```typescript
// Simple trigger for instant unlock
await quest.emit('user:login');

// Trigger with custom value
await quest.emit('items:collected', { value: 5 });

// Multiple achievements can respond to the same trigger
quest.register({
  type: AchievementType.Trigger,
  id: 'first-item',
  name: 'First Item',
  trigger: 'item:collected',
});
quest.register({
  type: AchievementType.Incremental,
  id: 'collector',
  name: 'Collector',
  trigger: 'item:collected',
  target: 100,
});

// Both achievements are processed
const result = await quest.emit('item:collected');
console.log(result.processed); // 2
```

---

### TriggerPayload

```typescript
interface TriggerPayload {
  value?: number;       // Custom increment value
  [key: string]: unknown; // Additional metadata (not used by processor)
}
```

---

### TriggerResult

```typescript
interface TriggerResult {
  trigger: string;              // The trigger that was processed
  processed: number;            // Number of achievements processed
  unlocked: number;             // Number of achievements unlocked
  progressUpdated: number;      // Number with progress updates
  achievements: AchievementProcessResult[];
}
```

---

### AchievementProcessResult

```typescript
interface AchievementProcessResult {
  achievement: Achievement;     // The achievement
  unlocked: boolean;            // Whether it was newly unlocked
  progressUpdated: boolean;     // Whether progress changed
  previousProgress?: number;    // Progress before this trigger
  currentProgress?: number;     // Progress after this trigger
  unlockRecord?: UnlockRecord;  // Unlock details if unlocked
  progressRecord?: ProgressRecord; // Progress details if updated
  tiersUnlocked?: string[];     // For tiered: newly unlocked tier IDs
  skipped: boolean;             // Whether processing was skipped
  skipReason?: string;          // Reason for skipping
}
```

---

### How Triggers Work

Each achievement type responds to triggers differently:

| Type | Trigger Behavior |
|------|-----------------|
| **Trigger** | Immediately unlocks on first trigger |
| **Incremental** | Increments progress toward target, unlocks when reached |
| **Timed** | Uses `startTrigger` to begin timer, main trigger increments progress |
| **Streak** | Increments streak count, `resetTrigger` resets progress |
| **Tiered** | Increments progress, reports tier unlocks at each threshold |

---

### Trigger Examples

```typescript
// Trigger achievement - immediate unlock
quest.register({
  type: AchievementType.Trigger,
  id: 'welcome',
  name: 'Welcome!',
  trigger: 'app:start',
});
await quest.emit('app:start'); // Unlocks immediately

// Incremental - tracks progress
quest.register({
  type: AchievementType.Incremental,
  id: 'veteran',
  name: 'Veteran',
  trigger: 'session:complete',
  target: 100,
  increment: 1,
});
await quest.emit('session:complete'); // Progress: 0 -> 1

// Timed - time-limited challenge
quest.register({
  type: AchievementType.Timed,
  id: 'speedrun',
  name: 'Speed Runner',
  trigger: 'level:complete',
  startTrigger: 'level:start',
  target: 5,
  timeLimit: 60000, // 60 seconds
});
await quest.emit('level:start'); // Starts timer
await quest.emit('level:complete'); // Progress if within time

// Streak - consecutive actions
quest.register({
  type: AchievementType.Streak,
  id: 'daily-player',
  name: 'Dedicated',
  trigger: 'daily:login',
  resetTrigger: 'daily:missed',
  target: 7,
  maxInterval: 86400000, // 24 hours
});
await quest.emit('daily:login'); // Streak: 0 -> 1

// Tiered - multiple levels
quest.register({
  type: AchievementType.Tiered,
  id: 'collector',
  name: 'Master Collector',
  trigger: 'item:collected',
  tiers: [
    { id: 'bronze', name: 'Bronze', target: 10 },
    { id: 'silver', name: 'Silver', target: 50 },
    { id: 'gold', name: 'Gold', target: 100 },
  ],
});
const result = await quest.emit('item:collected', { value: 15 });
console.log(result.achievements[0].tiersUnlocked); // ['bronze']
```

---

## Prerequisites

Achievements can require other achievements to be unlocked before they can unlock. This enables "meta" achievements like completionist rewards or trophy hunter challenges.

### `requires`

```typescript
requires?: string[]
```

Array of achievement IDs that must be unlocked before this achievement can auto-unlock.

**Example:**

```typescript
// Requires specific achievements
quest.register({
  type: AchievementType.Trigger,
  id: 'completionist',
  name: 'Completionist',
  description: 'Complete all story achievements',
  trigger: 'never:used', // Auto-unlocks via prerequisites
  requires: ['chapter-1', 'chapter-2', 'chapter-3'],
});

// When all required achievements unlock, this auto-unlocks
await quest.unlock('chapter-1');
await quest.unlock('chapter-2');
await quest.unlock('chapter-3');
// 'completionist' is now unlocked!
```

---

### `group`

```typescript
group?: string
```

Optional group/category for organizing achievements. Used with `requiredGroup` to count unlocks from specific categories.

**Example:**

```typescript
quest.register({
  id: 'first-trade',
  group: 'trading',
  // ...
});
quest.register({
  id: 'market-master',
  group: 'trading',
  // ...
});
```

---

### `requiredUnlockCount`

```typescript
requiredUnlockCount?: number
```

Number of achievements that must be unlocked before this achievement can auto-unlock. Useful for "trophy hunter" style achievements.

**Example:**

```typescript
// Unlock 10 achievements of any kind
quest.register({
  type: AchievementType.Trigger,
  id: 'trophy-hunter',
  name: 'Trophy Hunter',
  description: 'Unlock 10 achievements',
  trigger: 'never:used',
  requiredUnlockCount: 10,
});
```

---

### `requiredGroup`

```typescript
requiredGroup?: string
```

When set with `requiredUnlockCount`, only counts achievements from this group.

**Example:**

```typescript
// Unlock 5 achievements from the 'trading' group
quest.register({
  type: AchievementType.Trigger,
  id: 'trading-master',
  name: 'Trading Master',
  description: 'Unlock 5 trading achievements',
  trigger: 'never:used',
  requiredUnlockCount: 5,
  requiredGroup: 'trading',
});
```

---

### Combining Requirements

Both `requires` and `requiredUnlockCount` can be used together. Both conditions must be met.

```typescript
quest.register({
  type: AchievementType.Trigger,
  id: 'true-completionist',
  name: 'True Completionist',
  description: 'Complete story and unlock 50 achievements',
  trigger: 'never:used',
  requires: ['story-complete', 'boss-defeated'],
  requiredUnlockCount: 50,
});
```

---

### Cascading Unlocks

Prerequisites can chain together. Unlocking one achievement may trigger a cascade of auto-unlocks.

```typescript
quest.register({
  type: AchievementType.Trigger,
  id: 'base',
  name: 'Base',
  trigger: 'base:trigger',
});
quest.register({
  type: AchievementType.Trigger,
  id: 'tier-1',
  name: 'Tier 1',
  trigger: 'never:used',
  requires: ['base'],
});
quest.register({
  type: AchievementType.Trigger,
  id: 'tier-2',
  name: 'Tier 2',
  trigger: 'never:used',
  requires: ['tier-1'],
});

// Unlocking 'base' cascades to unlock 'tier-1' and 'tier-2'
await quest.emit('base:trigger');
// All three are now unlocked!
```

---

## Type Guards

Utility functions for runtime type checking. See [Achievement Types](achievements/) for details on each type.

### `isTriggerAchievement()`

```typescript
isTriggerAchievement(achievement: Achievement): achievement is TriggerAchievement
```

### `isIncrementalAchievement()`

```typescript
isIncrementalAchievement(achievement: Achievement): achievement is IncrementalAchievement
```

### `isTimedAchievement()`

```typescript
isTimedAchievement(achievement: Achievement): achievement is TimedAchievement
```

### `isStreakAchievement()`

```typescript
isStreakAchievement(achievement: Achievement): achievement is StreakAchievement
```

### `isTieredAchievement()`

```typescript
isTieredAchievement(achievement: Achievement): achievement is TieredAchievement
```

### `isSecretAchievement()`

```typescript
isSecretAchievement(achievement: Achievement): boolean
```

### `isAchievementType()`

```typescript
isAchievementType<T extends AchievementType>(
  achievement: Achievement,
  type: T
): achievement is AchievementOfType<T>
```

Generic type guard for any achievement type.

**Example:**

```typescript
if (isAchievementType(achievement, AchievementType.Streak)) {
  console.log(achievement.maxInterval); // TypeScript knows this is StreakAchievement
}
```

---

## Utility Functions

### `hasProgress()`

```typescript
hasProgress(achievement: Achievement): achievement is ProgressAchievement
```

Checks if an achievement tracks progress (all types except Trigger).

### `getMaxTarget()`

```typescript
getMaxTarget(achievement: ProgressAchievement): number
```

Gets the maximum target for an achievement. For tiered achievements, returns the highest tier's target.

**Example:**

```typescript
if (hasProgress(achievement)) {
  const max = getMaxTarget(achievement);
  console.log(`Target: ${max}`);
}
```
