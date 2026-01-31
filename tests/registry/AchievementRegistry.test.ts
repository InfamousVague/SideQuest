import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BountyRegistry,
  BountyType,
  TriggerProcessor,
} from '../../src/core/index.js';

describe('BountyRegistry', () => {
  let registry: BountyRegistry;

  beforeEach(() => {
    registry = new BountyRegistry();
  });

  describe('register()', () => {
    it('should register an achievement', () => {
      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test achievement',
        trigger: 'test:trigger',
      });

      expect(registry.has('test')).toBe(true);
      expect(registry.get('test')?.name).toBe('Test');
    });

    it('should throw on duplicate ID', () => {
      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      expect(() => {
        registry.register({
          type: BountyType.Trigger,
          id: 'test',
          name: 'Test 2',
          description: 'Test 2',
          trigger: 'test:trigger',
        });
      }).toThrow('already registered');
    });

    it('should notify trigger processor when set', () => {
      const mockProcessor = {
        indexBounty: vi.fn(),
        removeFromIndex: vi.fn(),
      } as unknown as TriggerProcessor;

      registry.setTriggerProcessor(mockProcessor);

      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      expect(mockProcessor.indexBounty).toHaveBeenCalledOnce();
    });
  });

  describe('registerAll()', () => {
    it('should register multiple achievements', () => {
      registry.registerAll([
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a:trigger',
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b:trigger',
        },
      ]);

      expect(registry.count).toBe(2);
    });
  });

  describe('unregister()', () => {
    it('should remove achievement', () => {
      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      const result = registry.unregister('test');

      expect(result).toBe(true);
      expect(registry.has('test')).toBe(false);
    });

    it('should return false for unknown ID', () => {
      expect(registry.unregister('unknown')).toBe(false);
    });

    it('should notify trigger processor', () => {
      const mockProcessor = {
        indexBounty: vi.fn(),
        removeFromIndex: vi.fn(),
      } as unknown as TriggerProcessor;

      registry.setTriggerProcessor(mockProcessor);

      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      registry.unregister('test');

      expect(mockProcessor.removeFromIndex).toHaveBeenCalledWith('test');
    });
  });

  describe('get()', () => {
    it('should return undefined for unknown ID', () => {
      expect(registry.get('unknown')).toBeUndefined();
    });

    it('should return achievement by ID', () => {
      registry.register({
        type: BountyType.Trigger,
        id: 'test',
        name: 'Test',
        description: 'Test',
        trigger: 'test:trigger',
      });

      expect(registry.get('test')?.id).toBe('test');
    });
  });

  describe('getAll()', () => {
    it('should return empty array initially', () => {
      expect(registry.getAll()).toEqual([]);
    });

    it('should return all achievements', () => {
      registry.registerAll([
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a:trigger',
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b:trigger',
        },
      ]);

      const all = registry.getAll();
      expect(all).toHaveLength(2);
    });
  });

  describe('iteration', () => {
    it('should be iterable', () => {
      registry.registerAll([
        {
          type: BountyType.Trigger,
          id: 'a',
          name: 'A',
          description: 'A',
          trigger: 'a:trigger',
        },
        {
          type: BountyType.Trigger,
          id: 'b',
          name: 'B',
          description: 'B',
          trigger: 'b:trigger',
        },
      ]);

      const ids = [...registry].map((a) => a.id);
      expect(ids).toContain('a');
      expect(ids).toContain('b');
    });
  });
});
