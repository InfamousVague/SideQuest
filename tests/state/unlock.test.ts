import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  type TriggerAchievement,
  type IncrementalAchievement,
} from '../../src/index.js';

describe('Unlock Tracking', () => {
  let quest: SideQuest;

  const triggerAchievement: TriggerAchievement = {
    type: AchievementType.Trigger,
    id: 'first-login',
    name: 'Welcome!',
    description: 'Log in for the first time',
    trigger: 'user:login',
    points: 10,
  };

  const incrementalAchievement: IncrementalAchievement = {
    type: AchievementType.Incremental,
    id: 'collector',
    name: 'Collector',
    description: 'Collect 100 items',
    trigger: 'item:collected',
    target: 100,
  };

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.register(triggerAchievement);
    quest.register(incrementalAchievement);
  });

  describe('unlock()', () => {
    it('should unlock an achievement', async () => {
      const result = await quest.unlock('first-login');

      expect(result.unlocked).toBe(true);
      expect(result.record).toBeDefined();
      expect(result.record.unlockedAt).toBeTypeOf('number');
    });

    it('should return unlocked: false for already unlocked achievements', async () => {
      await quest.unlock('first-login');
      const result = await quest.unlock('first-login');

      expect(result.unlocked).toBe(false);
      expect(result.record).toBeDefined();
    });

    it('should preserve unlock timestamp on repeated unlock attempts', async () => {
      const first = await quest.unlock('first-login');
      const second = await quest.unlock('first-login');

      expect(first.record.unlockedAt).toBe(second.record.unlockedAt);
    });

    it('should throw error for unregistered achievement', async () => {
      await expect(quest.unlock('nonexistent')).rejects.toThrow(
        'Achievement with id "nonexistent" is not registered'
      );
    });
  });

  describe('isUnlocked()', () => {
    it('should return false for locked achievements', () => {
      expect(quest.isUnlocked('first-login')).toBe(false);
    });

    it('should return true for unlocked achievements', async () => {
      await quest.unlock('first-login');
      expect(quest.isUnlocked('first-login')).toBe(true);
    });

    it('should return false for unregistered achievements', () => {
      expect(quest.isUnlocked('nonexistent')).toBe(false);
    });
  });

  describe('getUnlock()', () => {
    it('should return undefined for locked achievements', () => {
      expect(quest.getUnlock('first-login')).toBeUndefined();
    });

    it('should return unlock record for unlocked achievements', async () => {
      await quest.unlock('first-login');
      const record = quest.getUnlock('first-login');

      expect(record).toBeDefined();
      expect(record?.unlockedAt).toBeTypeOf('number');
    });
  });

  describe('getUnlockedAchievements()', () => {
    it('should return empty array when nothing unlocked', () => {
      expect(quest.getUnlockedAchievements()).toEqual([]);
    });

    it('should return unlocked achievement definitions', async () => {
      await quest.unlock('first-login');
      const unlocked = quest.getUnlockedAchievements();

      expect(unlocked).toHaveLength(1);
      expect(unlocked[0]).toEqual(triggerAchievement);
    });

    it('should return multiple unlocked achievements', async () => {
      await quest.unlock('first-login');
      await quest.unlock('collector');
      const unlocked = quest.getUnlockedAchievements();

      expect(unlocked).toHaveLength(2);
    });
  });

  describe('getUnlockedCount()', () => {
    it('should return 0 when nothing unlocked', () => {
      expect(quest.getUnlockedCount()).toBe(0);
    });

    it('should return count of unlocked achievements', async () => {
      await quest.unlock('first-login');
      expect(quest.getUnlockedCount()).toBe(1);

      await quest.unlock('collector');
      expect(quest.getUnlockedCount()).toBe(2);
    });
  });

  describe('lock()', () => {
    it('should lock an unlocked achievement', async () => {
      await quest.unlock('first-login');
      expect(quest.isUnlocked('first-login')).toBe(true);

      const result = await quest.lock('first-login');
      expect(result).toBe(true);
      expect(quest.isUnlocked('first-login')).toBe(false);
    });

    it('should return false when achievement was not unlocked', async () => {
      const result = await quest.lock('first-login');
      expect(result).toBe(false);
    });
  });

  describe('persistence', () => {
    it('should persist unlock state across instances', async () => {
      const adapter = createMemoryAdapter();

      const quest1 = new SideQuest({ storage: adapter });
      await quest1.ready;
      quest1.register(triggerAchievement);
      await quest1.unlock('first-login');

      const quest2 = new SideQuest({ storage: adapter });
      await quest2.ready;
      quest2.register(triggerAchievement);

      expect(quest2.isUnlocked('first-login')).toBe(true);
    });

    it('should preserve unlock timestamps across instances', async () => {
      const adapter = createMemoryAdapter();

      const quest1 = new SideQuest({ storage: adapter });
      await quest1.ready;
      quest1.register(triggerAchievement);
      const result = await quest1.unlock('first-login');
      const originalTime = result.record.unlockedAt;

      const quest2 = new SideQuest({ storage: adapter });
      await quest2.ready;
      quest2.register(triggerAchievement);

      expect(quest2.getUnlock('first-login')?.unlockedAt).toBe(originalTime);
    });
  });
});
