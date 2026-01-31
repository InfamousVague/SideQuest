# Timed Achievement

Achievement that must be completed within a time limit.

## Overview

- **Use Case:** Time-limited challenges
- **Progress:** Cumulative with expiration
- **Complexity:** Medium

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface TimedAchievement extends BaseAchievement {
  type: AchievementType.Timed;
  trigger: string;       // Event that increments progress
  target: number;        // Goal to reach for unlock
  timeLimit: number;     // Time limit in milliseconds
  startTrigger?: string; // Event that starts the timer
  increment?: number;    // Amount per event (default: 1)
}
```

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Timed` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event that increments progress |
| `target` | `number` | Yes | Target value to unlock |
| `timeLimit` | `number` | Yes | Time limit in milliseconds |
| `startTrigger` | `string` | No | Event that starts timer (default: first trigger) |
| `increment` | `number` | No | Amount to add per event (default: 1) |

Plus all [base properties](achievements/#base-properties).

## Examples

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
  startTrigger: 'game:start',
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

### Daily Challenge

```typescript
const morningRoutine: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'morning-routine',
  name: 'Morning Routine',
  description: 'Complete 3 tasks within 1 hour of logging in',
  trigger: 'task:complete',
  target: 3,
  timeLimit: 60 * 60 * 1000, // 1 hour
  startTrigger: 'user:login',
};
```

## Time Constants

For readability, consider using constants:

```typescript
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

const achievement: TimedAchievement = {
  // ...
  timeLimit: 5 * MINUTE,
};
```

## Timer Behavior

| Scenario | Behavior |
|----------|----------|
| `startTrigger` defined | Timer starts when `startTrigger` fires |
| No `startTrigger` | Timer starts on first `trigger` event |
| Target reached in time | Achievement unlocks |
| Time expires | Progress resets, can retry |

## Use Cases

- **Speed challenges:** Complete X actions in Y time
- **Session goals:** Achieve something before timeout
- **Rush events:** Limited-time opportunities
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

function process(achievement: Achievement) {
  if (isTimedAchievement(achievement)) {
    const minutes = achievement.timeLimit / 60000;
    console.log(`Complete in ${minutes} minutes`);
  }
}
```
