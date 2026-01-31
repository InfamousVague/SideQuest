import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  type Achievement,
  type TriggerResult,
} from '../../src/index.js';

describe('SideQuest Trigger Processing', () => {
  let quest: SideQuest;

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
  });

  describe('emit()', () => {
    it('should return empty result for unknown trigger', async () => {
      const result = await quest.emit('unknown:trigger');

      expect(result.trigger).toBe('unknown:trigger');
      expect(result.processed).toBe(0);
      expect(result.unlocked).toBe(0);
      expect(result.achievements).toEqual([]);
    });

    describe('Trigger achievements', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Trigger,
          id: 'first-login',
          name: 'Welcome!',
          description: 'Log in for the first time',
          trigger: 'user:login',
        });
      });

      it('should unlock trigger achievement', async () => {
        const result = await quest.emit('user:login');

        expect(result.unlocked).toBe(1);
        expect(quest.isUnlocked('first-login')).toBe(true);
      });

      it('should emit unlock event', async () => {
        const unlockHandler = vi.fn();
        quest.on('unlock', unlockHandler);

        await quest.emit('user:login');

        expect(unlockHandler).toHaveBeenCalledOnce();
        expect(unlockHandler).toHaveBeenCalledWith(
          expect.objectContaining({
            achievement: expect.objectContaining({ id: 'first-login' }),
            record: expect.objectContaining({ unlockedAt: expect.any(Number) }),
          })
        );
      });

      it('should not emit event when already unlocked', async () => {
        await quest.emit('user:login');

        const unlockHandler = vi.fn();
        quest.on('unlock', unlockHandler);

        await quest.emit('user:login');

        expect(unlockHandler).not.toHaveBeenCalled();
      });
    });

    describe('Incremental achievements', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Incremental,
          id: 'collector',
          name: 'Collector',
          description: 'Collect 10 items',
          trigger: 'item:collected',
          target: 10,
          increment: 1,
        });
      });

      it('should increment progress', async () => {
        await quest.emit('item:collected');

        expect(quest.getProgress('collector')).toBe(1);
      });

      it('should use payload value', async () => {
        await quest.emit('item:collected', { value: 5 });

        expect(quest.getProgress('collector')).toBe(5);
      });

      it('should emit progress event', async () => {
        const progressHandler = vi.fn();
        quest.on('progress', progressHandler);

        await quest.emit('item:collected', { value: 3 });

        expect(progressHandler).toHaveBeenCalledOnce();
        expect(progressHandler).toHaveBeenCalledWith(
          expect.objectContaining({
            achievement: expect.objectContaining({ id: 'collector' }),
            record: expect.objectContaining({ current: 3 }),
            previous: 0,
          })
        );
      });

      it('should unlock when target reached', async () => {
        const unlockHandler = vi.fn();
        quest.on('unlock', unlockHandler);

        await quest.emit('item:collected', { value: 10 });

        expect(quest.isUnlocked('collector')).toBe(true);
        expect(unlockHandler).toHaveBeenCalledOnce();
      });

      it('should emit both progress and unlock events', async () => {
        const progressHandler = vi.fn();
        const unlockHandler = vi.fn();
        quest.on('progress', progressHandler);
        quest.on('unlock', unlockHandler);

        await quest.emit('item:collected', { value: 10 });

        expect(progressHandler).toHaveBeenCalledOnce();
        expect(unlockHandler).toHaveBeenCalledOnce();
      });
    });

    describe('Timed achievements', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Timed,
          id: 'speed-runner',
          name: 'Speed Runner',
          description: 'Complete 5 actions in 60 seconds',
          trigger: 'timed:action',
          startTrigger: 'timed:start',
          target: 5,
          timeLimit: 60000,
        });
      });

      it('should start timer on start trigger', async () => {
        await quest.emit('timed:start');

        const record = quest.getProgressRecord('speed-runner');
        expect(record).toBeDefined();
        expect(record?.startedAt).toBeTypeOf('number');
      });

      it('should track progress on action trigger', async () => {
        await quest.emit('timed:start');
        await quest.emit('timed:action');
        await quest.emit('timed:action');

        expect(quest.getProgress('speed-runner')).toBe(2);
      });

      it('should unlock within time limit', async () => {
        await quest.emit('timed:start');
        for (let i = 0; i < 5; i++) {
          await quest.emit('timed:action');
        }

        expect(quest.isUnlocked('speed-runner')).toBe(true);
      });
    });

    describe('Streak achievements', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Streak,
          id: 'daily-login',
          name: 'Dedicated Player',
          description: 'Log in 7 days in a row',
          trigger: 'daily:login',
          resetTrigger: 'daily:missed',
          target: 7,
        });
      });

      it('should track streak progress', async () => {
        await quest.emit('daily:login');
        await quest.emit('daily:login');
        await quest.emit('daily:login');

        expect(quest.getProgress('daily-login')).toBe(3);
      });

      it('should reset streak on reset trigger', async () => {
        await quest.emit('daily:login');
        await quest.emit('daily:login');
        await quest.emit('daily:missed');

        expect(quest.getProgress('daily-login')).toBe(0);
      });

      it('should unlock when streak target reached', async () => {
        for (let i = 0; i < 7; i++) {
          await quest.emit('daily:login');
        }

        expect(quest.isUnlocked('daily-login')).toBe(true);
      });
    });

    describe('Tiered achievements', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Tiered,
          id: 'master-collector',
          name: 'Master Collector',
          description: 'Collect items at different levels',
          trigger: 'item:collected',
          tiers: [
            { id: 'bronze', name: 'Bronze', target: 10 },
            { id: 'silver', name: 'Silver', target: 50 },
            { id: 'gold', name: 'Gold', target: 100 },
          ],
        });
      });

      it('should track progress toward tiers', async () => {
        await quest.emit('item:collected', { value: 15 });

        expect(quest.getProgress('master-collector')).toBe(15);
      });

      it('should report unlocked tiers', async () => {
        const result = await quest.emit('item:collected', { value: 55 });

        expect(result.achievements[0].tiersUnlocked).toContain('bronze');
        expect(result.achievements[0].tiersUnlocked).toContain('silver');
      });

      it('should unlock at highest tier', async () => {
        await quest.emit('item:collected', { value: 100 });

        expect(quest.isUnlocked('master-collector')).toBe(true);
      });

      it('should continue tracking after main unlock', async () => {
        await quest.emit('item:collected', { value: 100 });
        await quest.emit('item:collected', { value: 50 });

        expect(quest.getProgress('master-collector')).toBe(150);
      });
    });

    describe('Multiple achievements with same trigger', () => {
      beforeEach(() => {
        quest.register({
          type: AchievementType.Trigger,
          id: 'first-item',
          name: 'First Item',
          description: 'Collect your first item',
          trigger: 'item:collected',
        });
        quest.register({
          type: AchievementType.Incremental,
          id: 'collector',
          name: 'Collector',
          description: 'Collect 10 items',
          trigger: 'item:collected',
          target: 10,
        });
        quest.register({
          type: AchievementType.Tiered,
          id: 'master',
          name: 'Master',
          description: 'Master collector',
          trigger: 'item:collected',
          tiers: [
            { id: 'bronze', name: 'Bronze', target: 10 },
            { id: 'gold', name: 'Gold', target: 100 },
          ],
        });
      });

      it('should process all matching achievements', async () => {
        const result = await quest.emit('item:collected', { value: 5 });

        expect(result.processed).toBe(3);
        expect(result.unlocked).toBe(1); // First Item trigger
        expect(result.progressUpdated).toBe(2); // Collector and Master
      });

      it('should emit events for each achievement', async () => {
        const unlockHandler = vi.fn();
        const progressHandler = vi.fn();
        quest.on('unlock', unlockHandler);
        quest.on('progress', progressHandler);

        await quest.emit('item:collected');

        expect(unlockHandler).toHaveBeenCalledOnce();
        expect(progressHandler).toHaveBeenCalledTimes(2);
      });
    });

    describe('Achievements registered after first emit', () => {
      it('should include newly registered achievements', async () => {
        // Emit first (no achievements registered yet)
        await quest.emit('test:trigger');

        // Register achievement
        quest.register({
          type: AchievementType.Trigger,
          id: 'late-registration',
          name: 'Late',
          description: 'Registered late',
          trigger: 'test:trigger',
        });

        // Should now process the new achievement
        const result = await quest.emit('test:trigger');
        expect(result.processed).toBe(1);
        expect(result.unlocked).toBe(1);
      });
    });

    describe('Persistence', () => {
      it('should persist unlock state', async () => {
        quest.register({
          type: AchievementType.Trigger,
          id: 'persist-test',
          name: 'Persist',
          description: 'Test persistence',
          trigger: 'persist:trigger',
        });

        await quest.emit('persist:trigger');

        // Create new instance with same storage
        const adapter = createMemoryAdapter();
        const quest1 = new SideQuest({ storage: adapter });
        await quest1.ready;
        quest1.register({
          type: AchievementType.Trigger,
          id: 'persist-test',
          name: 'Persist',
          description: 'Test persistence',
          trigger: 'persist:trigger',
        });
        await quest1.emit('persist:trigger');

        const quest2 = new SideQuest({ storage: adapter });
        await quest2.ready;

        expect(quest2.isUnlocked('persist-test')).toBe(true);
      });

      it('should persist progress state', async () => {
        const adapter = createMemoryAdapter();
        const quest1 = new SideQuest({ storage: adapter });
        await quest1.ready;
        quest1.register({
          type: AchievementType.Incremental,
          id: 'progress-test',
          name: 'Progress',
          description: 'Test progress persistence',
          trigger: 'progress:trigger',
          target: 10,
        });

        await quest1.emit('progress:trigger', { value: 5 });

        const quest2 = new SideQuest({ storage: adapter });
        await quest2.ready;

        expect(quest2.getProgress('progress-test')).toBe(5);
      });
    });

    describe('Edge cases', () => {
      it('should handle achievement without trigger property gracefully', () => {
        // Achievement registered but config has no trigger field
        const achievement: Achievement = {
          type: AchievementType.Trigger,
          id: 'no-trigger',
          name: 'No Trigger',
          description: 'Has no trigger field',
        } as Achievement;

        quest.register(achievement);

        // Should not throw, just not match any triggers
        return expect(quest.emit('any:trigger')).resolves.toBeDefined();
      });

      it('should handle empty trigger name', async () => {
        const result = await quest.emit('');
        expect(result.processed).toBe(0);
      });

      it('should handle payload with extra metadata', async () => {
        quest.register({
          type: AchievementType.Incremental,
          id: 'metadata-test',
          name: 'Test',
          description: 'Test metadata',
          trigger: 'test:trigger',
          target: 10,
        });

        // Extra metadata should be ignored but not cause errors
        const result = await quest.emit('test:trigger', {
          value: 1,
          enemyType: 'boss',
          location: 'dungeon',
        });

        expect(result.processed).toBe(1);
        expect(quest.getProgress('metadata-test')).toBe(1);
      });
    });
  });
});
