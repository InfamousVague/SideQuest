import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  type Achievement,
  type TriggerAchievement,
  type IncrementalAchievement,
} from '../src/index.js';

describe('SideQuest', () => {
  describe('initialization', () => {
    it('should instantiate with a storage adapter', () => {
      const quest = new SideQuest({
        storage: createMemoryAdapter(),
      });

      expect(quest).toBeInstanceOf(SideQuest);
    });

    it('should use default storage key', () => {
      const quest = new SideQuest({
        storage: createMemoryAdapter(),
      });

      expect(quest).toBeDefined();
      expect(quest.ready).toBeInstanceOf(Promise);
    });

    it('should accept custom storage key', () => {
      const quest = new SideQuest({
        storage: createMemoryAdapter(),
        storageKey: 'custom-key',
      });

      expect(quest).toBeDefined();
    });

    it('should resolve ready promise after load', async () => {
      const quest = new SideQuest({
        storage: createMemoryAdapter(),
      });

      await expect(quest.ready).resolves.toBeUndefined();
    });
  });

  describe('achievement registration', () => {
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

    beforeEach(() => {
      quest = new SideQuest({
        storage: createMemoryAdapter(),
      });
    });

    describe('register()', () => {
      it('should register a single achievement', () => {
        quest.register(triggerAchievement);

        const retrieved = quest.getAchievement('first-login');
        expect(retrieved).toEqual(triggerAchievement);
      });

      it('should throw error when registering duplicate ID', () => {
        quest.register(triggerAchievement);

        expect(() => quest.register(triggerAchievement)).toThrow(
          'Achievement with id "first-login" is already registered'
        );
      });

      it('should allow registering different achievements', () => {
        quest.register(triggerAchievement);
        quest.register(incrementalAchievement);

        expect(quest.getAllAchievements()).toHaveLength(2);
      });
    });

    describe('registerAll()', () => {
      it('should register multiple achievements', () => {
        quest.registerAll([triggerAchievement, incrementalAchievement]);

        expect(quest.getAllAchievements()).toHaveLength(2);
        expect(quest.getAchievement('first-login')).toEqual(triggerAchievement);
        expect(quest.getAchievement('collector')).toEqual(
          incrementalAchievement
        );
      });

      it('should throw error on duplicate and not register remaining', () => {
        quest.register(triggerAchievement);

        expect(() =>
          quest.registerAll([triggerAchievement, incrementalAchievement])
        ).toThrow('Achievement with id "first-login" is already registered');

        // incrementalAchievement should not have been registered
        expect(quest.getAchievement('collector')).toBeUndefined();
      });

      it('should handle empty array', () => {
        quest.registerAll([]);
        expect(quest.getAllAchievements()).toHaveLength(0);
      });
    });

    describe('getAchievement()', () => {
      it('should return achievement by ID', () => {
        quest.register(triggerAchievement);

        const result = quest.getAchievement('first-login');
        expect(result).toEqual(triggerAchievement);
      });

      it('should return undefined for unknown ID', () => {
        const result = quest.getAchievement('nonexistent');
        expect(result).toBeUndefined();
      });
    });

    describe('getAllAchievements()', () => {
      it('should return empty array when none registered', () => {
        const result = quest.getAllAchievements();
        expect(result).toEqual([]);
      });

      it('should return all registered achievements', () => {
        quest.register(triggerAchievement);
        quest.register(incrementalAchievement);

        const result = quest.getAllAchievements();
        expect(result).toHaveLength(2);
        expect(result).toContainEqual(triggerAchievement);
        expect(result).toContainEqual(incrementalAchievement);
      });

      it('should return a new array (not internal reference)', () => {
        quest.register(triggerAchievement);

        const result1 = quest.getAllAchievements();
        const result2 = quest.getAllAchievements();

        expect(result1).not.toBe(result2);
        expect(result1).toEqual(result2);
      });
    });
  });
});
