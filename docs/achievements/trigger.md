# Trigger Achievement

The simplest achievement type - unlocks when a single event occurs.

## Overview

- **Use Case:** One-time actions or milestones
- **Progress:** None (binary unlock)
- **Complexity:** Lowest

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface TriggerAchievement extends BaseAchievement {
  type: AchievementType.Trigger;
  trigger: string;  // Event name that unlocks this achievement
}
```

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Trigger` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event name that unlocks this achievement |

Plus all [base properties](achievements/#base-properties).

## Example

```typescript
import { AchievementType, TriggerAchievement } from 'sidequest';

const firstLogin: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
  points: 10,
};

const tutorialComplete: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'tutorial-complete',
  name: 'Ready to Go',
  description: 'Complete the tutorial',
  trigger: 'tutorial:complete',
  points: 25,
  icon: 'graduation-cap',
};
```

## Use Cases

- **First-time actions:** First login, first purchase, first post
- **Milestone events:** Account creation, email verification
- **Discovery:** Finding easter eggs, visiting special pages
- **Completions:** Finishing tutorials, completing onboarding

## When to Use Something Else

| Scenario | Better Choice |
|----------|---------------|
| Need to track how many times | [Incremental](achievements/incremental.md) |
| Must happen within time limit | [Timed](achievements/timed.md) |
| Requires consecutive actions | [Streak](achievements/streak.md) |
| Want multiple levels | [Tiered](achievements/tiered.md) |

## Type Guard

```typescript
import { Achievement, isTriggerAchievement } from 'sidequest';

function process(achievement: Achievement) {
  if (isTriggerAchievement(achievement)) {
    console.log(`Listening for: ${achievement.trigger}`);
  }
}
```
