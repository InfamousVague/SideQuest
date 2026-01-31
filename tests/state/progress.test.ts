import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  type TriggerAchievement,
  type IncrementalAchievement,
  type TieredAchievement,
} from '../../src/index.js';

describe('Progress Tracking', () => {
  let quest: SideQuest;

  const triggerAchievement: TriggerAchievement = {
    type: AchievementType.Trigger,
    id: 'first-login',
    name: 'Welcome!',
    description: 'Log in for the first time',
    trigger: 'user:login',
  };

  const incrementalAchievement: IncrementalAchievement = {
    type: AchievementType.Incremental,
    id: 'collector',
    name: 'Collector',
    description: 'Collect 100 items',
    trigger: 'item:collected',
    target: 100,
  };

  const tieredAchievement: TieredAchievement = {
    type: AchievementType.Tiered,
    id: 'ranks',
    name: 'Ranks',
    description: 'Rank up by collecting',
    trigger: 'item:collected',
    tiers: [
      { id: 'bronze', name: 'Bronze', target: 10 },
      { id: 'silver', name: 'Silver', target: 50 },
      { id: 'gold', name: 'Gold', target: 100 },
    ],
  };

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.register(triggerAchievement);
    quest.register(incrementalAchievement);
    quest.register(tieredAchievement);
  });

  describe('getProgress()', () => {
    it('should return 0 for achievements with no progress', () => {
      expect(quest.getProgress('collector')).toBe(0);
    });

    it('should return current progress value', async () => {
      await quest.setProgress('collector', 50);
      expect(quest.getProgress('collector')).toBe(50);
    });
  });

  describe('getProgressRecord()', () => {
    it('should return undefined for achievements with no progress', () => {
      expect(quest.getProgressRecord('collector')).toBeUndefined();
    });

    it('should return full progress record', async () => {
      await quest.setProgress('collector', 50);
      const record = quest.getProgressRecord('collector');

      expect(record).toBeDefined();
      expect(record?.current).toBe(50);
      expect(record?.startedAt).toBeTypeOf('number');
      expect(record?.lastUpdatedAt).toBeTypeOf('number');
    });
  });

  describe('setProgress()', () => {
    it('should set progress value', async () => {
      const record = await quest.setProgress('collector', 50);

      expect(record.current).toBe(50);
      expect(quest.getProgress('collector')).toBe(50);
    });

    it('should update existing progress', async () => {
      await quest.setProgress('collector', 50);
      await quest.setProgress('collector', 75);

      expect(quest.getProgress('collector')).toBe(75);
    });

    it('should preserve startedAt on updates', async () => {
      const first = await quest.setProgress('collector', 50);
      const second = await quest.setProgress('collector', 75);

      expect(first.startedAt).toBe(second.startedAt);
    });

    it('should update lastUpdatedAt on each set', async () => {
      const first = await quest.setProgress('collector', 50);

      // Wait a tiny bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 5));

      const second = await quest.setProgress('collector', 75);

      expect(second.lastUpdatedAt).toBeGreaterThanOrEqual(first.lastUpdatedAt!);
    });

    it('should throw error for unregistered achievement', async () => {
      await expect(quest.setProgress('nonexistent', 50)).rejects.toThrow(
        'Achievement with id "nonexistent" is not registered'
      );
    });
  });

  describe('incrementProgress()', () => {
    it('should increment from 0', async () => {
      const result = await quest.incrementProgress('collector');

      expect(result.previous).toBe(0);
      expect(result.current).toBe(1);
      expect(result.added).toBe(1);
    });

    it('should increment existing progress', async () => {
      await quest.setProgress('collector', 50);
      const result = await quest.incrementProgress('collector');

      expect(result.previous).toBe(50);
      expect(result.current).toBe(51);
      expect(result.added).toBe(1);
    });

    it('should increment by custom amount', async () => {
      const result = await quest.incrementProgress('collector', 10);

      expect(result.previous).toBe(0);
      expect(result.current).toBe(10);
      expect(result.added).toBe(10);
    });

    it('should handle multiple increments', async () => {
      await quest.incrementProgress('collector', 10);
      await quest.incrementProgress('collector', 20);
      const result = await quest.incrementProgress('collector', 5);

      expect(result.previous).toBe(30);
      expect(result.current).toBe(35);
    });

    it('should throw error for unregistered achievement', async () => {
      await expect(quest.incrementProgress('nonexistent')).rejects.toThrow(
        'Achievement with id "nonexistent" is not registered'
      );
    });
  });

  describe('resetProgress()', () => {
    it('should reset progress to undefined', async () => {
      await quest.setProgress('collector', 50);
      await quest.resetProgress('collector');

      expect(quest.getProgress('collector')).toBe(0);
      expect(quest.getProgressRecord('collector')).toBeUndefined();
    });

    it('should return true when progress was reset', async () => {
      await quest.setProgress('collector', 50);
      const result = await quest.resetProgress('collector');

      expect(result).toBe(true);
    });

    it('should return false when no progress existed', async () => {
      const result = await quest.resetProgress('collector');

      expect(result).toBe(false);
    });
  });

  describe('isProgressComplete()', () => {
    it('should return false for trigger achievements', () => {
      expect(quest.isProgressComplete('first-login')).toBe(false);
    });

    it('should return false when progress is below target', async () => {
      await quest.setProgress('collector', 50);
      expect(quest.isProgressComplete('collector')).toBe(false);
    });

    it('should return true when progress equals target', async () => {
      await quest.setProgress('collector', 100);
      expect(quest.isProgressComplete('collector')).toBe(true);
    });

    it('should return true when progress exceeds target', async () => {
      await quest.setProgress('collector', 150);
      expect(quest.isProgressComplete('collector')).toBe(true);
    });

    it('should check against highest tier for tiered achievements', async () => {
      await quest.setProgress('ranks', 50);
      expect(quest.isProgressComplete('ranks')).toBe(false);

      await quest.setProgress('ranks', 100);
      expect(quest.isProgressComplete('ranks')).toBe(true);
    });

    it('should throw error for unregistered achievement', () => {
      expect(() => quest.isProgressComplete('nonexistent')).toThrow(
        'Achievement with id "nonexistent" is not registered'
      );
    });
  });

  describe('persistence', () => {
    it('should persist progress across instances', async () => {
      const adapter = createMemoryAdapter();

      const quest1 = new SideQuest({ storage: adapter });
      await quest1.ready;
      quest1.register(incrementalAchievement);
      await quest1.setProgress('collector', 75);

      const quest2 = new SideQuest({ storage: adapter });
      await quest2.ready;
      quest2.register(incrementalAchievement);

      expect(quest2.getProgress('collector')).toBe(75);
    });

    it('should preserve timestamps across instances', async () => {
      const adapter = createMemoryAdapter();

      const quest1 = new SideQuest({ storage: adapter });
      await quest1.ready;
      quest1.register(incrementalAchievement);
      const record1 = await quest1.setProgress('collector', 50);

      const quest2 = new SideQuest({ storage: adapter });
      await quest2.ready;
      quest2.register(incrementalAchievement);
      const record2 = quest2.getProgressRecord('collector');

      expect(record2?.startedAt).toBe(record1.startedAt);
      expect(record2?.lastUpdatedAt).toBe(record1.lastUpdatedAt);
    });
  });

  describe('resetAll()', () => {
    it('should reset all unlock and progress state', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 50);

      await quest.resetAll();

      expect(quest.isUnlocked('first-login')).toBe(false);
      expect(quest.getProgress('collector')).toBe(0);
      expect(quest.getUnlockedCount()).toBe(0);
    });
  });
});
