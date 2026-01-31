import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  BountyType,
  ResetSchedule,
  type TriggerBounty,
  type IncrementalBounty,
} from '../../src/index.js';

describe('Reset Scheduling', () => {
  let quest: SideQuest;

  const dailyBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'daily-login',
    name: 'Daily Login',
    description: 'Log in today',
    trigger: 'user:login',
    reset: {
      schedule: ResetSchedule.Daily,
    },
  };

  const weeklyBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'weekly-challenge',
    name: 'Weekly Challenge',
    description: 'Complete the weekly challenge',
    trigger: 'challenge:complete',
    reset: {
      schedule: ResetSchedule.Weekly,
    },
  };

  const monthlyBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'monthly-goal',
    name: 'Monthly Goal',
    description: 'Reach your monthly goal',
    trigger: 'goal:reached',
    reset: {
      schedule: ResetSchedule.Monthly,
    },
  };

  const customBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'custom-reset',
    name: 'Custom Reset',
    description: 'Resets every hour',
    trigger: 'hourly:task',
    reset: {
      schedule: ResetSchedule.Custom,
      customInterval: 3600000, // 1 hour
    },
  };

  const limitedBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'limited-reward',
    name: 'Limited Reward',
    description: 'Can only be completed 3 times',
    trigger: 'reward:claim',
    reset: {
      schedule: ResetSchedule.Daily,
      maxCompletions: 3,
    },
  };

  const incrementalResetBounty: IncrementalBounty = {
    type: BountyType.Incremental,
    id: 'daily-collector',
    name: 'Daily Collector',
    description: 'Collect 5 items today',
    trigger: 'item:collected',
    target: 5,
    reset: {
      schedule: ResetSchedule.Daily,
    },
  };

  const nonResetBounty: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'one-time',
    name: 'One Time',
    description: 'One time achievement',
    trigger: 'one:time',
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T10:00:00Z'));

    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.registerAll([
      dailyBounty,
      weeklyBounty,
      monthlyBounty,
      customBounty,
      limitedBounty,
      incrementalResetBounty,
      nonResetBounty,
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('unlock with reset config', () => {
    it('should create reset record when unlocking resettable bounty', async () => {
      await quest.unlock('daily-login');

      const unlock = quest.getUnlock('daily-login');
      expect(unlock?.resetRecord).toBeDefined();
      expect(unlock?.resetRecord?.completionCount).toBe(1);
      expect(unlock?.resetRecord?.lastResetAt).toBeDefined();
      expect(unlock?.resetRecord?.nextResetAt).toBeDefined();
    });

    it('should not create reset record for non-resettable bounty', async () => {
      await quest.unlock('one-time');

      const unlock = quest.getUnlock('one-time');
      expect(unlock?.resetRecord).toBeUndefined();
    });

    it('should calculate daily reset correctly', async () => {
      await quest.unlock('daily-login');

      const nextReset = quest.getNextResetTime('daily-login');
      // Should be midnight of the next day (June 16, 2024 00:00:00 UTC)
      expect(nextReset).toBe(new Date('2024-06-16T00:00:00Z').getTime());
    });

    it('should calculate weekly reset correctly', async () => {
      // Current date is Saturday June 15, 2024
      await quest.unlock('weekly-challenge');

      const nextReset = quest.getNextResetTime('weekly-challenge');
      // Should be next Sunday (June 16, 2024 00:00:00 UTC)
      expect(nextReset).toBe(new Date('2024-06-16T00:00:00Z').getTime());
    });

    it('should calculate monthly reset correctly', async () => {
      await quest.unlock('monthly-goal');

      const nextReset = quest.getNextResetTime('monthly-goal');
      // Should be July 1, 2024 00:00:00 UTC
      expect(nextReset).toBe(new Date('2024-07-01T00:00:00Z').getTime());
    });

    it('should calculate custom reset correctly', async () => {
      const now = Date.now();
      await quest.unlock('custom-reset');

      const nextReset = quest.getNextResetTime('custom-reset');
      // Should be 1 hour from now
      expect(nextReset).toBe(now + 3600000);
    });
  });

  describe('getCompletionCount()', () => {
    it('should return 0 for never completed bounty', () => {
      expect(quest.getCompletionCount('daily-login')).toBe(0);
    });

    it('should return completion count for completed bounty', async () => {
      await quest.unlock('daily-login');
      expect(quest.getCompletionCount('daily-login')).toBe(1);
    });

    it('should return 0 for non-resettable bounty', async () => {
      await quest.unlock('one-time');
      expect(quest.getCompletionCount('one-time')).toBe(0);
    });
  });

  describe('getNextResetTime()', () => {
    it('should return undefined for never completed bounty', () => {
      expect(quest.getNextResetTime('daily-login')).toBeUndefined();
    });

    it('should return undefined for non-resettable bounty', async () => {
      await quest.unlock('one-time');
      expect(quest.getNextResetTime('one-time')).toBeUndefined();
    });
  });

  describe('checkAndResetDue()', () => {
    it('should not reset before reset time', async () => {
      await quest.unlock('daily-login');

      // Advance 12 hours (still same day)
      vi.advanceTimersByTime(12 * 60 * 60 * 1000);

      const wasReset = await quest.checkAndResetDue('daily-login');

      expect(wasReset).toBe(false);
      expect(quest.isUnlocked('daily-login')).toBe(true);
    });

    it('should reset after reset time', async () => {
      await quest.unlock('daily-login');

      // Advance 24 hours (past midnight)
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);

      const wasReset = await quest.checkAndResetDue('daily-login');

      expect(wasReset).toBe(true);
      expect(quest.isUnlocked('daily-login')).toBe(false);
    });

    it('should emit reset event when reset occurs', async () => {
      let resetEvent: { bounty: { id: string }; completionCount: number } | null = null;
      quest.on('reset', (payload) => {
        resetEvent = payload;
      });

      await quest.unlock('daily-login');
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);

      await quest.checkAndResetDue('daily-login');

      expect(resetEvent).not.toBeNull();
      expect(resetEvent?.bounty.id).toBe('daily-login');
      expect(resetEvent?.completionCount).toBe(1);
    });

    it('should reset progress for incremental bounties', async () => {
      await quest.setProgress('daily-collector', 3);
      await quest.unlock('daily-collector');

      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
      await quest.checkAndResetDue('daily-collector');

      expect(quest.getProgress('daily-collector')).toBe(0);
    });

    it('should not reset non-resettable bounty', async () => {
      await quest.unlock('one-time');

      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
      const wasReset = await quest.checkAndResetDue('one-time');

      expect(wasReset).toBe(false);
      expect(quest.isUnlocked('one-time')).toBe(true);
    });

    it('should not reset bounty that was never unlocked', async () => {
      const wasReset = await quest.checkAndResetDue('daily-login');

      expect(wasReset).toBe(false);
    });

    it('should respect maxCompletions limit', async () => {
      // Complete 3 times (max)
      for (let i = 0; i < 3; i++) {
        await quest.unlock('limited-reward');
        vi.advanceTimersByTime(24 * 60 * 60 * 1000);
        await quest.checkAndResetDue('limited-reward');
      }

      // Fourth unlock
      await quest.unlock('limited-reward');
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);

      // Should not reset because max completions reached
      const wasReset = await quest.checkAndResetDue('limited-reward');

      expect(wasReset).toBe(false);
      expect(quest.isUnlocked('limited-reward')).toBe(true);
    });
  });

  describe('checkAllResets()', () => {
    it('should reset all due bounties', async () => {
      await quest.unlock('daily-login');
      await quest.unlock('custom-reset');
      await quest.unlock('one-time');

      // Advance 2 hours (custom should reset but not daily)
      vi.advanceTimersByTime(2 * 60 * 60 * 1000);

      const resetIds = await quest.checkAllResets();

      expect(resetIds).toHaveLength(1);
      expect(resetIds).toContain('custom-reset');
      expect(quest.isUnlocked('daily-login')).toBe(true);
      expect(quest.isUnlocked('custom-reset')).toBe(false);
      expect(quest.isUnlocked('one-time')).toBe(true);
    });

    it('should reset multiple bounties when all are due', async () => {
      await quest.unlock('daily-login');
      await quest.unlock('custom-reset');

      // Advance 24 hours
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);

      const resetIds = await quest.checkAllResets();

      expect(resetIds).toHaveLength(2);
      expect(resetIds).toContain('daily-login');
      expect(resetIds).toContain('custom-reset');
    });

    it('should return empty array when nothing to reset', async () => {
      await quest.unlock('daily-login');

      // Don't advance time
      const resetIds = await quest.checkAllResets();

      expect(resetIds).toHaveLength(0);
    });

    it('should return empty array when no resettable bounties', async () => {
      await quest.unlock('one-time');

      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
      const resetIds = await quest.checkAllResets();

      expect(resetIds).toHaveLength(0);
    });
  });

  describe('re-unlocking after reset', () => {
    it('should allow re-unlocking after reset', async () => {
      await quest.unlock('daily-login');
      expect(quest.getCompletionCount('daily-login')).toBe(1);

      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
      await quest.checkAndResetDue('daily-login');

      expect(quest.isUnlocked('daily-login')).toBe(false);

      await quest.unlock('daily-login');

      expect(quest.isUnlocked('daily-login')).toBe(true);
      expect(quest.getCompletionCount('daily-login')).toBe(2);
    });

    it('should increment completion count on each unlock', async () => {
      for (let i = 1; i <= 3; i++) {
        await quest.unlock('daily-login');
        expect(quest.getCompletionCount('daily-login')).toBe(i);

        vi.advanceTimersByTime(24 * 60 * 60 * 1000);
        await quest.checkAndResetDue('daily-login');
      }
    });
  });
});
