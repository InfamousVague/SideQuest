# Tiered Achievement

Achievement with multiple levels that unlock progressively.

## Overview

- **Use Case:** Progressive milestones with distinct ranks
- **Progress:** Cumulative across tiers
- **Complexity:** Medium

## Interface

```typescript
import { AchievementType, BaseAchievement } from 'sidequest';

interface AchievementTier {
  id: string;       // Unique tier identifier
  name: string;     // Display name (e.g., "Bronze")
  target: number;   // Target value for this tier
  points?: number;  // Points for reaching this tier
  icon?: string;    // Tier-specific icon
}

interface TieredAchievement extends BaseAchievement {
  type: AchievementType.Tiered;
  trigger: string;          // Event that increments progress
  tiers: AchievementTier[]; // Ordered array of tiers
  increment?: number;       // Amount per event (default: 1)
}
```

## Properties

### TieredAchievement

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `AchievementType.Tiered` | Yes | Achievement type discriminator |
| `trigger` | `string` | Yes | Event that increments progress |
| `tiers` | `AchievementTier[]` | Yes | Array of tiers (lowest to highest) |
| `increment` | `number` | No | Amount to add per event (default: 1) |

Plus all [base properties](achievements/#base-properties).

### AchievementTier

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `string` | Yes | Unique identifier for this tier |
| `name` | `string` | Yes | Display name |
| `target` | `number` | Yes | Target value to reach this tier |
| `points` | `number` | No | Points awarded for this tier |
| `icon` | `string` | No | Tier-specific icon |

## Examples

### Bronze/Silver/Gold

```typescript
import { AchievementType, TieredAchievement } from 'sidequest';

const collector: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'collector',
  name: 'Collector',
  description: 'Collect items to rank up',
  trigger: 'item:collected',
  tiers: [
    { id: 'bronze', name: 'Bronze Collector', target: 10, points: 10, icon: 'medal-bronze' },
    { id: 'silver', name: 'Silver Collector', target: 50, points: 25, icon: 'medal-silver' },
    { id: 'gold', name: 'Gold Collector', target: 100, points: 50, icon: 'medal-gold' },
  ],
};
```

### Roman Numerals

```typescript
const veteran: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'veteran',
  name: 'Veteran',
  description: 'Complete missions to rank up',
  trigger: 'mission:complete',
  tiers: [
    { id: 'i', name: 'Veteran I', target: 5, points: 10 },
    { id: 'ii', name: 'Veteran II', target: 15, points: 20 },
    { id: 'iii', name: 'Veteran III', target: 30, points: 30 },
    { id: 'iv', name: 'Veteran IV', target: 50, points: 50 },
    { id: 'v', name: 'Veteran V', target: 100, points: 100 },
  ],
};
```

### Star Ratings

```typescript
const reviewer: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'reviewer',
  name: 'Reviewer',
  description: 'Write reviews to earn stars',
  trigger: 'review:submitted',
  tiers: [
    { id: '1star', name: 'Novice Reviewer', target: 1, icon: 'star' },
    { id: '2star', name: 'Regular Reviewer', target: 5, icon: 'star-2' },
    { id: '3star', name: 'Active Reviewer', target: 15, icon: 'star-3' },
    { id: '4star', name: 'Expert Reviewer', target: 30, icon: 'star-4' },
    { id: '5star', name: 'Master Reviewer', target: 50, icon: 'star-5' },
  ],
};
```

## Tier Order

Tiers should be ordered from lowest to highest target:

```typescript
// Correct
tiers: [
  { id: 'bronze', target: 10 },
  { id: 'silver', target: 50 },
  { id: 'gold', target: 100 },
]

// Incorrect - will cause unexpected behavior
tiers: [
  { id: 'gold', target: 100 },
  { id: 'bronze', target: 10 },
  { id: 'silver', target: 50 },
]
```

## Tiered vs Multiple Incremental

Use tiered achievements when tiers are related and share a single progress bar:

```typescript
// Good: Single tiered achievement
const collector: TieredAchievement = {
  id: 'collector',
  tiers: [
    { id: 'bronze', target: 10 },
    { id: 'silver', target: 50 },
    { id: 'gold', target: 100 },
  ],
};

// Less ideal: Three separate achievements
const collector10: IncrementalAchievement = { id: 'collector-10', target: 10 };
const collector50: IncrementalAchievement = { id: 'collector-50', target: 50 };
const collector100: IncrementalAchievement = { id: 'collector-100', target: 100 };
```

Tiered achievements provide:
- Single progress tracking
- Clear visual progression
- Grouped display in UI
- Tier-specific rewards

## Utility: Get Max Target

```typescript
import { getMaxTarget, TieredAchievement } from 'sidequest';

const maxTarget = getMaxTarget(collector);
console.log(`Max tier requires ${maxTarget} items`); // 100
```

## Use Cases

- **Ranks:** Bronze/Silver/Gold, I/II/III/IV/V
- **Levels:** Beginner/Intermediate/Expert/Master
- **Stars:** 1-5 star ratings
- **Prestige:** Multiple prestige levels

## When to Use Something Else

| Scenario | Better Choice |
|----------|---------------|
| Single milestone | [Incremental](achievements/incremental.md) |
| Unrelated achievements | Separate achievements |
| One-time event | [Trigger](achievements/trigger.md) |
| Time constraint | [Timed](achievements/timed.md) |
| Consecutive actions | [Streak](achievements/streak.md) |

## Type Guard

```typescript
import { Achievement, isTieredAchievement } from 'sidequest';

function process(achievement: Achievement) {
  if (isTieredAchievement(achievement)) {
    console.log(`${achievement.tiers.length} tiers available`);
    achievement.tiers.forEach(tier => {
      console.log(`${tier.name}: ${tier.target} required`);
    });
  }
}
```
