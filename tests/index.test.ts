import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  BountyType,
  type Bounty,
  type TriggerBounty,
  type IncrementalBounty,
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

    beforeEach(() => {
      quest = new SideQuest({
        storage: createMemoryAdapter(),
      });
    });

    describe('register()', () => {
      it('should register a single achievement', () => {
        quest.register(triggerBounty);

        const retrieved = quest.getBounty('first-login');
        expect(retrieved).toEqual(triggerBounty);
      });

      it('should throw error when registering duplicate ID', () => {
        quest.register(triggerBounty);

        expect(() => quest.register(triggerBounty)).toThrow(
          'Bounty with id "first-login" is already registered'
        );
      });

      it('should allow registering different achievements', () => {
        quest.register(triggerBounty);
        quest.register(incrementalBounty);

        expect(quest.getAllBounties()).toHaveLength(2);
      });
    });

    describe('registerAll()', () => {
      it('should register multiple achievements', () => {
        quest.registerAll([triggerBounty, incrementalBounty]);

        expect(quest.getAllBounties()).toHaveLength(2);
        expect(quest.getBounty('first-login')).toEqual(triggerBounty);
        expect(quest.getBounty('collector')).toEqual(
          incrementalBounty
        );
      });

      it('should throw error on duplicate and not register remaining', () => {
        quest.register(triggerBounty);

        expect(() =>
          quest.registerAll([triggerBounty, incrementalBounty])
        ).toThrow('Bounty with id "first-login" is already registered');

        // incrementalBounty should not have been registered
        expect(quest.getBounty('collector')).toBeUndefined();
      });

      it('should handle empty array', () => {
        quest.registerAll([]);
        expect(quest.getAllBounties()).toHaveLength(0);
      });
    });

    describe('getBounty()', () => {
      it('should return achievement by ID', () => {
        quest.register(triggerBounty);

        const result = quest.getBounty('first-login');
        expect(result).toEqual(triggerBounty);
      });

      it('should return undefined for unknown ID', () => {
        const result = quest.getBounty('nonexistent');
        expect(result).toBeUndefined();
      });
    });

    describe('getAllBounties()', () => {
      it('should return empty array when none registered', () => {
        const result = quest.getAllBounties();
        expect(result).toEqual([]);
      });

      it('should return all registered achievements', () => {
        quest.register(triggerBounty);
        quest.register(incrementalBounty);

        const result = quest.getAllBounties();
        expect(result).toHaveLength(2);
        expect(result).toContainEqual(triggerBounty);
        expect(result).toContainEqual(incrementalBounty);
      });

      it('should return a new array (not internal reference)', () => {
        quest.register(triggerBounty);

        const result1 = quest.getAllBounties();
        const result2 = quest.getAllBounties();

        expect(result1).not.toBe(result2);
        expect(result1).toEqual(result2);
      });
    });
  });
});
