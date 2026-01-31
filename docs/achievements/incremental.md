# Incremental Achievement

Tracks cumulative progress toward a target goal.

## Overview

- **Use Case:** Counting actions over time
- **Progress:** Cumulative (never resets)
- **Complexity:** Low

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface IncrementalAchievement extends BaseAchievement {
  type: AchievementType.Incremental;
  trigger: string;     // Event that increments progress
  target: number;      // Goal to reach for unlock
  increment?: number;  // Amount per event (default: 1)
}
```

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Incremental` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event that increments progress |
| `target` | `number` | Yes | Target value to unlock |
| `increment` | `number` | No | Amount to add per event (default: 1) |

Plus all [base properties](achievements/#base-properties).

## Examples

### Basic Counter

```typescript
import { AchievementType, IncrementalAchievement } from 'sidequest';

const collector: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'item-collector',
  name: 'Collector',
  description: 'Collect 100 items',
  trigger: 'item:collected',
  target: 100,
  points: 50,
};
```

### Custom Increment

```typescript
const bigSpender: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'big-spender',
  name: 'Big Spender',
  description: 'Spend $1000 total',
  trigger: 'purchase:complete',
  target: 1000,
  increment: 0,  // Will use event payload for amount
};

// When triggering, pass the amount:
// quest.trigger('purchase:complete', { value: 49.99 });
```

### Milestone Series

```typescript
const posts10: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'posts-10',
  name: 'Getting Started',
  description: 'Create 10 posts',
  trigger: 'post:created',
  target: 10,
};

const posts100: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'posts-100',
  name: 'Prolific Writer',
  description: 'Create 100 posts',
  trigger: 'post:created',
  target: 100,
};
```

> **Tip:** For related milestones, consider using [Tiered](achievements/tiered.md) achievements instead.

## Use Cases

- **Collection:** Items collected, cards unlocked, badges earned
- **Activity:** Posts created, comments made, sessions completed
- **Spending:** Total purchases, points spent, currency earned
- **Engagement:** Pages viewed, features used, days active

## When to Use Something Else

| Scenario | Better Choice |
|----------|---------------|
| Single action unlock | [Trigger](achievements/trigger.md) |
| Must complete in time | [Timed](achievements/timed.md) |
| Consecutive actions required | [Streak](achievements/streak.md) |
| Multiple milestone levels | [Tiered](achievements/tiered.md) |

## Type Guard

```typescript
import { Achievement, isIncrementalAchievement } from 'sidequest';

function process(achievement: Achievement) {
  if (isIncrementalAchievement(achievement)) {
    console.log(`Progress toward ${achievement.target}`);
  }
}
```
