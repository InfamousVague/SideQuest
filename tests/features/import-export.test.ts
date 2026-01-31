import { describe, it, expect, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  BountyType,
  type TriggerBounty,
  type IncrementalBounty,
  type ExportedState,
} from '../../src/index.js';

describe('Import/Export', () => {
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
    description: 'Collect 10 items',
    trigger: 'item:collected',
    target: 10,
  };

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.registerAll([triggerBounty, incrementalBounty]);
  });

  describe('exportState()', () => {
    it('should export empty state', () => {
      const exported = quest.exportState();

      expect(exported.version).toBe(1);
      expect(exported.exportedAt).toBeDefined();
      expect(exported.unlocks).toEqual({});
      expect(exported.progress).toEqual({});
    });

    it('should export unlock state', async () => {
      await quest.unlock('first-login');

      const exported = quest.exportState();

      expect(Object.keys(exported.unlocks)).toHaveLength(1);
      expect(exported.unlocks['first-login']).toBeDefined();
      expect(exported.unlocks['first-login'].unlockedAt).toBeDefined();
    });

    it('should export progress state', async () => {
      await quest.setProgress('collector', 5);

      const exported = quest.exportState();

      expect(Object.keys(exported.progress)).toHaveLength(1);
      expect(exported.progress['collector'].current).toBe(5);
    });

    it('should export combined state', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 5);

      const exported = quest.exportState();

      expect(Object.keys(exported.unlocks)).toHaveLength(1);
      expect(Object.keys(exported.progress)).toHaveLength(1);
    });
  });

  describe('exportStateJSON()', () => {
    it('should export state as valid JSON string', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 5);

      const json = quest.exportStateJSON();
      const parsed = JSON.parse(json);

      expect(parsed.version).toBe(1);
      expect(parsed.unlocks['first-login']).toBeDefined();
      expect(parsed.progress['collector'].current).toBe(5);
    });
  });

  describe('importState()', () => {
    it('should import state to empty instance', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 5);
      const exported = quest.exportState();

      // Create new instance
      const quest2 = new SideQuest({
        storage: createMemoryAdapter(),
      });
      await quest2.ready;
      quest2.registerAll([triggerBounty, incrementalBounty]);

      const result = await quest2.importState(exported);

      expect(result.imported).toBe(true);
      expect(result.unlocksImported).toBe(1);
      expect(result.progressImported).toBe(1);
      expect(quest2.isUnlocked('first-login')).toBe(true);
      expect(quest2.getProgress('collector')).toBe(5);
    });

    it('should replace existing state by default', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 3);

      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {},
        progress: {
          collector: { current: 7, startedAt: Date.now(), lastUpdatedAt: Date.now() },
        },
      };

      await quest.importState(exported);

      expect(quest.isUnlocked('first-login')).toBe(false);
      expect(quest.getProgress('collector')).toBe(7);
    });

    it('should merge with existing state when merge=true', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 3);

      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {},
        progress: {
          collector: { current: 7, startedAt: Date.now(), lastUpdatedAt: Date.now() },
        },
      };

      await quest.importState(exported, { merge: true });

      // Existing unlock should be preserved
      expect(quest.isUnlocked('first-login')).toBe(true);
      // Existing progress should be preserved (not overwritten)
      expect(quest.getProgress('collector')).toBe(3);
    });

    it('should validate bounty IDs by default', async () => {
      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {
          'unknown-bounty': { unlockedAt: Date.now() },
          'first-login': { unlockedAt: Date.now() },
        },
        progress: {},
      };

      const result = await quest.importState(exported);

      expect(result.imported).toBe(true);
      expect(result.unlocksImported).toBe(1);
      expect(result.errors).toContain('Unknown bounty ID in unlocks: unknown-bounty');
    });

    it('should skip validation when skipValidation=true', async () => {
      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {
          'unknown-bounty': { unlockedAt: Date.now() },
        },
        progress: {},
      };

      const result = await quest.importState(exported, { skipValidation: true });

      expect(result.imported).toBe(true);
      expect(result.unlocksImported).toBe(1);
      expect(result.errors).toBeUndefined();
    });

    it('should fail on invalid version', async () => {
      const exported = {
        exportedAt: Date.now(),
        unlocks: {},
        progress: {},
      } as ExportedState;

      const result = await quest.importState(exported);

      expect(result.imported).toBe(false);
      expect(result.errors).toContain('Invalid export: missing version');
    });

    it('should fail on missing unlocks', async () => {
      const exported = {
        version: 1,
        exportedAt: Date.now(),
        progress: {},
      } as ExportedState;

      const result = await quest.importState(exported);

      expect(result.imported).toBe(false);
      expect(result.errors).toContain('Invalid export: missing or invalid unlocks');
    });

    it('should emit stateImported event', async () => {
      let eventFired = false;
      quest.on('stateImported', ({ result }) => {
        eventFired = true;
        expect(result.imported).toBe(true);
      });

      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {
          'first-login': { unlockedAt: Date.now() },
        },
        progress: {},
      };

      await quest.importState(exported);

      expect(eventFired).toBe(true);
    });
  });

  describe('importStateJSON()', () => {
    it('should import valid JSON string', async () => {
      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {
          'first-login': { unlockedAt: Date.now() },
        },
        progress: {
          collector: { current: 5, startedAt: Date.now(), lastUpdatedAt: Date.now() },
        },
      };
      const json = JSON.stringify(exported);

      const result = await quest.importStateJSON(json);

      expect(result.imported).toBe(true);
      expect(quest.isUnlocked('first-login')).toBe(true);
      expect(quest.getProgress('collector')).toBe(5);
    });

    it('should fail on invalid JSON', async () => {
      const result = await quest.importStateJSON('invalid json');

      expect(result.imported).toBe(false);
      expect(result.errors?.[0]).toContain('Failed to parse JSON');
    });

    it('should support import options', async () => {
      await quest.unlock('first-login');

      const exported: ExportedState = {
        version: 1,
        exportedAt: Date.now(),
        unlocks: {},
        progress: {},
      };

      const result = await quest.importStateJSON(JSON.stringify(exported), { merge: true });

      expect(result.imported).toBe(true);
      expect(quest.isUnlocked('first-login')).toBe(true);
    });
  });

  describe('round-trip', () => {
    it('should preserve state through export/import cycle', async () => {
      await quest.unlock('first-login');
      await quest.setProgress('collector', 7);

      const json = quest.exportStateJSON();

      // Create new instance
      const quest2 = new SideQuest({
        storage: createMemoryAdapter(),
      });
      await quest2.ready;
      quest2.registerAll([triggerBounty, incrementalBounty]);

      await quest2.importStateJSON(json);

      expect(quest2.isUnlocked('first-login')).toBe(true);
      expect(quest2.getProgress('collector')).toBe(7);
    });
  });
});
