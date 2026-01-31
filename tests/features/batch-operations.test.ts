import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  BountyType,
  type TriggerBounty,
  type IncrementalBounty,
} from '../../src/index.js';

describe('Batch Operations', () => {
  let quest: SideQuest;

  const triggerBounty1: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'first-login',
    name: 'Welcome!',
    description: 'Log in for the first time',
    trigger: 'user:login',
  };

  const triggerBounty2: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'profile-complete',
    name: 'Profile Complete',
    description: 'Complete your profile',
    trigger: 'profile:complete',
  };

  const triggerBounty3: TriggerBounty = {
    type: BountyType.Trigger,
    id: 'first-post',
    name: 'First Post',
    description: 'Create your first post',
    trigger: 'post:create',
  };

  const incrementalBounty1: IncrementalBounty = {
    type: BountyType.Incremental,
    id: 'collector',
    name: 'Collector',
    description: 'Collect 10 items',
    trigger: 'item:collected',
    target: 10,
  };

  const incrementalBounty2: IncrementalBounty = {
    type: BountyType.Incremental,
    id: 'reader',
    name: 'Reader',
    description: 'Read 5 articles',
    trigger: 'article:read',
    target: 5,
  };

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.registerAll([
      triggerBounty1,
      triggerBounty2,
      triggerBounty3,
      incrementalBounty1,
      incrementalBounty2,
    ]);
  });

  describe('unlockMany()', () => {
    it('should unlock multiple bounties at once', async () => {
      const result = await quest.unlockMany([
        'first-login',
        'profile-complete',
        'first-post',
      ]);

      expect(result.unlocked).toHaveLength(3);
      expect(result.unlocked).toContain('first-login');
      expect(result.unlocked).toContain('profile-complete');
      expect(result.unlocked).toContain('first-post');
      expect(result.alreadyUnlocked).toHaveLength(0);
      expect(result.errors.size).toBe(0);
    });

    it('should track already unlocked bounties', async () => {
      await quest.unlock('first-login');

      const result = await quest.unlockMany([
        'first-login',
        'profile-complete',
      ]);

      expect(result.unlocked).toHaveLength(1);
      expect(result.unlocked).toContain('profile-complete');
      expect(result.alreadyUnlocked).toHaveLength(1);
      expect(result.alreadyUnlocked).toContain('first-login');
    });

    it('should track errors for non-existent bounties', async () => {
      const result = await quest.unlockMany([
        'first-login',
        'nonexistent-bounty',
        'profile-complete',
      ]);

      expect(result.unlocked).toHaveLength(2);
      expect(result.errors.size).toBe(1);
      expect(result.errors.has('nonexistent-bounty')).toBe(true);
    });

    it('should emit unlock events for each unlocked bounty', async () => {
      const unlockEvents: string[] = [];
      quest.on('unlock', ({ bounty }) => {
        unlockEvents.push(bounty.id);
      });

      await quest.unlockMany(['first-login', 'profile-complete']);

      expect(unlockEvents).toHaveLength(2);
      expect(unlockEvents).toContain('first-login');
      expect(unlockEvents).toContain('profile-complete');
    });

    it('should return results map with unlock records', async () => {
      const result = await quest.unlockMany(['first-login', 'profile-complete']);

      expect(result.results.size).toBe(2);
      expect(result.results.get('first-login')?.unlocked).toBe(true);
      expect(result.results.get('first-login')?.record.unlockedAt).toBeDefined();
      expect(result.results.get('profile-complete')?.unlocked).toBe(true);
    });

    it('should handle empty array', async () => {
      const result = await quest.unlockMany([]);

      expect(result.unlocked).toHaveLength(0);
      expect(result.alreadyUnlocked).toHaveLength(0);
      expect(result.errors.size).toBe(0);
    });
  });

  describe('emitMany()', () => {
    it('should process multiple triggers at once', async () => {
      const result = await quest.emitMany([
        'user:login',
        'profile:complete',
        'post:create',
      ]);

      expect(result.results).toHaveLength(3);
      expect(result.totalUnlocked).toBe(3);
      expect(result.bounties).toHaveLength(3);
    });

    it('should accept trigger objects with payloads', async () => {
      const result = await quest.emitMany([
        { trigger: 'item:collected', payload: { value: 5 } },
        { trigger: 'article:read', payload: { value: 3 } },
      ]);

      expect(result.results).toHaveLength(2);
      expect(quest.getProgress('collector')).toBe(5);
      expect(quest.getProgress('reader')).toBe(3);
    });

    it('should mix string triggers and trigger objects', async () => {
      const result = await quest.emitMany([
        'user:login',
        { trigger: 'item:collected', payload: { value: 10 } },
      ]);

      expect(result.results).toHaveLength(2);
      expect(quest.isUnlocked('first-login')).toBe(true);
      expect(quest.isUnlocked('collector')).toBe(true);
    });

    it('should emit events for each trigger', async () => {
      const unlockEvents: string[] = [];
      quest.on('unlock', ({ bounty }) => {
        unlockEvents.push(bounty.id);
      });

      await quest.emitMany(['user:login', 'profile:complete']);

      expect(unlockEvents).toHaveLength(2);
    });

    it('should handle empty array', async () => {
      const result = await quest.emitMany([]);

      expect(result.results).toHaveLength(0);
      expect(result.totalUnlocked).toBe(0);
      expect(result.bounties).toHaveLength(0);
    });
  });

  describe('setProgressMany()', () => {
    it('should set progress for multiple bounties at once', async () => {
      const records = await quest.setProgressMany([
        { bountyId: 'collector', value: 5 },
        { bountyId: 'reader', value: 3 },
      ]);

      expect(records).toHaveLength(2);
      expect(quest.getProgress('collector')).toBe(5);
      expect(quest.getProgress('reader')).toBe(3);
    });

    it('should emit progress events for each update', async () => {
      const progressEvents: string[] = [];
      quest.on('progress', ({ bounty }) => {
        progressEvents.push(bounty.id);
      });

      await quest.setProgressMany([
        { bountyId: 'collector', value: 5 },
        { bountyId: 'reader', value: 3 },
      ]);

      expect(progressEvents).toHaveLength(2);
      expect(progressEvents).toContain('collector');
      expect(progressEvents).toContain('reader');
    });

    it('should throw error for non-existent bounty', async () => {
      await expect(
        quest.setProgressMany([
          { bountyId: 'nonexistent', value: 5 },
        ])
      ).rejects.toThrow('Bounty with id "nonexistent" is not registered');
    });

    it('should return progress records with timestamps', async () => {
      const records = await quest.setProgressMany([
        { bountyId: 'collector', value: 5 },
      ]);

      expect(records[0].current).toBe(5);
      expect(records[0].startedAt).toBeDefined();
      expect(records[0].lastUpdatedAt).toBeDefined();
    });

    it('should handle empty array', async () => {
      const records = await quest.setProgressMany([]);
      expect(records).toHaveLength(0);
    });
  });
});
