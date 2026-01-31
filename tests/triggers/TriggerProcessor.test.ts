import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  TriggerProcessor,
  type TriggerProcessorConfig,
  type Achievement,
  AchievementType,
  type TieredAchievement,
  type TimedAchievement,
  type StreakAchievement,
  type UnlockRecord,
  type ProgressRecord,
} from '../../src/core/index.js';

describe('TriggerProcessor', () => {
  let achievements: Map<string, Achievement>;
  let unlocks: Map<string, UnlockRecord>;
  let progress: Map<string, ProgressRecord>;
  let config: TriggerProcessorConfig;
  let processor: TriggerProcessor;

  beforeEach(() => {
    achievements = new Map();
    unlocks = new Map();
    progress = new Map();

    config = {
      getAchievement: (id) => achievements.get(id),
      getAllAchievements: () => Array.from(achievements.values()),
      isUnlocked: (id) => unlocks.has(id),
      unlock: async (id) => {
        if (unlocks.has(id)) {
          return { unlocked: false, record: unlocks.get(id)! };
        }
        const record = { unlockedAt: Date.now() };
        unlocks.set(id, record);
        return { unlocked: true, record };
      },
      getProgress: (id) => progress.get(id)?.current ?? 0,
      getProgressRecord: (id) => progress.get(id),
      incrementProgress: async (id, amount) => {
        const previous = progress.get(id)?.current ?? 0;
        const current = previous + amount;
        const now = Date.now();
        const existing = progress.get(id);
        progress.set(id, {
          current,
          startedAt: existing?.startedAt ?? now,
          lastUpdatedAt: now,
        });
        return { previous, current };
      },
      resetProgress: async (id) => {
        if (progress.has(id)) {
          progress.delete(id);
          return true;
        }
        return false;
      },
      getMaxTarget: (achievement) => {
        if ('tiers' in achievement) {
          const tiered = achievement as TieredAchievement;
          return Math.max(...tiered.tiers.map((t) => t.target));
        }
        if ('target' in achievement) {
          return (achievement as { target: number }).target;
        }
        return 0;
      },
      hasProgress: (achievement) => achievement.type !== AchievementType.Trigger,
    };

    processor = new TriggerProcessor(config);
  });

  describe('rebuildIndex()', () => {
    it('should build index from all achievements', () => {
      achievements.set('a', {
        type: AchievementType.Trigger,
        id: 'a',
        name: 'A',
        description: 'Test A',
        trigger: 'test:trigger',
      });
      achievements.set('b', {
        type: AchievementType.Trigger,
        id: 'b',
        name: 'B',
        description: 'Test B',
        trigger: 'test:trigger',
      });

      processor.rebuildIndex();

      // Process trigger should find both achievements
      return processor.process('test:trigger').then((result) => {
        expect(result.processed).toBe(2);
      });
    });
  });

  describe('indexAchievement()', () => {
    it('should add achievement to trigger index', async () => {
      const achievement = {
        type: AchievementType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'my:trigger',
      };
      achievements.set('test', achievement);
      processor.indexAchievement(achievement);

      const result = await processor.process('my:trigger');
      expect(result.processed).toBe(1);
      expect(result.achievements[0].achievement.id).toBe('test');
    });

    it('should index timed achievement startTrigger', async () => {
      const timed: TimedAchievement = {
        type: AchievementType.Timed,
        id: 'timed',
        name: 'Timed',
        description: 'Test',
        trigger: 'timed:complete',
        startTrigger: 'timed:start',
        target: 10,
        timeLimit: 60000,
      };
      achievements.set('timed', timed);
      processor.indexAchievement(timed);

      const startResult = await processor.process('timed:start');
      expect(startResult.processed).toBe(1);

      const completeResult = await processor.process('timed:complete');
      expect(completeResult.processed).toBe(1);
    });

    it('should index streak achievement resetTrigger', async () => {
      const streak: StreakAchievement = {
        type: AchievementType.Streak,
        id: 'streak',
        name: 'Streak',
        description: 'Test',
        trigger: 'streak:action',
        resetTrigger: 'streak:reset',
        target: 5,
      };
      achievements.set('streak', streak);
      processor.indexAchievement(streak);

      const actionResult = await processor.process('streak:action');
      expect(actionResult.processed).toBe(1);

      const resetResult = await processor.process('streak:reset');
      expect(resetResult.processed).toBe(1);
    });
  });

  describe('removeFromIndex()', () => {
    it('should remove achievement from all triggers', async () => {
      processor.indexAchievement({
        type: AchievementType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'my:trigger',
      });

      processor.removeFromIndex('test');

      const result = await processor.process('my:trigger');
      expect(result.processed).toBe(0);
    });
  });

  describe('process()', () => {
    it('should return empty result for unknown trigger', async () => {
      const result = await processor.process('unknown:trigger');

      expect(result.trigger).toBe('unknown:trigger');
      expect(result.processed).toBe(0);
      expect(result.unlocked).toBe(0);
      expect(result.progressUpdated).toBe(0);
      expect(result.achievements).toEqual([]);
    });

    describe('Trigger achievements', () => {
      beforeEach(() => {
        const achievement = {
          type: AchievementType.Trigger,
          id: 'trigger-test',
          name: 'Trigger Test',
          description: 'Test trigger achievement',
          trigger: 'user:login',
        };
        achievements.set('trigger-test', achievement);
        processor.indexAchievement(achievement);
      });

      it('should immediately unlock trigger achievement', async () => {
        const result = await processor.process('user:login');

        expect(result.processed).toBe(1);
        expect(result.unlocked).toBe(1);
        expect(result.achievements[0].unlocked).toBe(true);
        expect(result.achievements[0].unlockRecord).toBeDefined();
      });

      it('should skip already unlocked trigger achievement', async () => {
        await processor.process('user:login');
        const result = await processor.process('user:login');

        expect(result.processed).toBe(1);
        expect(result.unlocked).toBe(0);
        expect(result.achievements[0].skipped).toBe(true);
        expect(result.achievements[0].skipReason).toBe('Already unlocked');
      });
    });

    describe('Incremental achievements', () => {
      beforeEach(() => {
        const achievement = {
          type: AchievementType.Incremental,
          id: 'incremental-test',
          name: 'Collector',
          description: 'Collect 10 items',
          trigger: 'item:collected',
          target: 10,
          increment: 1,
        };
        achievements.set('incremental-test', achievement);
        processor.indexAchievement(achievement);
      });

      it('should increment progress', async () => {
        const result = await processor.process('item:collected');

        expect(result.progressUpdated).toBe(1);
        expect(result.achievements[0].previousProgress).toBe(0);
        expect(result.achievements[0].currentProgress).toBe(1);
      });

      it('should use payload value for increment', async () => {
        const result = await processor.process('item:collected', { value: 5 });

        expect(result.achievements[0].currentProgress).toBe(5);
      });

      it('should unlock when target reached', async () => {
        // Increment to target
        for (let i = 0; i < 9; i++) {
          await processor.process('item:collected');
        }

        const result = await processor.process('item:collected');

        expect(result.unlocked).toBe(1);
        expect(result.achievements[0].unlocked).toBe(true);
        expect(result.achievements[0].currentProgress).toBe(10);
      });

      it('should skip when already unlocked', async () => {
        // Unlock via direct unlock
        unlocks.set('incremental-test', { unlockedAt: Date.now() });

        const result = await processor.process('item:collected');

        expect(result.achievements[0].skipped).toBe(true);
      });
    });

    describe('Timed achievements', () => {
      let timedAchievement: TimedAchievement;

      beforeEach(() => {
        timedAchievement = {
          type: AchievementType.Timed,
          id: 'timed-test',
          name: 'Speed Runner',
          description: 'Complete 5 actions in 60 seconds',
          trigger: 'timed:action',
          startTrigger: 'timed:start',
          target: 5,
          timeLimit: 60000,
        };
        achievements.set('timed-test', timedAchievement);
        processor.indexAchievement(timedAchievement);
      });

      it('should reset progress on start trigger', async () => {
        // Set some existing progress
        progress.set('timed-test', {
          current: 3,
          startedAt: Date.now() - 100000,
          lastUpdatedAt: Date.now() - 100000,
        });

        const result = await processor.process('timed:start');

        expect(result.progressUpdated).toBe(1);
        expect(result.achievements[0].currentProgress).toBe(0);
      });

      it('should increment progress on action trigger', async () => {
        await processor.process('timed:start');
        const result = await processor.process('timed:action');

        expect(result.achievements[0].currentProgress).toBe(1);
      });

      it('should reset progress when timer expires', async () => {
        // Set expired progress
        progress.set('timed-test', {
          current: 3,
          startedAt: Date.now() - 70000, // 70 seconds ago (expired)
          lastUpdatedAt: Date.now() - 70000,
        });

        const result = await processor.process('timed:action');

        expect(result.achievements[0].skipped).toBe(true);
        expect(result.achievements[0].skipReason).toBe('Timer expired');
      });

      it('should unlock when target reached within time', async () => {
        await processor.process('timed:start');
        for (let i = 0; i < 4; i++) {
          await processor.process('timed:action');
        }
        const result = await processor.process('timed:action');

        expect(result.unlocked).toBe(1);
        expect(result.achievements[0].unlocked).toBe(true);
      });
    });

    describe('Streak achievements', () => {
      let streakAchievement: StreakAchievement;

      beforeEach(() => {
        streakAchievement = {
          type: AchievementType.Streak,
          id: 'streak-test',
          name: 'Daily Login',
          description: 'Log in 7 days in a row',
          trigger: 'daily:login',
          resetTrigger: 'daily:missed',
          target: 7,
          maxInterval: 86400000, // 24 hours
        };
        achievements.set('streak-test', streakAchievement);
        processor.indexAchievement(streakAchievement);
      });

      it('should increment streak on action', async () => {
        const result = await processor.process('daily:login');

        expect(result.progressUpdated).toBe(1);
        expect(result.achievements[0].currentProgress).toBe(1);
      });

      it('should reset streak on reset trigger', async () => {
        await processor.process('daily:login');
        await processor.process('daily:login');

        const result = await processor.process('daily:missed');

        expect(result.achievements[0].currentProgress).toBe(0);
      });

      it('should reset streak when maxInterval exceeded', async () => {
        // Set progress with old lastUpdatedAt
        progress.set('streak-test', {
          current: 3,
          startedAt: Date.now() - 200000000,
          lastUpdatedAt: Date.now() - 100000000, // Way past 24 hours
        });

        const result = await processor.process('daily:login');

        // Should have reset and started fresh at 1
        expect(result.achievements[0].currentProgress).toBe(1);
      });

      it('should unlock when streak target reached', async () => {
        for (let i = 0; i < 6; i++) {
          await processor.process('daily:login');
        }
        const result = await processor.process('daily:login');

        expect(result.unlocked).toBe(1);
        expect(result.achievements[0].currentProgress).toBe(7);
      });
    });

    describe('Tiered achievements', () => {
      let tieredAchievement: TieredAchievement;

      beforeEach(() => {
        tieredAchievement = {
          type: AchievementType.Tiered,
          id: 'tiered-test',
          name: 'Master Collector',
          description: 'Collect items at different levels',
          trigger: 'item:collected',
          tiers: [
            { id: 'bronze', name: 'Bronze', target: 10 },
            { id: 'silver', name: 'Silver', target: 50 },
            { id: 'gold', name: 'Gold', target: 100 },
          ],
        };
        achievements.set('tiered-test', tieredAchievement);
        processor.indexAchievement(tieredAchievement);
      });

      it('should increment progress', async () => {
        const result = await processor.process('item:collected', { value: 5 });

        expect(result.achievements[0].currentProgress).toBe(5);
      });

      it('should report tiers unlocked when threshold crossed', async () => {
        progress.set('tiered-test', {
          current: 8,
          startedAt: Date.now(),
          lastUpdatedAt: Date.now(),
        });

        const result = await processor.process('item:collected', { value: 5 });

        expect(result.achievements[0].tiersUnlocked).toContain('bronze');
        expect(result.achievements[0].currentProgress).toBe(13);
      });

      it('should report multiple tiers unlocked at once', async () => {
        const result = await processor.process('item:collected', { value: 55 });

        expect(result.achievements[0].tiersUnlocked).toContain('bronze');
        expect(result.achievements[0].tiersUnlocked).toContain('silver');
      });

      it('should unlock main achievement at highest tier', async () => {
        const result = await processor.process('item:collected', { value: 100 });

        expect(result.unlocked).toBe(1);
        expect(result.achievements[0].unlocked).toBe(true);
      });

      it('should continue tracking progress after unlock', async () => {
        await processor.process('item:collected', { value: 100 });
        const result = await processor.process('item:collected', { value: 10 });

        // Tiered achievements can continue progressing
        expect(result.achievements[0].currentProgress).toBe(110);
        expect(result.achievements[0].skipped).toBe(false);
      });
    });

    describe('Unknown achievement type', () => {
      it('should skip unknown achievement types', async () => {
        const unknownAchievement = {
          type: 'unknown' as AchievementType,
          id: 'unknown-test',
          name: 'Unknown',
          description: 'Test',
          trigger: 'unknown:trigger',
        };
        achievements.set('unknown-test', unknownAchievement);
        processor.indexAchievement(unknownAchievement);

        const result = await processor.process('unknown:trigger');

        expect(result.achievements[0].skipped).toBe(true);
        expect(result.achievements[0].skipReason).toBe('Unknown achievement type');
      });
    });

    describe('Multiple achievements', () => {
      it('should process multiple achievements for same trigger', async () => {
        const a1 = {
          type: AchievementType.Trigger,
          id: 'a1',
          name: 'A1',
          description: 'Test',
          trigger: 'shared:trigger',
        };
        const a2 = {
          type: AchievementType.Incremental,
          id: 'a2',
          name: 'A2',
          description: 'Test',
          trigger: 'shared:trigger',
          target: 10,
        };

        achievements.set('a1', a1);
        achievements.set('a2', a2);
        processor.indexAchievement(a1);
        processor.indexAchievement(a2);

        const result = await processor.process('shared:trigger');

        expect(result.processed).toBe(2);
        expect(result.unlocked).toBe(1); // Only trigger achievement
        expect(result.progressUpdated).toBe(1); // Only incremental achievement
      });
    });
  });
});
