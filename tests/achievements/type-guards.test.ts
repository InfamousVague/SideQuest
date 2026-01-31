import { describe, it, expect } from 'vitest';
import {
  BountyType,
  type Bounty,
  type TriggerBounty,
  type IncrementalBounty,
  type TimedBounty,
  type StreakBounty,
  type TieredBounty,
  isBountyType,
  isTriggerBounty,
  isIncrementalBounty,
  isTimedBounty,
  isStreakBounty,
  isTieredBounty,
  isSecretBounty,
  hasProgress,
  getMaxTarget,
} from '../../src/index.js';

// Test fixtures
const triggerBounty: TriggerBounty = {
  type: BountyType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
};

const incrementalBounty: IncrementalBounty = {
  type: BountyType.Incremental,
  id: 'collector',
  name: 'Collector',
  description: 'Collect 100 items',
  trigger: 'item:collected',
  target: 100,
};

const timedBounty: TimedBounty = {
  type: BountyType.Timed,
  id: 'speed-runner',
  name: 'Speed Runner',
  description: 'Complete 10 levels in 5 minutes',
  trigger: 'level:complete',
  target: 10,
  timeLimit: 300000,
};

const streakBounty: StreakBounty = {
  type: BountyType.Streak,
  id: 'daily-warrior',
  name: 'Daily Warrior',
  description: 'Log in 7 days in a row',
  trigger: 'daily:login',
  target: 7,
  maxInterval: 172800000, // 48 hours
};

const tieredBounty: TieredBounty = {
  type: BountyType.Tiered,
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

const secretBounty: TriggerBounty = {
  type: BountyType.Trigger,
  id: 'hidden-gem',
  name: 'Hidden Gem',
  description: 'Find the secret',
  trigger: 'secret:found',
  secret: true,
  secretName: '???',
  secretDescription: 'A mystery...',
};

const allAchievements: Bounty[] = [
  triggerBounty,
  incrementalBounty,
  timedBounty,
  streakBounty,
  tieredBounty,
];

describe('Achievement Type Guards', () => {
  describe('isBountyType()', () => {
    it('should correctly identify trigger achievements', () => {
      expect(
        isBountyType(triggerBounty, BountyType.Trigger)
      ).toBe(true);
      expect(
        isBountyType(incrementalBounty, BountyType.Trigger)
      ).toBe(false);
    });

    it('should correctly identify incremental achievements', () => {
      expect(
        isBountyType(incrementalBounty, BountyType.Incremental)
      ).toBe(true);
      expect(
        isBountyType(triggerBounty, BountyType.Incremental)
      ).toBe(false);
    });

    it('should correctly identify all types', () => {
      expect(isBountyType(timedBounty, BountyType.Timed)).toBe(
        true
      );
      expect(
        isBountyType(streakBounty, BountyType.Streak)
      ).toBe(true);
      expect(
        isBountyType(tieredBounty, BountyType.Tiered)
      ).toBe(true);
    });
  });

  describe('isTriggerBounty()', () => {
    it('should return true for trigger achievements', () => {
      expect(isTriggerBounty(triggerBounty)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTriggerBounty(incrementalBounty)).toBe(false);
      expect(isTriggerBounty(timedBounty)).toBe(false);
      expect(isTriggerBounty(streakBounty)).toBe(false);
      expect(isTriggerBounty(tieredBounty)).toBe(false);
    });
  });

  describe('isIncrementalBounty()', () => {
    it('should return true for incremental achievements', () => {
      expect(isIncrementalBounty(incrementalBounty)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isIncrementalBounty(triggerBounty)).toBe(false);
      expect(isIncrementalBounty(timedBounty)).toBe(false);
      expect(isIncrementalBounty(streakBounty)).toBe(false);
      expect(isIncrementalBounty(tieredBounty)).toBe(false);
    });
  });

  describe('isTimedBounty()', () => {
    it('should return true for timed achievements', () => {
      expect(isTimedBounty(timedBounty)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTimedBounty(triggerBounty)).toBe(false);
      expect(isTimedBounty(incrementalBounty)).toBe(false);
      expect(isTimedBounty(streakBounty)).toBe(false);
      expect(isTimedBounty(tieredBounty)).toBe(false);
    });
  });

  describe('isStreakBounty()', () => {
    it('should return true for streak achievements', () => {
      expect(isStreakBounty(streakBounty)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isStreakBounty(triggerBounty)).toBe(false);
      expect(isStreakBounty(incrementalBounty)).toBe(false);
      expect(isStreakBounty(timedBounty)).toBe(false);
      expect(isStreakBounty(tieredBounty)).toBe(false);
    });
  });

  describe('isTieredBounty()', () => {
    it('should return true for tiered achievements', () => {
      expect(isTieredBounty(tieredBounty)).toBe(true);
    });

    it('should return false for other types', () => {
      expect(isTieredBounty(triggerBounty)).toBe(false);
      expect(isTieredBounty(incrementalBounty)).toBe(false);
      expect(isTieredBounty(timedBounty)).toBe(false);
      expect(isTieredBounty(streakBounty)).toBe(false);
    });
  });

  describe('isSecretBounty()', () => {
    it('should return true for secret achievements', () => {
      expect(isSecretBounty(secretBounty)).toBe(true);
    });

    it('should return false for non-secret achievements', () => {
      expect(isSecretBounty(triggerBounty)).toBe(false);
      expect(isSecretBounty(incrementalBounty)).toBe(false);
    });

    it('should return false when secret is explicitly false', () => {
      const notSecret: TriggerBounty = {
        ...triggerBounty,
        secret: false,
      };
      expect(isSecretBounty(notSecret)).toBe(false);
    });
  });

  describe('hasProgress()', () => {
    it('should return false for trigger achievements', () => {
      expect(hasProgress(triggerBounty)).toBe(false);
    });

    it('should return true for all progress-based achievements', () => {
      expect(hasProgress(incrementalBounty)).toBe(true);
      expect(hasProgress(timedBounty)).toBe(true);
      expect(hasProgress(streakBounty)).toBe(true);
      expect(hasProgress(tieredBounty)).toBe(true);
    });
  });

  describe('getMaxTarget()', () => {
    it('should return target for incremental achievements', () => {
      expect(getMaxTarget(incrementalBounty)).toBe(100);
    });

    it('should return target for timed achievements', () => {
      expect(getMaxTarget(timedBounty)).toBe(10);
    });

    it('should return target for streak achievements', () => {
      expect(getMaxTarget(streakBounty)).toBe(7);
    });

    it('should return highest tier target for tiered achievements', () => {
      expect(getMaxTarget(tieredBounty)).toBe(100);
    });

    it('should handle single-tier tiered achievements', () => {
      const singleTier: TieredBounty = {
        ...tieredBounty,
        tiers: [{ id: 'only', name: 'Only Tier', target: 25 }],
      };
      expect(getMaxTarget(singleTier)).toBe(25);
    });
  });
});
