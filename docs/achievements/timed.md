# Timed Achievement

Achievement that must be completed within a time limit or before a deadline.

## Overview

- **Use Case:** Time-limited challenges, event-based goals
- **Progress:** Cumulative with expiration
- **Complexity:** Medium

## Two Modes

Timed achievements support two constraint modes:

| Mode | Property | Description |
|------|----------|-------------|
| **Duration** | `timeLimit` | Complete within X milliseconds of starting |
| **Deadline** | `deadline` | Complete before an absolute timestamp |

Both can be combined - the achievement fails if either constraint is violated.

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface TimedAchievement extends BaseAchievement {
  type: AchievementType.Timed;
  trigger: string;       // Event that increments progress
  target: number;        // Goal to reach for unlock
  timeLimit?: number;    // Duration in milliseconds
  deadline?: number;     // Absolute timestamp (ms since epoch)
  startTrigger?: string; // Event that starts the duration timer
  increment?: number;    // Amount per event (default: 1)
}
```

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Timed` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event that increments progress |
| `target` | `number` | Yes | Target value to unlock |
| `timeLimit` | `number` | No* | Duration limit in milliseconds |
| `deadline` | `number` | No* | Absolute timestamp for deadline |
| `startTrigger` | `string` | No | Event that starts duration timer |
| `increment` | `number` | No | Amount to add per event (default: 1) |

*At least one of `timeLimit` or `deadline` must be specified.

Plus all [base properties](achievements/#base-properties).

## Duration Mode Examples

### Speed Run

```typescript
import { AchievementType, TimedAchievement } from 'sidequest';

const speedRunner: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'speed-runner',
  name: 'Speed Runner',
  description: 'Complete 10 levels in under 5 minutes',
  trigger: 'level:complete',
  target: 10,
  timeLimit: 5 * 60 * 1000, // 5 minutes
  startTrigger: 'session:start',
  points: 100,
};
```

### Quick Actions

```typescript
const quickDraw: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'quick-draw',
  name: 'Quick Draw',
  description: 'Make 5 trades in 60 seconds',
  trigger: 'trade:executed',
  target: 5,
  timeLimit: 60 * 1000, // 60 seconds
  // No startTrigger - timer starts on first trade
};
```

## Deadline Mode Examples

### Event Achievement

```typescript
const holidayEvent: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'holiday-spirit',
  name: 'Holiday Spirit',
  description: 'Collect 100 snowflakes before the event ends',
  trigger: 'snowflake:collect',
  target: 100,
  deadline: new Date('2024-12-31T23:59:59').getTime(),
  icon: '❄️',
};
```

### Daily Challenge

```typescript
// Get midnight tonight as deadline
function getMidnightTimestamp(): number {
  const tomorrow = new Date();
  tomorrow.setHours(24, 0, 0, 0);
  return tomorrow.getTime();
}

const dailyGoal: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'daily-goal',
  name: 'Daily Goal',
  description: 'Complete 10 tasks before midnight',
  trigger: 'task:complete',
  target: 10,
  deadline: getMidnightTimestamp(),
};
```

### Weekend Event

```typescript
const weekendWarrior: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'weekend-warrior',
  name: 'Weekend Warrior',
  description: 'Earn 500 points this weekend',
  trigger: 'points:earned',
  target: 500,
  deadline: new Date('2024-03-03T23:59:59').getTime(), // Sunday night
  increment: 1, // payload.value used for actual points
};
```

## Combined Mode Example

Use both constraints when you need a duration limit AND a hard deadline:

```typescript
const dailySpeedChallenge: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'daily-speed-challenge',
  name: 'Daily Speed Challenge',
  description: 'Complete 5 puzzles in 10 minutes (resets at midnight)',
  trigger: 'puzzle:complete',
  startTrigger: 'challenge:start',
  target: 5,
  timeLimit: 10 * 60 * 1000, // Must complete within 10 minutes of starting
  deadline: getMidnightTimestamp(), // AND before midnight
};
```

## Time Constants

For readability, consider using constants:

```typescript
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const achievement: TimedAchievement = {
  // ...
  timeLimit: 5 * MINUTE,
};
```

## Timer Behavior

### Duration Mode (`timeLimit`)

| Scenario | Behavior |
|----------|----------|
| `startTrigger` defined | Timer starts when `startTrigger` fires |
| No `startTrigger` | Timer starts on first `trigger` event |
| Target reached in time | Achievement unlocks |
| Time expires | Progress resets, can retry |

### Deadline Mode (`deadline`)

| Scenario | Behavior |
|----------|----------|
| Before deadline | Progress accumulates normally |
| Target reached before deadline | Achievement unlocks |
| Deadline passes | Progress resets, achievement unavailable |

## Use Cases

- **Speed challenges:** Complete X actions in Y time
- **Event goals:** Achieve something before event ends
- **Daily/weekly challenges:** Reset at specific times
- **Limited-time offers:** Complete before expiration
- **Skill tests:** Prove proficiency under pressure

## When to Use Something Else

| Scenario | Better Choice |
|----------|---------------|
| No time constraint needed | [Incremental](achievements/incremental.md) |
| One-time event | [Trigger](achievements/trigger.md) |
| Daily consistency | [Streak](achievements/streak.md) |
| Multiple levels | [Tiered](achievements/tiered.md) |

## Type Guard

```typescript
import { Achievement, isTimedAchievement } from 'sidequest';

function displayTimeInfo(achievement: Achievement) {
  if (isTimedAchievement(achievement)) {
    if (achievement.timeLimit) {
      const minutes = achievement.timeLimit / 60000;
      console.log(`Complete in ${minutes} minutes`);
    }
    if (achievement.deadline) {
      const deadline = new Date(achievement.deadline);
      console.log(`Complete before ${deadline.toLocaleString()}`);
    }
  }
}
```
