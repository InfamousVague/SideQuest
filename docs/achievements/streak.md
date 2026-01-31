# Streak Achievement

Tracks consecutive actions without breaking the chain.

## Overview

- **Use Case:** Encouraging regular engagement
- **Progress:** Resets on break
- **Complexity:** Medium

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface StreakAchievement extends BaseAchievement {
  type: AchievementType.Streak;
  trigger: string;        // Event that increments streak
  target: number;         // Streak length for unlock
  resetTrigger?: string;  // Event that breaks the streak
  maxInterval?: number;   // Max time between events (ms)
}
```

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Streak` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event that increments the streak |
| `target` | `number` | Yes | Streak length required to unlock |
| `resetTrigger` | `string` | No | Event that resets streak to zero |
| `maxInterval` | `number` | No | Max milliseconds between events before reset |

Plus all [base properties](achievements/#base-properties).

## Examples

### Daily Login Streak

```typescript
import { AchievementType, StreakAchievement } from 'sidequest';

const dailyWarrior: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'daily-warrior',
  name: 'Daily Warrior',
  description: 'Log in 7 days in a row',
  trigger: 'daily:login',
  target: 7,
  maxInterval: 48 * 60 * 60 * 1000, // 48 hour grace period
  points: 50,
};
```

### Win Streak

```typescript
const hotStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'hot-streak',
  name: 'Hot Streak',
  description: 'Complete 5 challenges in a row',
  trigger: 'challenge:complete',
  target: 5,
  resetTrigger: 'challenge:fail',
  points: 75,
};
```

### Workout Consistency

```typescript
const fitnessStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'fitness-streak',
  name: 'Fitness Fanatic',
  description: 'Work out 30 days in a row',
  trigger: 'workout:complete',
  target: 30,
  maxInterval: 36 * 60 * 60 * 1000, // 36 hours
  icon: 'dumbbell',
};
```

## Reset Behavior

Streaks can reset in two ways:

### 1. Reset Trigger

When `resetTrigger` is defined, the streak resets to zero when that event fires:

```typescript
{
  trigger: 'challenge:complete',
  resetTrigger: 'challenge:fail',  // Failing breaks the streak
}
```

### 2. Max Interval

When `maxInterval` is defined, the streak resets if too much time passes:

```typescript
{
  trigger: 'daily:login',
  maxInterval: 48 * 60 * 60 * 1000,  // Must login within 48 hours
}
```

### Combined

Both can be used together:

```typescript
{
  trigger: 'exercise:complete',
  resetTrigger: 'rest-day:taken',  // Taking a rest day breaks it
  maxInterval: 36 * 60 * 60 * 1000, // Or missing 36 hours
}
```

## Grace Period Tips

For daily streaks, consider a generous grace period to account for timezone differences and user schedules:

| Frequency | Suggested Max Interval |
|-----------|------------------------|
| Daily | 36-48 hours |
| Weekly | 8-9 days |
| Hourly | 90-120 minutes |

## Use Cases

- **Daily engagement:** Login streaks, daily challenges
- **Consistency:** Workout streaks, learning streaks
- **Performance:** Win streaks, error-free streaks
- **Habits:** Reading streaks, meditation streaks

## When to Use Something Else

| Scenario | Better Choice |
|----------|---------------|
| Cumulative count (no reset) | [Incremental](achievements/incremental.md) |
| One-time event | [Trigger](achievements/trigger.md) |
| Time limit to complete | [Timed](achievements/timed.md) |
| Multiple milestone levels | [Tiered](achievements/tiered.md) |

## Type Guard

```typescript
import { Achievement, isStreakAchievement } from 'sidequest';

function process(achievement: Achievement) {
  if (isStreakAchievement(achievement)) {
    console.log(`Build a ${achievement.target}-day streak!`);
    if (achievement.maxInterval) {
      const hours = achievement.maxInterval / (60 * 60 * 1000);
      console.log(`Don't miss more than ${hours} hours!`);
    }
  }
}
```
