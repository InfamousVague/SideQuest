import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  BountyType,
} from '../src/index.js';

describe('Achievement Prerequisites', () => {
  let quest: SideQuest;

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
  });

  describe('unregister()', () => {
    it('should remove achievement from registry', () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      const result = quest.unregister('test');

      expect(result).toBe(true);
      expect(quest.getBounty('test')).toBeUndefined();
    });

    it('should return false for unknown achievement', () => {
      const result = quest.unregister('unknown');
      expect(result).toBe(false);
    });

    it('should remove from trigger index', async () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      quest.unregister('test');

      // Emitting should not process the unregistered achievement
      const result = await quest.emit('test:trigger');
      expect(result.processed).toBe(0);
    });

    it('should not affect stored unlock state', async () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      await quest.unlock('test');
      quest.unregister('test');

      // Re-register and check unlock state persists
      quest.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      expect(quest.isUnlocked('test')).toBe(true);
    });
  });

  describe('requires (specific prerequisites)', () => {
    beforeEach(() => {
      quest.register({
        type: BountyType.Trigger,
        id: 'step-1',
        name: 'Step 1',
        description: 'First step',
        trigger: 'step:1',
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'step-2',
        name: 'Step 2',
        description: 'Second step',
        trigger: 'step:2',
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'completionist',
        name: 'Completionist',
        description: 'Complete all steps',
        trigger: 'never:used', // Won't be triggered directly
        requires: ['step-1', 'step-2'],
      });
    });

    it('should not unlock until all requirements met', async () => {
      await quest.unlock('step-1');

      expect(quest.isUnlocked('step-1')).toBe(true);
      expect(quest.isUnlocked('completionist')).toBe(false);
    });

    it('should auto-unlock when all requirements met', async () => {
      await quest.unlock('step-1');
      await quest.unlock('step-2');

      expect(quest.isUnlocked('completionist')).toBe(true);
    });

    it('should emit unlock event for auto-unlocked achievement', async () => {
      const unlockHandler = vi.fn();
      quest.on('unlock', unlockHandler);

      await quest.unlock('step-1');
      await quest.unlock('step-2');

      // Should have 3 unlock events: step-1, step-2, completionist
      expect(unlockHandler).toHaveBeenCalledTimes(3);
      expect(unlockHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          bounty: expect.objectContaining({ id: 'completionist' }),
        })
      );
    });

    it('should work with emit() trigger processing', async () => {
      await quest.emit('step:1');
      await quest.emit('step:2');

      expect(quest.isUnlocked('completionist')).toBe(true);
    });

    it('should handle order independence', async () => {
      await quest.unlock('step-2');
      await quest.unlock('step-1');

      expect(quest.isUnlocked('completionist')).toBe(true);
    });
  });

  describe('requiredUnlockCount (trophy hunter)', () => {
    beforeEach(() => {
      // Register 5 regular achievements
      for (let i = 1; i <= 5; i++) {
        quest.register({
          type: BountyType.Trigger,
          id: `achievement-${i}`,
          name: `Achievement ${i}`,
          description: `Test achievement ${i}`,
          trigger: `trigger:${i}`,
        });
      }

      // Trophy hunter achievement
      quest.register({
        type: BountyType.Trigger,
        id: 'trophy-hunter',
        name: 'Trophy Hunter',
        description: 'Unlock 3 achievements',
        trigger: 'never:used',
        requiredUnlockCount: 3,
      });
    });

    it('should not unlock until count reached', async () => {
      await quest.unlock('achievement-1');
      await quest.unlock('achievement-2');

      expect(quest.isUnlocked('trophy-hunter')).toBe(false);
    });

    it('should auto-unlock when count reached', async () => {
      await quest.unlock('achievement-1');
      await quest.unlock('achievement-2');
      await quest.unlock('achievement-3');

      expect(quest.isUnlocked('trophy-hunter')).toBe(true);
    });

    it('should work with any achievements', async () => {
      await quest.unlock('achievement-2');
      await quest.unlock('achievement-4');
      await quest.unlock('achievement-5');

      expect(quest.isUnlocked('trophy-hunter')).toBe(true);
    });

    it('should emit unlock event', async () => {
      const unlockHandler = vi.fn();
      quest.on('unlock', unlockHandler);

      await quest.unlock('achievement-1');
      await quest.unlock('achievement-2');
      await quest.unlock('achievement-3');

      expect(unlockHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          bounty: expect.objectContaining({ id: 'trophy-hunter' }),
        })
      );
    });
  });

  describe('combined requires and requiredUnlockCount', () => {
    beforeEach(() => {
      // Register regular achievements
      for (let i = 1; i <= 5; i++) {
        quest.register({
          type: BountyType.Trigger,
          id: `regular-${i}`,
          name: `Regular ${i}`,
          description: `Regular achievement ${i}`,
          trigger: `regular:${i}`,
        });
      }

      // Required specific achievements
      quest.register({
        type: BountyType.Trigger,
        id: 'boss-defeated',
        name: 'Boss Defeated',
        description: 'Defeat the boss',
        trigger: 'boss:defeated',
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'story-complete',
        name: 'Story Complete',
        description: 'Complete the story',
        trigger: 'story:complete',
      });

      // Combined requirement achievement
      quest.register({
        type: BountyType.Trigger,
        id: 'true-completionist',
        name: 'True Completionist',
        description: 'Complete story, defeat boss, and unlock 5 achievements',
        trigger: 'never:used',
        requires: ['boss-defeated', 'story-complete'],
        requiredUnlockCount: 5,
      });
    });

    it('should require both specific and count requirements', async () => {
      // Unlock 5 regular achievements
      for (let i = 1; i <= 5; i++) {
        await quest.unlock(`regular-${i}`);
      }

      // Count is met but specific requirements are not
      expect(quest.isUnlocked('true-completionist')).toBe(false);
    });

    it('should require specific achievements even if count is met', async () => {
      await quest.unlock('boss-defeated');

      // Unlock 4 more to meet count (5 total)
      for (let i = 1; i <= 4; i++) {
        await quest.unlock(`regular-${i}`);
      }

      // Count is met but story-complete is missing
      expect(quest.isUnlocked('true-completionist')).toBe(false);
    });

    it('should unlock when both requirements met', async () => {
      await quest.unlock('boss-defeated');
      await quest.unlock('story-complete');

      // Unlock 3 more to meet count (5 total)
      for (let i = 1; i <= 3; i++) {
        await quest.unlock(`regular-${i}`);
      }

      expect(quest.isUnlocked('true-completionist')).toBe(true);
    });
  });

  describe('chain unlocking', () => {
    it('should handle cascading auto-unlocks', async () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'base',
        name: 'Base',
        description: 'Base achievement',
        trigger: 'base:trigger',
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'tier-1',
        name: 'Tier 1',
        description: 'Requires base',
        trigger: 'never:used',
        requires: ['base'],
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'tier-2',
        name: 'Tier 2',
        description: 'Requires tier-1',
        trigger: 'never:used',
        requires: ['tier-1'],
      });

      // Single unlock should cascade
      await quest.emit('base:trigger');

      expect(quest.isUnlocked('base')).toBe(true);
      expect(quest.isUnlocked('tier-1')).toBe(true);
      expect(quest.isUnlocked('tier-2')).toBe(true);
    });
  });

  describe('requiredGroup (group-specific count)', () => {
    beforeEach(() => {
      // Trading achievements
      for (let i = 1; i <= 5; i++) {
        quest.register({
          type: BountyType.Trigger,
          id: `trading-${i}`,
          name: `Trading ${i}`,
          description: `Trading achievement ${i}`,
          trigger: `trading:${i}`,
          group: 'trading',
        });
      }

      // Combat achievements
      for (let i = 1; i <= 5; i++) {
        quest.register({
          type: BountyType.Trigger,
          id: `combat-${i}`,
          name: `Combat ${i}`,
          description: `Combat achievement ${i}`,
          trigger: `combat:${i}`,
          group: 'combat',
        });
      }

      // Trading master - requires 3 trading achievements
      quest.register({
        type: BountyType.Trigger,
        id: 'trading-master',
        name: 'Trading Master',
        description: 'Unlock 3 trading achievements',
        trigger: 'never:used',
        requiredUnlockCount: 3,
        requiredGroup: 'trading',
      });
    });

    it('should not count achievements from other groups', async () => {
      // Unlock 3 combat achievements (wrong group)
      await quest.unlock('combat-1');
      await quest.unlock('combat-2');
      await quest.unlock('combat-3');

      expect(quest.isUnlocked('trading-master')).toBe(false);
    });

    it('should count only achievements from specified group', async () => {
      // Unlock 2 trading + 3 combat
      await quest.unlock('trading-1');
      await quest.unlock('trading-2');
      await quest.unlock('combat-1');
      await quest.unlock('combat-2');
      await quest.unlock('combat-3');

      // Only 2 trading, need 3
      expect(quest.isUnlocked('trading-master')).toBe(false);
    });

    it('should unlock when group count is met', async () => {
      await quest.unlock('trading-1');
      await quest.unlock('trading-2');
      await quest.unlock('trading-3');

      expect(quest.isUnlocked('trading-master')).toBe(true);
    });

    it('should work with emit()', async () => {
      await quest.emit('trading:1');
      await quest.emit('trading:2');
      await quest.emit('trading:3');

      expect(quest.isUnlocked('trading-master')).toBe(true);
    });

    it('should work with combined requires and requiredGroup', async () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'special-trader',
        name: 'Special Trader',
        description: 'Complete tutorial and unlock 2 trading achievements',
        trigger: 'never:used',
        requires: ['combat-1'], // Specific requirement
        requiredUnlockCount: 2,
        requiredGroup: 'trading',
      });

      // Unlock 2 trading - not enough, need combat-1 too
      await quest.unlock('trading-1');
      await quest.unlock('trading-2');
      expect(quest.isUnlocked('special-trader')).toBe(false);

      // Unlock combat-1 - now both conditions met
      await quest.unlock('combat-1');
      expect(quest.isUnlocked('special-trader')).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should not auto-unlock achievement requiring itself', async () => {
      // Bounty that requires itself can never auto-unlock via prerequisites
      quest.register({
        type: BountyType.Trigger,
        id: 'self-referential',
        name: 'Self Referential',
        description: 'Requires itself (can never auto-unlock)',
        trigger: 'never:used',
        requires: ['self-referential'],
      });

      // Unlock something else to trigger prerequisite check
      quest.register({
        type: BountyType.Trigger,
        id: 'other',
        name: 'Other',
        description: 'Other achievement',
        trigger: 'other:trigger',
      });

      await quest.emit('other:trigger');

      // Self-referential can never satisfy its own requirement
      expect(quest.isUnlocked('self-referential')).toBe(false);
    });

    it('should not auto-unlock with missing required achievement', async () => {
      // Bounty that requires non-existent achievement can never auto-unlock
      quest.register({
        type: BountyType.Trigger,
        id: 'depends-on-missing',
        name: 'Depends on Missing',
        description: 'Requires non-existent achievement',
        trigger: 'never:used',
        requires: ['does-not-exist'],
      });

      // Unlock something else to trigger prerequisite check
      quest.register({
        type: BountyType.Trigger,
        id: 'other',
        name: 'Other',
        description: 'Other achievement',
        trigger: 'other:trigger',
      });

      await quest.emit('other:trigger');

      // Requirement can't be satisfied
      expect(quest.isUnlocked('depends-on-missing')).toBe(false);
    });

    it('should handle requiredUnlockCount of 0', async () => {
      quest.register({
        type: BountyType.Trigger,
        id: 'zero-required',
        name: 'Zero Required',
        description: 'Requires 0 unlocks',
        trigger: 'never:used',
        requiredUnlockCount: 0,
      });

      // Register and unlock something to trigger prerequisite check
      quest.register({
        type: BountyType.Trigger,
        id: 'dummy',
        name: 'Dummy',
        description: 'Dummy',
        trigger: 'dummy:trigger',
      });

      await quest.emit('dummy:trigger');

      // Should unlock since 0 requirement is always met
      expect(quest.isUnlocked('zero-required')).toBe(true);
    });

    it('should not double-unlock already unlocked achievement', async () => {
      const unlockHandler = vi.fn();

      quest.register({
        type: BountyType.Trigger,
        id: 'prereq',
        name: 'Prereq',
        description: 'Prerequisite',
        trigger: 'prereq:trigger',
      });
      quest.register({
        type: BountyType.Trigger,
        id: 'dependent',
        name: 'Dependent',
        description: 'Depends on prereq',
        trigger: 'dependent:trigger',
        requires: ['prereq'],
      });

      // Manually unlock dependent first
      await quest.unlock('dependent');

      quest.on('unlock', unlockHandler);

      // Now unlock prereq - should not re-emit for dependent
      await quest.unlock('prereq');

      expect(unlockHandler).toHaveBeenCalledTimes(1); // Only prereq
      expect(unlockHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          bounty: expect.objectContaining({ id: 'prereq' }),
        })
      );
    });
  });
});
