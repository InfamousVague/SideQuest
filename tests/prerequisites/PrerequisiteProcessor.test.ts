import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PrerequisiteProcessor,
  type PrerequisiteProcessorConfig,
  type Bounty,
  BountyType,
  type UnlockRecord,
} from '../../src/core/index.js';

describe('PrerequisiteProcessor', () => {
  let bounties: Bounty[];
  let unlocked: Set<string>;
  let config: PrerequisiteProcessorConfig;
  let processor: PrerequisiteProcessor;

  beforeEach(() => {
    bounties = [];
    unlocked = new Set();

    config = {
      getAllBounties: () => bounties,
      isUnlocked: (id) => unlocked.has(id),
      getUnlockedCount: () => unlocked.size,
      unlock: async (id) => {
        if (unlocked.has(id)) {
          return { unlocked: false, record: { unlockedAt: 0 } };
        }
        unlocked.add(id);
        return { unlocked: true, record: { unlockedAt: Date.now() } };
      },
    };

    processor = new PrerequisiteProcessor(config);
  });

  describe('arePrerequisitesMet()', () => {
    it('should return false when no prerequisites defined', () => {
      const bounty: Bounty = {
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      };

      expect(processor.arePrerequisitesMet(bounty)).toBe(false);
    });

    it('should check specific required bounties', () => {
      const bounty: Bounty = {
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
        requires: ['prereq-1', 'prereq-2'],
      };

      expect(processor.arePrerequisitesMet(bounty)).toBe(false);

      unlocked.add('prereq-1');
      expect(processor.arePrerequisitesMet(bounty)).toBe(false);

      unlocked.add('prereq-2');
      expect(processor.arePrerequisitesMet(bounty)).toBe(true);
    });

    it('should check required unlock count', () => {
      const bounty: Bounty = {
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
        requiredUnlockCount: 3,
      };

      expect(processor.arePrerequisitesMet(bounty, 2)).toBe(false);
      expect(processor.arePrerequisitesMet(bounty, 3)).toBe(true);
      expect(processor.arePrerequisitesMet(bounty, 5)).toBe(true);
    });

    it('should check required group', () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a',
          group: 'combat',
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b',
          group: 'combat',
        },
        {
          type: BountyType.Trigger,
          id: 'c',
          name: 'C',
          description: 'C',
          trigger: 'c',
          group: 'trading',
        },
      ];

      const bounty: Bounty = {
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
        requiredUnlockCount: 2,
        requiredGroup: 'combat',
      };

      // Unlock trading bounty - doesn't count
      unlocked.add('c');
      expect(processor.arePrerequisitesMet(bounty)).toBe(false);

      // Unlock one combat - not enough
      unlocked.add('a');
      expect(processor.arePrerequisitesMet(bounty)).toBe(false);

      // Unlock second combat - now enough
      unlocked.add('b');
      expect(processor.arePrerequisitesMet(bounty)).toBe(true);
    });
  });

  describe('checkAndUnlock()', () => {
    it('should return empty array when no prerequisites met', async () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'test',
          name: 'Test',
          description: 'Test',
          trigger: 'test:trigger',
          requires: ['prereq'],
        },
      ];

      const results = await processor.checkAndUnlock();
      expect(results).toEqual([]);
    });

    it('should unlock bounties with met prerequisites', async () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'prereq',
          name: 'Prereq',
          description: 'Prereq',
          trigger: 'prereq:trigger',
        },
        {
          type: BountyType.Trigger,
          id: 'dependent',
          name: 'Dependent',
          description: 'Dependent',
          trigger: 'dependent:trigger',
          requires: ['prereq'],
        },
      ];

      unlocked.add('prereq');

      const results = await processor.checkAndUnlock();

      expect(results).toHaveLength(1);
      expect(results[0].bounty.id).toBe('dependent');
      expect(results[0].record.unlockedAt).toBeTypeOf('number');
    });

    it('should skip already unlocked bounties', async () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'test',
          name: 'Test',
          description: 'Test',
          trigger: 'test:trigger',
          requires: ['prereq'],
        },
      ];

      unlocked.add('prereq');
      unlocked.add('test'); // Already unlocked

      const results = await processor.checkAndUnlock();
      expect(results).toEqual([]);
    });

    it('should handle multiple bounties unlocking', async () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a',
          requires: ['base'],
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b',
          requires: ['base'],
        },
      ];

      unlocked.add('base');

      const results = await processor.checkAndUnlock();

      expect(results).toHaveLength(2);
      const ids = results.map((r) => r.bounty.id);
      expect(ids).toContain('a');
      expect(ids).toContain('b');
    });
  });

  describe('getUnlockedCountByGroup()', () => {
    it('should count only bounties in group', () => {
      bounties = [
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a',
          group: 'combat',
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b',
          group: 'combat',
        },
        {
          type: BountyType.Trigger,
          id: 'c',
          name: 'C',
          description: 'C',
          trigger: 'c',
          group: 'trading',
        },
        {
          type: BountyType.Trigger,
          id: 'd',
          name: 'D',
          description: 'D',
          trigger: 'd',
          // No group
        },
      ];

      unlocked.add('a');
      unlocked.add('b');
      unlocked.add('c');
      unlocked.add('d');

      expect(processor.getUnlockedCountByGroup('combat')).toBe(2);
      expect(processor.getUnlockedCountByGroup('trading')).toBe(1);
      expect(processor.getUnlockedCountByGroup('exploration')).toBe(0);
    });
  });
});
