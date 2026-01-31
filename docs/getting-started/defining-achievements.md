# Defining Achievements

This guide covers how to organize and import achievement definitions in your project.

## File Organization

A recommended structure for organizing achievements:

```
src/
└── achievements/
    ├── index.ts        # Re-exports everything
    ├── trigger.ts      # Trigger achievements
    ├── incremental.ts  # Incremental achievements
    ├── timed.ts        # Timed achievements
    ├── streak.ts       # Streak achievements
    └── tiered.ts       # Tiered achievements
```

## Defining Achievements

Each file exports typed achievement definitions:

```typescript
// src/achievements/trigger.ts
import { AchievementType, type TriggerAchievement } from 'sidequest';

export const firstLogin: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
  points: 10,
};

export const profileComplete: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'profile-complete',
  name: 'Looking Good',
  description: 'Complete your profile',
  trigger: 'profile:complete',
  points: 25,
};

// Export as array for easy registration
export const triggerAchievements: TriggerAchievement[] = [
  firstLogin,
  profileComplete,
];
```

## Creating an Index File

Combine all achievements in an index file:

```typescript
// src/achievements/index.ts
import type { Achievement } from 'sidequest';

export * from './trigger.js';
export * from './incremental.js';
export * from './streak.js';

import { triggerAchievements } from './trigger.js';
import { incrementalAchievements } from './incremental.js';
import { streakAchievements } from './streak.js';

export const allAchievements: Achievement[] = [
  ...triggerAchievements,
  ...incrementalAchievements,
  ...streakAchievements,
];
```

## Importing and Registering

### Import All Achievements

```typescript
import { SideQuest, localStorageAdapter } from 'sidequest';
import { allAchievements } from './achievements/index.js';

const quest = new SideQuest({
  storage: localStorageAdapter,
});

await quest.ready;

// Register everything at once
quest.registerAll(allAchievements);
```

### Import Specific Achievements

```typescript
import { firstLogin, dailyWarrior, collectorRanks } from './achievements/index.js';

// Register only what you need
quest.register(firstLogin);
quest.register(dailyWarrior);
quest.register(collectorRanks);
```

### Import by Type

```typescript
import { triggerAchievements, streakAchievements } from './achievements/index.js';

quest.registerAll(triggerAchievements);
quest.registerAll(streakAchievements);
```

## Time Constants

For timed and streak achievements, define time constants for readability:

```typescript
// src/achievements/constants.ts
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// Usage
import { MINUTE, HOUR, DAY } from './constants.js';

const speedRunner: TimedAchievement = {
  // ...
  timeLimit: 5 * MINUTE,
};

const dailyStreak: StreakAchievement = {
  // ...
  maxInterval: 48 * HOUR, // 2-day grace period
};
```

## Best Practices

### Use Descriptive IDs

```typescript
// Good - descriptive and namespaced
id: 'social-first-friend'
id: 'combat-enemy-slayer-100'
id: 'daily-login-streak-7'

// Avoid - too generic
id: 'achievement1'
id: 'streak'
```

### Group Related Achievements

Keep related achievements in the same file:

```typescript
// src/achievements/social.ts
export const firstFriend: TriggerAchievement = { /* ... */ };
export const socialButterfly: IncrementalAchievement = { /* ... */ };
export const influencerRanks: TieredAchievement = { /* ... */ };
```

### Use Type-Specific Files for Large Projects

For projects with many achievements, organize by type:

```
achievements/
├── trigger/
│   ├── onboarding.ts
│   ├── discovery.ts
│   └── index.ts
├── incremental/
│   ├── collection.ts
│   ├── social.ts
│   └── index.ts
└── index.ts
```

## Example Project

See the `examples/` folder in the SideQuest repository for complete examples:

- `examples/achievements/` - Achievement definitions by type
- `examples/basic-usage.ts` - How to import and register achievements
