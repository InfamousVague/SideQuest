# Achievement Types

SideQuest supports multiple achievement types to cover common gamification patterns. Each type has specific properties and behaviors suited to different use cases.

## Available Types

| Type | Use Case | Key Feature |
|------|----------|-------------|
| [Trigger](achievements/trigger.md) | One-time events | Unlocks on single event |
| [Incremental](achievements/incremental.md) | Cumulative progress | Tracks progress toward goal |
| [Timed](achievements/timed.md) | Time-limited challenges | Must complete within time limit |
| [Streak](achievements/streak.md) | Consecutive actions | Resets if chain breaks |
| [Tiered](achievements/tiered.md) | Multi-level rankings | Bronze/Silver/Gold progression |

## AchievementType Enum

All achievement types are identified by the `AchievementType` enum:

```typescript
import { AchievementType } from 'sidequest';

enum AchievementType {
  Trigger = 'trigger',
  Incremental = 'incremental',
  Timed = 'timed',
  Streak = 'streak',
  Tiered = 'tiered',
}
```

## Base Properties

All achievement types share these common properties:

```typescript
interface BaseAchievement {
  id: string;           // Unique identifier
  name: string;         // Display name
  description: string;  // How to earn it
  icon?: string;        // Icon identifier or URL
  points?: number;      // Points awarded on unlock
  secret?: boolean;     // Hidden until unlocked
  secretName?: string;  // Name shown before unlock (if secret)
  secretDescription?: string;  // Description shown before unlock
  metadata?: Record<string, unknown>;  // Custom data
}
```

## Secret Achievements

Any achievement type can be marked as secret by setting `secret: true`. Secret achievements are hidden from users until unlocked:

```typescript
const hiddenGem: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'hidden-gem',
  name: 'Hidden Gem',
  description: 'Found the secret area',
  trigger: 'secret:found',
  secret: true,
  secretName: '???',
  secretDescription: 'This achievement is a mystery...',
};
```

## Type Guards

SideQuest provides type guards for runtime type checking:

```typescript
import {
  Achievement,
  isTriggerAchievement,
  isStreakAchievement,
  isSecretAchievement,
  hasProgress,
} from 'sidequest';

function handleAchievement(achievement: Achievement) {
  if (isTriggerAchievement(achievement)) {
    console.log(`Trigger: ${achievement.trigger}`);
  }

  if (hasProgress(achievement)) {
    // Works for incremental, timed, streak, and tiered
    console.log('This achievement tracks progress');
  }

  if (isSecretAchievement(achievement)) {
    console.log('Shhh... it\'s a secret!');
  }
}
```

## Choosing an Achievement Type

| If you want to... | Use |
|-------------------|-----|
| Reward a single action | [Trigger](achievements/trigger.md) |
| Track cumulative progress | [Incremental](achievements/incremental.md) |
| Create time-based challenges | [Timed](achievements/timed.md) |
| Encourage daily/regular engagement | [Streak](achievements/streak.md) |
| Provide progressive milestones | [Tiered](achievements/tiered.md) |
