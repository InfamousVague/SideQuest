import { describe, it, expect } from 'vitest';
import {
  AchievementType,
  type Achievement,
  type TriggerAchievement,
  type IncrementalAchievement,
  type TimedAchievement,
  type StreakAchievement,
  type TieredAchievement,
  isAchievementType,
  isTriggerAchievement,
  isIncrementalAchievement,
  isTimedAchievement,
  isStreakAchievement,
  isTieredAchievement,
  isSecretAchievement,
  hasProgress,
  getMaxTarget,
} from '../../src/index.js';

// Test fixtures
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

const timedAchievement: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'speed-runner',
  name: 'Speed Runner',
  description: 'Complete 10 levels in 5 minutes',
  trigger: 'level:complete',
  target: 10,
  timeLimit: 300000,
};

const streakAchievement: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'daily-warrior',
  name: 'Daily Warrior',
  description: 'Log in 7 days in a row',
  trigger: 'daily:login',
  target: 7,
  maxInterval: 172800000, // 48 hours
};

const tieredAchievement: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'master-collector',
  name: 'Master Collector',
  description: 'Collect items to rank up',
  trigger: 'item:collected',
  tiers: [
    { id: 'bronze', name: 'Bronze', target: 10 },
    { id: 'silver', name: 'Silver', target: 50 },
    { id: 'gold', name: 'Gold', target: 100 },
  ],
};

const secretAchievement: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'hidden-gem',
  name: 'Hidden Gem',
  description: 'Find the secret',
  trigger: 'secret:found',
  secret: true,
  secretName: '???',
  secretDescription: 'A mystery...',
};

const allAchievements: Achievement[] = [
  triggerAchievement,
  incrementalAchievement,
  timedAchievement,
  streakAchievement,
  tieredAchievement,
];

describe('Achievement Type Guards', () => {
  describe('isAchievementType()', () => {
    it('should correctly identify trigger achievements', () => {
      expect(
        isAchievementType(triggerAchievement, AchievementType.Trigger)
      ).toBe(true);
      expect(
        isAchievementType(incrementalAchievement, AchievementType.Trigger)
      ).toBe(false);
    });

    it('should correctly identify incremental achievements', () => {
      expect(
        isAchievementType(incrementalAchievement, AchievementType.Incremental)
      ).toBe(true);
      expect(
        isAchievementType(triggerAchievement, AchievementType.Incremental)
      ).toBe(false);
    });

    it('should correctly identify all types', () => {
      expect(isAchievementType(timedAchievement, AchievementType.Timed)).toBe(
        true
      );
      expect(
        isAchievementType(streakAchievement, AchievementType.Streak)
      ).toBe(true);
      expect(
        isAchievementType(tieredAchievement, AchievementType.Tiered)
      ).toBe(true);
    });
  });

  describe('isTriggerAchievement()', () => {
    it('should return true for trigger achievements', () => {
      expect(isTriggerAchievement(triggerAchievement)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTriggerAchievement(incrementalAchievement)).toBe(false);
      expect(isTriggerAchievement(timedAchievement)).toBe(false);
      expect(isTriggerAchievement(streakAchievement)).toBe(false);
      expect(isTriggerAchievement(tieredAchievement)).toBe(false);
    });
  });

  describe('isIncrementalAchievement()', () => {
    it('should return true for incremental achievements', () => {
      expect(isIncrementalAchievement(incrementalAchievement)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isIncrementalAchievement(triggerAchievement)).toBe(false);
      expect(isIncrementalAchievement(timedAchievement)).toBe(false);
      expect(isIncrementalAchievement(streakAchievement)).toBe(false);
      expect(isIncrementalAchievement(tieredAchievement)).toBe(false);
    });
  });

  describe('isTimedAchievement()', () => {
    it('should return true for timed achievements', () => {
      expect(isTimedAchievement(timedAchievement)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTimedAchievement(triggerAchievement)).toBe(false);
      expect(isTimedAchievement(incrementalAchievement)).toBe(false);
      expect(isTimedAchievement(streakAchievement)).toBe(false);
      expect(isTimedAchievement(tieredAchievement)).toBe(false);
    });
  });

  describe('isStreakAchievement()', () => {
    it('should return true for streak achievements', () => {
      expect(isStreakAchievement(streakAchievement)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isStreakAchievement(triggerAchievement)).toBe(false);
      expect(isStreakAchievement(incrementalAchievement)).toBe(false);
      expect(isStreakAchievement(timedAchievement)).toBe(false);
      expect(isStreakAchievement(tieredAchievement)).toBe(false);
    });
  });

  describe('isTieredAchievement()', () => {
    it('should return true for tiered achievements', () => {
      expect(isTieredAchievement(tieredAchievement)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTieredAchievement(triggerAchievement)).toBe(false);
      expect(isTieredAchievement(incrementalAchievement)).toBe(false);
      expect(isTieredAchievement(timedAchievement)).toBe(false);
      expect(isTieredAchievement(streakAchievement)).toBe(false);
    });
  });

  describe('isSecretAchievement()', () => {
    it('should return true for secret achievements', () => {
      expect(isSecretAchievement(secretAchievement)).toBe(true);
    });

    it('should return false for non-secret achievements', () => {
      expect(isSecretAchievement(triggerAchievement)).toBe(false);
      expect(isSecretAchievement(incrementalAchievement)).toBe(false);
    });

    it('should return false when secret is explicitly false', () => {
      const notSecret: TriggerAchievement = {
        ...triggerAchievement,
        secret: false,
      };
      expect(isSecretAchievement(notSecret)).toBe(false);
    });
  });

  describe('hasProgress()', () => {
    it('should return false for trigger achievements', () => {
      expect(hasProgress(triggerAchievement)).toBe(false);
    });

    it('should return true for all progress-based achievements', () => {
      expect(hasProgress(incrementalAchievement)).toBe(true);
      expect(hasProgress(timedAchievement)).toBe(true);
      expect(hasProgress(streakAchievement)).toBe(true);
      expect(hasProgress(tieredAchievement)).toBe(true);
    });
  });

  describe('getMaxTarget()', () => {
    it('should return target for incremental achievements', () => {
      expect(getMaxTarget(incrementalAchievement)).toBe(100);
    });

    it('should return target for timed achievements', () => {
      expect(getMaxTarget(timedAchievement)).toBe(10);
    });

    it('should return target for streak achievements', () => {
      expect(getMaxTarget(streakAchievement)).toBe(7);
    });

    it('should return highest tier target for tiered achievements', () => {
      expect(getMaxTarget(tieredAchievement)).toBe(100);
    });

    it('should handle single-tier tiered achievements', () => {
      const singleTier: TieredAchievement = {
        ...tieredAchievement,
        tiers: [{ id: 'only', name: 'Only Tier', target: 25 }],
      };
      expect(getMaxTarget(singleTier)).toBe(25);
    });
  });
});
