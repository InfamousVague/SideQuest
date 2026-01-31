import { describe, it, expect, beforeEach } from 'vitest';
import {
  UnlockManager,
  ProgressManager,
  type SideQuestState,
  createInitialState,
} from '../../src/core/state/index.js';

describe('UnlockManager', () => {
  let state: SideQuestState;
  let saveCount: number;
  let manager: UnlockManager;

  beforeEach(() => {
    state = createInitialState();
    saveCount = 0;
    manager = new UnlockManager({
      getState: () => state,
      saveState: async () => {
        saveCount++;
      },
    });
  });

  describe('unlock()', () => {
    it('should create unlock record with timestamp', async () => {
      const before = Date.now();
      const result = await manager.unlock('test-id');
      const after = Date.now();

      expect(result.unlocked).toBe(true);
      expect(result.alreadyUnlocked).toBe(false);
      expect(result.record.unlockedAt).toBeGreaterThanOrEqual(before);
      expect(result.record.unlockedAt).toBeLessThanOrEqual(after);
    });

    it('should call saveState on unlock', async () => {
      await manager.unlock('test-id');
      expect(saveCount).toBe(1);
    });

    it('should not call saveState when already unlocked', async () => {
      await manager.unlock('test-id');
      await manager.unlock('test-id');
      expect(saveCount).toBe(1);
    });

    it('should store unlock in state', async () => {
      await manager.unlock('test-id');
      expect(state.unlocks['test-id']).toBeDefined();
    });
  });

  describe('isUnlocked()', () => {
    it('should return false for unknown id', () => {
      expect(manager.isUnlocked('unknown')).toBe(false);
    });

    it('should return true after unlock', async () => {
      await manager.unlock('test-id');
      expect(manager.isUnlocked('test-id')).toBe(true);
    });
  });

  describe('getUnlockedIds()', () => {
    it('should return empty array initially', () => {
      expect(manager.getUnlockedIds()).toEqual([]);
    });

    it('should return all unlocked ids', async () => {
      await manager.unlock('a');
      await manager.unlock('b');
      await manager.unlock('c');

      const ids = manager.getUnlockedIds();
      expect(ids).toHaveLength(3);
      expect(ids).toContain('a');
      expect(ids).toContain('b');
      expect(ids).toContain('c');
    });
  });

  describe('lock()', () => {
    it('should remove unlock record', async () => {
      await manager.unlock('test-id');
      await manager.lock('test-id');

      expect(manager.isUnlocked('test-id')).toBe(false);
    });

    it('should return false for unknown id', async () => {
      const result = await manager.lock('unknown');
      expect(result).toBe(false);
    });

    it('should call saveState', async () => {
      await manager.unlock('test-id');
      saveCount = 0;
      await manager.lock('test-id');

      expect(saveCount).toBe(1);
    });
  });

  describe('getUnlock()', () => {
    it('should return undefined for unknown id', () => {
      expect(manager.getUnlock('unknown')).toBeUndefined();
    });

    it('should return unlock record', async () => {
      await manager.unlock('test-id');
      const record = manager.getUnlock('test-id');

      expect(record).toBeDefined();
      expect(record?.unlockedAt).toBeTypeOf('number');
    });
  });

  describe('getUnlockTime()', () => {
    it('should return undefined for unknown id', () => {
      expect(manager.getUnlockTime('unknown')).toBeUndefined();
    });

    it('should return unlock timestamp', async () => {
      const before = Date.now();
      await manager.unlock('test-id');
      const after = Date.now();

      const time = manager.getUnlockTime('test-id');
      expect(time).toBeGreaterThanOrEqual(before);
      expect(time).toBeLessThanOrEqual(after);
    });
  });

  describe('getUnlockedCount()', () => {
    it('should return 0 initially', () => {
      expect(manager.getUnlockedCount()).toBe(0);
    });

    it('should return count of unlocked', async () => {
      await manager.unlock('a');
      await manager.unlock('b');
      expect(manager.getUnlockedCount()).toBe(2);
    });
  });

  describe('reset()', () => {
    it('should clear all unlocks', async () => {
      await manager.unlock('a');
      await manager.unlock('b');
      await manager.reset();

      expect(manager.getUnlockedIds()).toEqual([]);
    });
  });
});

describe('ProgressManager', () => {
  let state: SideQuestState;
  let saveCount: number;
  let manager: ProgressManager;

  beforeEach(() => {
    state = createInitialState();
    saveCount = 0;
    manager = new ProgressManager({
      getState: () => state,
      saveState: async () => {
        saveCount++;
      },
    });
  });

  describe('get()', () => {
    it('should return 0 for unknown id', () => {
      expect(manager.get('unknown')).toBe(0);
    });

    it('should return current value', async () => {
      await manager.set('test-id', 50);
      expect(manager.get('test-id')).toBe(50);
    });
  });

  describe('set()', () => {
    it('should set progress value', async () => {
      const record = await manager.set('test-id', 50);
      expect(record.current).toBe(50);
    });

    it('should set timestamps', async () => {
      const before = Date.now();
      const record = await manager.set('test-id', 50);
      const after = Date.now();

      expect(record.startedAt).toBeGreaterThanOrEqual(before);
      expect(record.startedAt).toBeLessThanOrEqual(after);
      expect(record.lastUpdatedAt).toBeGreaterThanOrEqual(before);
      expect(record.lastUpdatedAt).toBeLessThanOrEqual(after);
    });

    it('should call saveState', async () => {
      await manager.set('test-id', 50);
      expect(saveCount).toBe(1);
    });
  });

  describe('increment()', () => {
    it('should increment from 0', async () => {
      const result = await manager.increment('test-id', 5);

      expect(result.previous).toBe(0);
      expect(result.current).toBe(5);
      expect(result.added).toBe(5);
    });

    it('should increment existing value', async () => {
      await manager.set('test-id', 10);
      const result = await manager.increment('test-id', 5);

      expect(result.previous).toBe(10);
      expect(result.current).toBe(15);
    });

    it('should default to increment of 1', async () => {
      const result = await manager.increment('test-id');
      expect(result.added).toBe(1);
    });
  });

  describe('restart()', () => {
    it('should reset value to 0 with new timestamps', async () => {
      await manager.set('test-id', 50);

      await new Promise(resolve => setTimeout(resolve, 5));

      const record = await manager.restart('test-id');

      expect(record.current).toBe(0);
      expect(record.startedAt).toBeTypeOf('number');
    });
  });

  describe('resetOne()', () => {
    it('should remove progress record', async () => {
      await manager.set('test-id', 50);
      await manager.resetOne('test-id');

      expect(manager.get('test-id')).toBe(0);
      expect(manager.getRecord('test-id')).toBeUndefined();
    });

    it('should return false for unknown id', async () => {
      const result = await manager.resetOne('unknown');
      expect(result).toBe(false);
    });
  });

  describe('resetAll()', () => {
    it('should clear all progress', async () => {
      await manager.set('a', 10);
      await manager.set('b', 20);
      await manager.resetAll();

      expect(manager.getAchievementIdsWithProgress()).toEqual([]);
    });
  });

  describe('hasProgress()', () => {
    it('should return false for unknown id', () => {
      expect(manager.hasProgress('unknown')).toBe(false);
    });

    it('should return true after setting progress', async () => {
      await manager.set('test-id', 0);
      expect(manager.hasProgress('test-id')).toBe(true);
    });
  });

  describe('getStartedAt()', () => {
    it('should return undefined for unknown id', () => {
      expect(manager.getStartedAt('unknown')).toBeUndefined();
    });

    it('should return startedAt timestamp', async () => {
      const before = Date.now();
      await manager.set('test-id', 10);
      const after = Date.now();

      const startedAt = manager.getStartedAt('test-id');
      expect(startedAt).toBeGreaterThanOrEqual(before);
      expect(startedAt).toBeLessThanOrEqual(after);
    });
  });

  describe('getLastUpdatedAt()', () => {
    it('should return undefined for unknown id', () => {
      expect(manager.getLastUpdatedAt('unknown')).toBeUndefined();
    });

    it('should return lastUpdatedAt timestamp', async () => {
      const before = Date.now();
      await manager.set('test-id', 10);
      const after = Date.now();

      const lastUpdatedAt = manager.getLastUpdatedAt('test-id');
      expect(lastUpdatedAt).toBeGreaterThanOrEqual(before);
      expect(lastUpdatedAt).toBeLessThanOrEqual(after);
    });
  });
});
