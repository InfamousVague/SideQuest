import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  TriggerProcessor,
  type TriggerProcessorConfig,
  type Bounty,
  BountyType,
  type TieredBounty,
  type TimedBounty,
  type StreakBounty,
  type UnlockRecord,
  type ProgressRecord,
} from '../../src/core/index.js';

describe('TriggerProcessor', () => {
  let achievements: Map<string, Bounty>;
  let unlocks: Map<string, UnlockRecord>;
  let progress: Map<string, ProgressRecord>;
  let config: TriggerProcessorConfig;
  let processor: TriggerProcessor;

  beforeEach(() => {
    achievements = new Map();
    unlocks = new Map();
    progress = new Map();

    config = {
      getBounty: (id) => achievements.get(id),
      getAllBounties: () => Array.from(achievements.values()),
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
      getMaxTarget: (bounty) => {
        if ('tiers' in bounty) {
          const tiered = bounty as TieredBounty;
          return Math.max(...tiered.tiers.map((t) => t.target));
        }
        if ('target' in bounty) {
          return (bounty as { target: number }).target;
        }
        return 0;
      },
      hasProgress: (bounty) => bounty.type !== BountyType.Trigger,
    };

    processor = new TriggerProcessor(config);
  });

  describe('rebuildIndex()', () => {
    it('should build index from all achievements', () => {
      achievements.set('a', {
        type: BountyType.Trigger,
        id: 'a',
        name: 'A',
        description: 'Test A',
        trigger: 'test:trigger',
      });
      achievements.set('b', {
        type: BountyType.Trigger,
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

  describe('indexBounty()', () => {
    it('should add bounty to trigger index', async () => {
      const bounty = {
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'my:trigger',
      };
      achievements.set('test', bounty);
      processor.indexBounty(bounty);

      const result = await processor.process('my:trigger');
      expect(result.processed).toBe(1);
      expect(result.bounties[0].bounty.id).toBe('test');
    });

    it('should index timed achievement startTrigger', async () => {
      const timed: TimedBounty = {
        type: BountyType.Timed,
        id: 'timed',
        name: 'Timed',
        description: 'Test',
        trigger: 'timed:complete',
        startTrigger: 'timed:start',
        target: 10,
        timeLimit: 60000,
      };
      achievements.set('timed', timed);
      processor.indexBounty(timed);

      const startResult = await processor.process('timed:start');
      expect(startResult.processed).toBe(1);

      const completeResult = await processor.process('timed:complete');
      expect(completeResult.processed).toBe(1);
    });

    it('should index streak achievement resetTrigger', async () => {
      const streak: StreakBounty = {
        type: BountyType.Streak,
        id: 'streak',
        name: 'Streak',
        description: 'Test',
        trigger: 'streak:action',
        resetTrigger: 'streak:reset',
        target: 5,
      };
      achievements.set('streak', streak);
      processor.indexBounty(streak);

      const actionResult = await processor.process('streak:action');
      expect(actionResult.processed).toBe(1);

      const resetResult = await processor.process('streak:reset');
      expect(resetResult.processed).toBe(1);
    });
  });

  describe('removeFromIndex()', () => {
    it('should remove achievement from all triggers', async () => {
      processor.indexBounty({
        type: BountyType.Trigger,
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
      expect(result.bounties).toEqual([]);
    });

    describe('Trigger bounties', () => {
      beforeEach(() => {
        const bounty = {
          type: BountyType.Trigger,
          id: 'trigger-test',
          name: 'Trigger Test',
          description: 'Test trigger bounty',
          trigger: 'user:login',
        };
        achievements.set('trigger-test', bounty);
        processor.indexBounty(bounty);
      });

      it('should immediately unlock trigger bounty', async () => {
        const result = await processor.process('user:login');

        expect(result.processed).toBe(1);
        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
        expect(result.bounties[0].unlockRecord).toBeDefined();
      });

      it('should skip already unlocked trigger achievement', async () => {
        await processor.process('user:login');
        const result = await processor.process('user:login');

        expect(result.processed).toBe(1);
        expect(result.unlocked).toBe(0);
        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Already unlocked');
      });
    });

    describe('Incremental bounties', () => {
      beforeEach(() => {
        const bounty = {
          type: BountyType.Incremental,
          id: 'incremental-test',
          name: 'Collector',
          description: 'Collect 10 items',
          trigger: 'item:collected',
          target: 10,
          increment: 1,
        };
        achievements.set('incremental-test', bounty);
        processor.indexBounty(bounty);
      });

      it('should increment progress', async () => {
        const result = await processor.process('item:collected');

        expect(result.progressUpdated).toBe(1);
        expect(result.bounties[0].previousProgress).toBe(0);
        expect(result.bounties[0].currentProgress).toBe(1);
      });

      it('should use payload value for increment', async () => {
        const result = await processor.process('item:collected', { value: 5 });

        expect(result.bounties[0].currentProgress).toBe(5);
      });

      it('should unlock when target reached', async () => {
        // Increment to target
        for (let i = 0; i < 9; i++) {
          await processor.process('item:collected');
        }

        const result = await processor.process('item:collected');

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
        expect(result.bounties[0].currentProgress).toBe(10);
      });

      it('should skip when already unlocked', async () => {
        // Unlock via direct unlock
        unlocks.set('incremental-test', { unlockedAt: Date.now() });

        const result = await processor.process('item:collected');

        expect(result.bounties[0].skipped).toBe(true);
      });
    });

    describe('Timed achievements', () => {
      let timedBounty: TimedBounty;

      beforeEach(() => {
        timedBounty = {
          type: BountyType.Timed,
          id: 'timed-test',
          name: 'Speed Runner',
          description: 'Complete 5 actions in 60 seconds',
          trigger: 'timed:action',
          startTrigger: 'timed:start',
          target: 5,
          timeLimit: 60000,
        };
        achievements.set('timed-test', timedBounty);
        processor.indexBounty(timedBounty);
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
        expect(result.bounties[0].currentProgress).toBe(0);
      });

      it('should increment progress on action trigger', async () => {
        await processor.process('timed:start');
        const result = await processor.process('timed:action');

        expect(result.bounties[0].currentProgress).toBe(1);
      });

      it('should reset progress when timer expires', async () => {
        // Set expired progress
        progress.set('timed-test', {
          current: 3,
          startedAt: Date.now() - 70000, // 70 seconds ago (expired)
          lastUpdatedAt: Date.now() - 70000,
        });

        const result = await processor.process('timed:action');

        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Timer expired');
      });

      it('should unlock when target reached within time', async () => {
        await processor.process('timed:start');
        for (let i = 0; i < 4; i++) {
          await processor.process('timed:action');
        }
        const result = await processor.process('timed:action');

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
      });

      it('should skip when deadline has passed', async () => {
        // Create bounty with a past deadline
        const deadlineBounty: TimedBounty = {
          type: BountyType.Timed,
          id: 'deadline-test',
          name: 'Event Bounty',
          description: 'Complete before deadline',
          trigger: 'deadline:action',
          target: 5,
          deadline: Date.now() - 1000, // 1 second in the past
        };
        achievements.set('deadline-test', deadlineBounty);
        processor.indexBounty(deadlineBounty);

        const result = await processor.process('deadline:action');

        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Deadline passed');
      });

      it('should unlock when target reached before deadline', async () => {
        // Create bounty with a future deadline
        const deadlineBounty: TimedBounty = {
          type: BountyType.Timed,
          id: 'deadline-test-2',
          name: 'Event Bounty',
          description: 'Complete before deadline',
          trigger: 'deadline:action2',
          target: 3,
          deadline: Date.now() + 60000, // 1 minute in the future
        };
        achievements.set('deadline-test-2', deadlineBounty);
        processor.indexBounty(deadlineBounty);

        await processor.process('deadline:action2');
        await processor.process('deadline:action2');
        const result = await processor.process('deadline:action2');

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
      });

      it('should reset progress when deadline passes with existing progress', async () => {
        // Create bounty with a past deadline
        const deadlineBounty: TimedBounty = {
          type: BountyType.Timed,
          id: 'deadline-reset-test',
          name: 'Expired Event',
          description: 'Already expired',
          trigger: 'deadline:reset',
          target: 10,
          deadline: Date.now() - 1000,
        };
        achievements.set('deadline-reset-test', deadlineBounty);
        processor.indexBounty(deadlineBounty);

        // Set some existing progress
        progress.set('deadline-reset-test', {
          current: 5,
          startedAt: Date.now() - 10000,
          lastUpdatedAt: Date.now() - 5000,
        });

        const result = await processor.process('deadline:reset');

        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Deadline passed');
        expect(result.bounties[0].previousProgress).toBe(5);
        expect(result.bounties[0].currentProgress).toBe(0);
      });

      it('should work with both timeLimit and deadline', async () => {
        // Create achievement with both constraints
        const combinedBounty: TimedBounty = {
          type: BountyType.Timed,
          id: 'combined-test',
          name: 'Combined Constraints',
          description: 'Complete within time and before deadline',
          trigger: 'combined:action',
          startTrigger: 'combined:start',
          target: 3,
          timeLimit: 60000, // 1 minute duration
          deadline: Date.now() + 300000, // 5 minutes from now
        };
        achievements.set('combined-test', combinedBounty);
        processor.indexBounty(combinedBounty);

        await processor.process('combined:start');
        await processor.process('combined:action');
        await processor.process('combined:action');
        const result = await processor.process('combined:action');

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
      });

      it('should fail when timeLimit expires even if deadline is still valid', async () => {
        const combinedBounty: TimedBounty = {
          type: BountyType.Timed,
          id: 'combined-expire-test',
          name: 'Combined Constraints Expired',
          description: 'Timer expired but deadline valid',
          trigger: 'combined:expire',
          target: 5,
          timeLimit: 60000,
          deadline: Date.now() + 300000,
        };
        achievements.set('combined-expire-test', combinedBounty);
        processor.indexBounty(combinedBounty);

        // Set expired timer progress
        progress.set('combined-expire-test', {
          current: 3,
          startedAt: Date.now() - 70000, // Started 70 seconds ago (expired)
          lastUpdatedAt: Date.now() - 70000,
        });

        const result = await processor.process('combined:expire');

        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Timer expired');
      });
    });

    describe('Streak achievements', () => {
      let streakBounty: StreakBounty;

      beforeEach(() => {
        streakBounty = {
          type: BountyType.Streak,
          id: 'streak-test',
          name: 'Daily Login',
          description: 'Log in 7 days in a row',
          trigger: 'daily:login',
          resetTrigger: 'daily:missed',
          target: 7,
          maxInterval: 86400000, // 24 hours
        };
        achievements.set('streak-test', streakBounty);
        processor.indexBounty(streakBounty);
      });

      it('should increment streak on action', async () => {
        const result = await processor.process('daily:login');

        expect(result.progressUpdated).toBe(1);
        expect(result.bounties[0].currentProgress).toBe(1);
      });

      it('should reset streak on reset trigger', async () => {
        await processor.process('daily:login');
        await processor.process('daily:login');

        const result = await processor.process('daily:missed');

        expect(result.bounties[0].currentProgress).toBe(0);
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
        expect(result.bounties[0].currentProgress).toBe(1);
      });

      it('should unlock when streak target reached', async () => {
        for (let i = 0; i < 6; i++) {
          await processor.process('daily:login');
        }
        const result = await processor.process('daily:login');

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].currentProgress).toBe(7);
      });
    });

    describe('Tiered achievements', () => {
      let tieredBounty: TieredBounty;

      beforeEach(() => {
        tieredBounty = {
          type: BountyType.Tiered,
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
        achievements.set('tiered-test', tieredBounty);
        processor.indexBounty(tieredBounty);
      });

      it('should increment progress', async () => {
        const result = await processor.process('item:collected', { value: 5 });

        expect(result.bounties[0].currentProgress).toBe(5);
      });

      it('should report tiers unlocked when threshold crossed', async () => {
        progress.set('tiered-test', {
          current: 8,
          startedAt: Date.now(),
          lastUpdatedAt: Date.now(),
        });

        const result = await processor.process('item:collected', { value: 5 });

        expect(result.bounties[0].tiersUnlocked).toContain('bronze');
        expect(result.bounties[0].currentProgress).toBe(13);
      });

      it('should report multiple tiers unlocked at once', async () => {
        const result = await processor.process('item:collected', { value: 55 });

        expect(result.bounties[0].tiersUnlocked).toContain('bronze');
        expect(result.bounties[0].tiersUnlocked).toContain('silver');
      });

      it('should unlock main achievement at highest tier', async () => {
        const result = await processor.process('item:collected', { value: 100 });

        expect(result.unlocked).toBe(1);
        expect(result.bounties[0].unlocked).toBe(true);
      });

      it('should continue tracking progress after unlock', async () => {
        await processor.process('item:collected', { value: 100 });
        const result = await processor.process('item:collected', { value: 10 });

        // Tiered achievements can continue progressing
        expect(result.bounties[0].currentProgress).toBe(110);
        expect(result.bounties[0].skipped).toBe(false);
      });
    });

    describe('Unknown bounty type', () => {
      it('should skip unknown bounty types', async () => {
        const unknownBounty = {
          type: 'unknown' as BountyType,
          id: 'unknown-test',
          name: 'Unknown',
          description: 'Test',
          trigger: 'unknown:trigger',
        };
        achievements.set('unknown-test', unknownBounty);
        processor.indexBounty(unknownBounty);

        const result = await processor.process('unknown:trigger');

        expect(result.bounties[0].skipped).toBe(true);
        expect(result.bounties[0].skipReason).toBe('Unknown bounty type');
      });
    });

    describe('Multiple achievements', () => {
      it('should process multiple achievements for same trigger', async () => {
        const a1 = {
          type: BountyType.Trigger,
          id: 'a1',
          name: 'A1',
          description: 'Test',
          trigger: 'shared:trigger',
        };
        const a2 = {
          type: BountyType.Incremental,
          id: 'a2',
          name: 'A2',
          description: 'Test',
          trigger: 'shared:trigger',
          target: 10,
        };

        achievements.set('a1', a1);
        achievements.set('a2', a2);
        processor.indexBounty(a1);
        processor.indexBounty(a2);

        const result = await processor.process('shared:trigger');

        expect(result.processed).toBe(2);
        expect(result.unlocked).toBe(1); // Only trigger achievement
        expect(result.progressUpdated).toBe(1); // Only incremental achievement
      });
    });
  });
});
