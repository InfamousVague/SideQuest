# Quest System

SideQuest provides a Quest system via `sidequest/quest` for creating multi-step progressions built on top of achievements.

## Installation

The Quest system is included in the main package:

```bash
npm install sidequest
```

## Quick Start

```typescript
import { SideQuest, AchievementType, localStorageAdapter } from 'sidequest';
import { QuestManager } from 'sidequest/quest';

// Create SideQuest instance
const sidequest = new SideQuest({ storage: localStorageAdapter });

// Create QuestManager
const questManager = new QuestManager({
  sideQuest: sidequest,
  storage: localStorageAdapter,
});

await questManager.ready;

// Register achievements
sidequest.registerAll([
  {
    type: AchievementType.Incremental,
    id: 'gather-berries-5',
    name: 'Berry Picker',
    trigger: 'berry:gather',
    target: 5,
  },
  {
    type: AchievementType.Incremental,
    id: 'gather-berries-10',
    name: 'Berry Collector',
    trigger: 'berry:gather',
    target: 10,
  },
]);

// Register quest
questManager.registerQuest({
  id: 'forager-quest',
  name: 'The Forager',
  description: 'Learn to gather resources',
  steps: [
    {
      id: 'step-1',
      name: 'First Harvest',
      description: 'Gather 5 berries',
      achievements: [{ achievementId: 'gather-berries-5' }],
    },
    {
      id: 'step-2',
      name: 'Keep Gathering',
      description: 'Gather 10 more berries',
      achievements: [{ achievementId: 'gather-berries-10' }],
    },
  ],
});

// Start quest
await questManager.startQuest('forager-quest');

// Emit triggers - only active step achievements respond
await questManager.emit('berry:gather');
```

## Concepts

### Quests

A quest is a multi-step progression with ordered steps that must be completed sequentially.

```typescript
interface Quest {
  id: string;
  name: string;
  description: string;
  steps: QuestStep[];
  icon?: string;
  points?: number;
  repeatable?: boolean;
  requires?: string[];      // Prerequisite quest IDs
  group?: string;
  secret?: boolean;
  metadata?: Record<string, unknown>;
}
```

### Quest Steps

Each step contains one or more achievements that must be completed before the next step becomes active.

```typescript
interface QuestStep {
  id: string;
  name: string;
  description: string;
  achievements: QuestStepAchievement[];
  requiredCount?: number;   // For "complete X of Y" steps
  icon?: string;
  points?: number;
  metadata?: Record<string, unknown>;
}

interface QuestStepAchievement {
  achievementId: string;
  required?: boolean;       // Defaults to true
}
```

### Step Visibility

- Achievements in **locked** steps (future steps) are hidden and don't respond to triggers
- Achievements in the **active** step are visible and respond to triggers
- Achievements in **completed** steps remain visible but don't re-process

## API Reference

### QuestManager

```typescript
const questManager = new QuestManager({
  sideQuest: sidequest,
  storage: localStorageAdapter,
  storageKey?: 'my-quest-state', // Optional custom storage key
});

await questManager.ready;
```

### Registration

```typescript
// Register quests
questManager.registerQuest(quest);
questManager.registerQuests([quest1, quest2]);
questManager.unregisterQuest('quest-id');

// Get quests
questManager.getQuest('quest-id');
questManager.getAllQuests();
questManager.getQuestsByGroup('main-story');
```

### Quest Lifecycle

```typescript
// Start a quest
await questManager.startQuest('quest-id');

// Abandon in-progress quest
await questManager.abandonQuest('quest-id');

// Reset completed repeatable quest
await questManager.resetQuest('quest-id');
```

### State Queries

```typescript
// Quest state
questManager.getQuestState('quest-id');
questManager.isQuestStarted('quest-id');
questManager.isQuestInProgress('quest-id');
questManager.isQuestCompleted('quest-id');

// Step state
questManager.getCurrentStep('quest-id');
questManager.getCurrentStepIndex('quest-id');
questManager.isStepActive('quest-id', 'step-id');
questManager.isStepCompleted('quest-id', 'step-id');

// Achievement visibility
questManager.isAchievementVisible('achievement-id');
questManager.isAchievementActive('achievement-id');
questManager.getActiveAchievements();
questManager.getVisibleAchievements();

// Available quests
questManager.getAvailableQuests();
questManager.getInProgressQuests();
questManager.getCompletedQuests();
```

### Trigger Processing

```typescript
// Emit triggers through QuestManager to filter inactive achievements
await questManager.emit('trigger-name', { value: 1 });
```

### Events

```typescript
questManager.on('quest:started', ({ quest, timestamp }) => {
  console.log(`Started: ${quest.name}`);
});

questManager.on('quest:step:activated', ({ quest, step, stepIndex }) => {
  console.log(`Step ${stepIndex + 1}: ${step.name}`);
});

questManager.on('quest:step:achievement:completed', ({ quest, step, achievement, remainingCount }) => {
  console.log(`${achievement.name} completed! ${remainingCount} remaining`);
});

questManager.on('quest:step:completed', ({ quest, step, isFinalStep }) => {
  console.log(`Completed step: ${step.name}`);
});

questManager.on('quest:completed', ({ quest, duration, completionCount }) => {
  console.log(`Quest complete: ${quest.name}`);
});

questManager.on('quest:reset', ({ quest, previousCompletionCount }) => {
  console.log(`Quest reset: ${quest.name}`);
});

questManager.on('quest:abandoned', ({ quest, stepsCompleted }) => {
  console.log(`Quest abandoned: ${quest.name}`);
});
```

## Examples

### Multi-Tier Quest

Each step can have its own achievements with fresh progress:

```typescript
sidequest.registerAll([
  {
    type: AchievementType.Incremental,
    id: 'collect-coins-10',
    trigger: 'coin:collect',
    target: 10,
  },
  {
    type: AchievementType.Incremental,
    id: 'collect-coins-25',
    trigger: 'coin:collect',
    target: 25,
  },
  {
    type: AchievementType.Incremental,
    id: 'collect-coins-50',
    trigger: 'coin:collect',
    target: 50,
  },
]);

questManager.registerQuest({
  id: 'coin-collector',
  name: 'Coin Collector',
  description: 'Become a master coin collector',
  steps: [
    {
      id: 'bronze',
      name: 'Bronze Collector',
      description: 'Collect 10 coins',
      achievements: [{ achievementId: 'collect-coins-10' }],
    },
    {
      id: 'silver',
      name: 'Silver Collector',
      description: 'Collect 25 more coins',
      achievements: [{ achievementId: 'collect-coins-25' }],
    },
    {
      id: 'gold',
      name: 'Gold Collector',
      description: 'Collect 50 more coins',
      achievements: [{ achievementId: 'collect-coins-50' }],
    },
  ],
});
```

### Multi-Achievement Steps

Steps can require multiple achievements:

```typescript
questManager.registerQuest({
  id: 'onboarding',
  name: 'Getting Started',
  description: 'Complete the onboarding process',
  steps: [
    {
      id: 'step-1',
      name: 'Setup',
      description: 'Complete your profile and preferences',
      achievements: [
        { achievementId: 'complete-profile' },
        { achievementId: 'set-preferences' },
      ],
    },
  ],
});
```

### Optional Achievements

Mark achievements as optional bonuses:

```typescript
questManager.registerQuest({
  id: 'tutorial',
  name: 'Tutorial',
  description: 'Learn the basics',
  steps: [
    {
      id: 'step-1',
      name: 'First Steps',
      description: 'Complete required tasks, bonus optional',
      achievements: [
        { achievementId: 'required-task', required: true },
        { achievementId: 'bonus-task', required: false },
      ],
    },
  ],
});
```

### "Complete X of Y" Steps

Use `requiredCount` for flexible completion:

```typescript
questManager.registerQuest({
  id: 'daily-challenge',
  name: 'Daily Challenge',
  description: 'Complete any 2 of 3 tasks',
  steps: [
    {
      id: 'step-1',
      name: 'Choose Your Path',
      description: 'Complete any 2 tasks',
      achievements: [
        { achievementId: 'task-a' },
        { achievementId: 'task-b' },
        { achievementId: 'task-c' },
      ],
      requiredCount: 2,
    },
  ],
});
```

### Quest Prerequisites

Chain quests together:

```typescript
questManager.registerQuests([
  {
    id: 'chapter-1',
    name: 'Chapter 1: The Beginning',
    description: 'Start your journey',
    steps: [/* ... */],
  },
  {
    id: 'chapter-2',
    name: 'Chapter 2: The Journey',
    description: 'Continue your adventure',
    requires: ['chapter-1'],
    steps: [/* ... */],
  },
]);
```

### Repeatable Quests

Allow quests to be completed multiple times:

```typescript
questManager.registerQuest({
  id: 'daily-login',
  name: 'Daily Login Bonus',
  description: 'Complete daily for rewards',
  repeatable: true,
  steps: [
    {
      id: 'step-1',
      name: 'Log In',
      description: 'Log in today',
      achievements: [{ achievementId: 'daily-login-achievement' }],
    },
  ],
});

// After completion
await questManager.resetQuest('daily-login');
await questManager.startQuest('daily-login');
```

### Toast Notifications

```typescript
questManager.on('quest:step:completed', ({ quest, step, isFinalStep }) => {
  if (isFinalStep) {
    showToast(`Quest Complete: ${quest.name}!`);
  } else {
    showToast(`Step Complete: ${step.name}`);
  }
});

questManager.on('quest:step:achievement:completed', ({ achievement, remainingCount }) => {
  showToast(`${achievement.name} - ${remainingCount} tasks remaining`);
});
```

## Status Enums

### QuestStatus

```typescript
enum QuestStatus {
  NotStarted = 'not_started',
  InProgress = 'in_progress',
  Completed = 'completed',
  Abandoned = 'abandoned',
}
```

### QuestStepStatus

```typescript
enum QuestStepStatus {
  Locked = 'locked',
  Active = 'active',
  Completed = 'completed',
}
```

## State Persistence

Quest state is persisted separately from achievement state. Both use the same storage adapter but different keys:

- SideQuest state: `sidequest_state` (achievements)
- QuestManager state: `sidequest-quests` (quest progress)

When loading, QuestManager syncs with SideQuest to handle achievements that may have been unlocked while offline.
