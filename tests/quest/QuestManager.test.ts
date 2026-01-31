import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SideQuest, BountyType, createMemoryAdapter } from '../../src/index.js';
import {
  QuestManager,
  QuestStatus,
  QuestStepStatus,
  type Quest,
} from '../../src/quest/index.js';
import type { IncrementalBounty, TriggerBounty } from '../../src/core/index.js';

describe('QuestManager', () => {
  let sidequest: SideQuest;
  let questManager: QuestManager;
  let storage: ReturnType<typeof createMemoryAdapter>;

  const triggerBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'first-click',
    name: 'First Click',
    description: 'Click for the first time',
    trigger: 'button:click',
  };

  const incrementalBounty1: IncrementalBounty = {
    type: BountyType.Incremental,
    id: 'collect-5',
    name: 'Collector I',
    description: 'Collect 5 items',
    trigger: 'item:collect',
    target: 5,
  };

  const incrementalBounty2: IncrementalBounty = {
    type: BountyType.Incremental,
    id: 'collect-10',
    name: 'Collector II',
    description: 'Collect 10 items',
    trigger: 'item:collect',
    target: 10,
  };

  const simpleQuest: Quest = {
    id: 'tutorial',
    name: 'Tutorial',
    description: 'Learn the basics',
    steps: [
      {
        id: 'step-1',
        name: 'First Step',
        description: 'Complete your first action',
        achievements: [{ achievementId: 'first-click' }],
      },
    ],
  };

  const multiStepQuest: Quest = {
    id: 'collector-quest',
    name: 'The Collector',
    description: 'Collect items',
    steps: [
      {
        id: 'step-1',
        name: 'Gather Items',
        description: 'Collect 5 items',
        achievements: [{ achievementId: 'collect-5' }],
      },
      {
        id: 'step-2',
        name: 'Gather More',
        description: 'Collect 10 more items',
        achievements: [{ achievementId: 'collect-10' }],
      },
    ],
  };

  beforeEach(async () => {
    storage = createMemoryAdapter();
    sidequest = new SideQuest({ storage });
    questManager = new QuestManager({ sideQuest: sidequest, storage });

    await questManager.ready;

    // Register achievements
    sidequest.register(triggerBounty);
    sidequest.register(incrementalBounty1);
    sidequest.register(incrementalBounty2);
  });

  describe('Quest Registration', () => {
    it('should register a quest', () => {
      questManager.registerQuest(simpleQuest);
      expect(questManager.getQuest('tutorial')).toEqual(simpleQuest);
    });

    it('should register multiple quests', () => {
      questManager.registerQuests([simpleQuest, multiStepQuest]);
      expect(questManager.getAllQuests()).toHaveLength(2);
    });

    it('should throw on duplicate quest ID', () => {
      questManager.registerQuest(simpleQuest);
      expect(() => questManager.registerQuest(simpleQuest)).toThrow();
    });

    it('should unregister a quest', () => {
      questManager.registerQuest(simpleQuest);
      expect(questManager.unregisterQuest('tutorial')).toBe(true);
      expect(questManager.getQuest('tutorial')).toBeUndefined();
    });

    it('should validate quest has at least one step', () => {
      expect(() =>
        questManager.registerQuest({
          id: 'invalid',
          name: 'Invalid',
          description: 'No steps',
          steps: [],
        })
      ).toThrow();
    });

    it('should validate steps have achievements', () => {
      expect(() =>
        questManager.registerQuest({
          id: 'invalid',
          name: 'Invalid',
          description: 'Empty step',
          steps: [{ id: 'step-1', name: 'Step', description: 'Empty', achievements: [] }],
        })
      ).toThrow();
    });
  });

  describe('Quest Lifecycle', () => {
    beforeEach(() => {
      questManager.registerQuest(simpleQuest);
      questManager.registerQuest(multiStepQuest);
    });

    it('should start a quest', async () => {
      const state = await questManager.startQuest('tutorial');

      expect(state.status).toBe(QuestStatus.InProgress);
      expect(state.currentStepIndex).toBe(0);
      expect(state.startedAt).toBeDefined();
      expect(questManager.isQuestStarted('tutorial')).toBe(true);
      expect(questManager.isQuestInProgress('tutorial')).toBe(true);
    });

    it('should emit quest:started event', async () => {
      const handler = vi.fn();
      questManager.on('quest:started', handler);

      await questManager.startQuest('tutorial');

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          quest: simpleQuest,
          timestamp: expect.any(Number),
        })
      );
    });

    it('should emit quest:step:activated event', async () => {
      const handler = vi.fn();
      questManager.on('quest:step:activated', handler);

      await questManager.startQuest('tutorial');

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          quest: simpleQuest,
          step: simpleQuest.steps[0],
          stepIndex: 0,
        })
      );
    });

    it('should throw when starting already in-progress quest', async () => {
      await questManager.startQuest('tutorial');
      await expect(questManager.startQuest('tutorial')).rejects.toThrow();
    });

    it('should abandon a quest', async () => {
      await questManager.startQuest('tutorial');
      const result = await questManager.abandonQuest('tutorial');

      expect(result).toBe(true);
      expect(questManager.getQuestState('tutorial')?.status).toBe(QuestStatus.Abandoned);
    });

    it('should emit quest:abandoned event', async () => {
      const handler = vi.fn();
      questManager.on('quest:abandoned', handler);

      await questManager.startQuest('tutorial');
      await questManager.abandonQuest('tutorial');

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          quest: simpleQuest,
          stepsCompleted: 0,
        })
      );
    });
  });

  describe('Step Progression', () => {
    beforeEach(() => {
      questManager.registerQuest(multiStepQuest);
    });

    it('should mark first step as active on start', async () => {
      await questManager.startQuest('collector-quest');

      expect(questManager.isStepActive('collector-quest', 'step-1')).toBe(true);
      expect(questManager.isStepActive('collector-quest', 'step-2')).toBe(false);
    });

    it('should advance to next step when current step completes', async () => {
      await questManager.startQuest('collector-quest');

      // Complete first achievement
      for (let i = 0; i < 5; i++) {
        await questManager.emit('item:collect');
      }

      expect(questManager.isStepCompleted('collector-quest', 'step-1')).toBe(true);
      expect(questManager.isStepActive('collector-quest', 'step-2')).toBe(true);
      expect(questManager.getCurrentStepIndex('collector-quest')).toBe(1);
    });

    it('should emit quest:step:completed event', async () => {
      const handler = vi.fn();
      questManager.on('quest:step:completed', handler);

      await questManager.startQuest('collector-quest');

      for (let i = 0; i < 5; i++) {
        await questManager.emit('item:collect');
      }

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          step: multiStepQuest.steps[0],
          stepIndex: 0,
          isFinalStep: false,
        })
      );
    });

    it('should complete quest when final step completes', async () => {
      const completedHandler = vi.fn();
      questManager.on('quest:completed', completedHandler);

      await questManager.startQuest('collector-quest');

      // Complete first step
      for (let i = 0; i < 5; i++) {
        await questManager.emit('item:collect');
      }

      // Complete second step
      for (let i = 0; i < 10; i++) {
        await questManager.emit('item:collect');
      }

      expect(questManager.isQuestCompleted('collector-quest')).toBe(true);
      expect(completedHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          quest: multiStepQuest,
          completionCount: 1,
        })
      );
    });
  });

  describe('Achievement Visibility', () => {
    beforeEach(() => {
      questManager.registerQuest(multiStepQuest);
    });

    it('should only process active step achievements', async () => {
      await questManager.startQuest('collector-quest');

      // Emit trigger - only step 1 achievement should process
      expect(questManager.isAchievementActive('collect-5')).toBe(true);
      expect(questManager.isAchievementActive('collect-10')).toBe(false);
    });

    it('should show completed step achievements as visible', async () => {
      await questManager.startQuest('collector-quest');

      // Complete first step
      for (let i = 0; i < 5; i++) {
        await questManager.emit('item:collect');
      }

      // Step 1 achievements should still be visible
      expect(questManager.isAchievementVisible('collect-5')).toBe(true);
      // Step 2 achievements should now be visible too
      expect(questManager.isAchievementVisible('collect-10')).toBe(true);
    });

    it('should filter inactive achievements from trigger processing', async () => {
      await questManager.startQuest('collector-quest');

      // Emit triggers for step 2 achievement before step 1 is complete
      await questManager.emit('item:collect');
      await questManager.emit('item:collect');

      // Progress should only be on step 1 achievement
      expect(sidequest.getProgress('collect-5')).toBe(2);
      expect(sidequest.getProgress('collect-10')).toBe(0);
    });
  });

  describe('Quest Prerequisites', () => {
    const mainQuest: Quest = {
      id: 'main',
      name: 'Main Quest',
      description: 'The main story',
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Do something',
          achievements: [{ achievementId: 'first-click' }],
        },
      ],
    };

    const sequelQuest: Quest = {
      id: 'sequel',
      name: 'Sequel Quest',
      description: 'The sequel',
      requires: ['main'],
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Do something else',
          achievements: [{ achievementId: 'collect-5' }],
        },
      ],
    };

    beforeEach(() => {
      questManager.registerQuest(mainQuest);
      questManager.registerQuest(sequelQuest);
    });

    it('should not allow starting quest with unmet prerequisites', async () => {
      await expect(questManager.startQuest('sequel')).rejects.toThrow();
    });

    it('should allow starting quest when prerequisites are met', async () => {
      await questManager.startQuest('main');
      await questManager.emit('button:click');

      expect(questManager.isQuestCompleted('main')).toBe(true);

      const state = await questManager.startQuest('sequel');
      expect(state.status).toBe(QuestStatus.InProgress);
    });

    it('should list available quests correctly', async () => {
      const available = questManager.getAvailableQuests();
      expect(available.map((q) => q.id)).toContain('main');
      expect(available.map((q) => q.id)).not.toContain('sequel');

      // Complete main quest
      await questManager.startQuest('main');
      await questManager.emit('button:click');

      const availableAfter = questManager.getAvailableQuests();
      expect(availableAfter.map((q) => q.id)).toContain('sequel');
    });
  });

  describe('Repeatable Quests', () => {
    const repeatableQuest: Quest = {
      id: 'daily',
      name: 'Daily Quest',
      description: 'Complete daily',
      repeatable: true,
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Do something',
          achievements: [{ achievementId: 'first-click' }],
        },
      ],
    };

    beforeEach(() => {
      questManager.registerQuest(repeatableQuest);
    });

    it('should allow resetting completed repeatable quest', async () => {
      await questManager.startQuest('daily');
      await questManager.emit('button:click');

      expect(questManager.isQuestCompleted('daily')).toBe(true);

      await questManager.resetQuest('daily');

      const state = questManager.getQuestState('daily');
      expect(state?.status).toBe(QuestStatus.NotStarted);
      expect(state?.completionCount).toBe(1);
    });

    it('should increment completion count on each completion', async () => {
      // First completion
      await questManager.startQuest('daily');
      await questManager.emit('button:click');

      await questManager.resetQuest('daily');

      // Second completion
      await questManager.startQuest('daily');
      await questManager.emit('button:click');

      expect(questManager.getQuestState('daily')?.completionCount).toBe(2);
    });

    it('should throw when resetting non-repeatable quest', async () => {
      questManager.registerQuest(simpleQuest);
      await questManager.startQuest('tutorial');
      await questManager.emit('button:click');

      await expect(questManager.resetQuest('tutorial')).rejects.toThrow();
    });
  });

  describe('State Persistence', () => {
    it('should persist quest state', async () => {
      questManager.registerQuest(simpleQuest);
      await questManager.startQuest('tutorial');

      // Create new manager with same storage
      const newManager = new QuestManager({ sideQuest: sidequest, storage });
      await newManager.ready;
      newManager.registerQuest(simpleQuest);

      expect(newManager.isQuestInProgress('tutorial')).toBe(true);
    });

    it('should sync state with SideQuest on load', async () => {
      questManager.registerQuest(simpleQuest);
      await questManager.startQuest('tutorial');

      // Unlock achievement directly in SideQuest (simulating offline unlock)
      await sidequest.unlock('first-click');

      // Create new manager - should sync and complete step
      const newManager = new QuestManager({ sideQuest: sidequest, storage });
      await newManager.ready;
      newManager.registerQuest(simpleQuest);

      expect(newManager.isQuestCompleted('tutorial')).toBe(true);
    });
  });

  describe('Reset All', () => {
    it('should reset all quest state', async () => {
      questManager.registerQuest(simpleQuest);
      questManager.registerQuest(multiStepQuest);

      await questManager.startQuest('tutorial');
      await questManager.startQuest('collector-quest');

      await questManager.resetAll();

      expect(questManager.getQuestState('tutorial')).toBeUndefined();
      expect(questManager.getQuestState('collector-quest')).toBeUndefined();
    });
  });

  describe('Multi-Achievement Steps', () => {
    const multiAchievementQuest: Quest = {
      id: 'multi',
      name: 'Multi Bounty',
      description: 'Complete multiple achievements per step',
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Complete both',
          achievements: [
            { achievementId: 'first-click' },
            { achievementId: 'collect-5' },
          ],
        },
      ],
    };

    beforeEach(() => {
      questManager.registerQuest(multiAchievementQuest);
    });

    it('should require all achievements to complete step', async () => {
      await questManager.startQuest('multi');

      // Complete only first achievement
      await questManager.emit('button:click');

      expect(questManager.isStepCompleted('multi', 'step-1')).toBe(false);

      // Complete second achievement
      for (let i = 0; i < 5; i++) {
        await questManager.emit('item:collect');
      }

      expect(questManager.isStepCompleted('multi', 'step-1')).toBe(true);
      expect(questManager.isQuestCompleted('multi')).toBe(true);
    });

    it('should emit achievement completed events with remaining count', async () => {
      const handler = vi.fn();
      questManager.on('quest:step:bounty:completed', handler);

      await questManager.startQuest('multi');
      await questManager.emit('button:click');

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          remainingCount: 1,
        })
      );
    });
  });

  describe('Optional Achievements', () => {
    const optionalQuest: Quest = {
      id: 'optional',
      name: 'Optional Quest',
      description: 'Has optional achievements',
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Complete required, optional bonus',
          achievements: [
            { achievementId: 'first-click', required: true },
            { achievementId: 'collect-5', required: false },
          ],
        },
      ],
    };

    beforeEach(() => {
      questManager.registerQuest(optionalQuest);
    });

    it('should complete step with only required achievements', async () => {
      await questManager.startQuest('optional');
      await questManager.emit('button:click');

      expect(questManager.isStepCompleted('optional', 'step-1')).toBe(true);
      expect(questManager.isQuestCompleted('optional')).toBe(true);
    });
  });

  describe('Required Count Steps', () => {
    const requiredCountQuest: Quest = {
      id: 'choose',
      name: 'Choose Quest',
      description: 'Complete any 1 of 2',
      steps: [
        {
          id: 'step-1',
          name: 'Step 1',
          description: 'Complete any one',
          achievements: [
            { achievementId: 'first-click' },
            { achievementId: 'collect-5' },
          ],
          requiredCount: 1,
        },
      ],
    };

    beforeEach(() => {
      questManager.registerQuest(requiredCountQuest);
    });

    it('should complete step when required count is met', async () => {
      await questManager.startQuest('choose');
      await questManager.emit('button:click');

      expect(questManager.isStepCompleted('choose', 'step-1')).toBe(true);
      expect(questManager.isQuestCompleted('choose')).toBe(true);
    });
  });
});
