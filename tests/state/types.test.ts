import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  isSideQuestState,
  normalizeState,
} from '../../src/core/state/index.js';

describe('State Types', () => {
  describe('createInitialState()', () => {
    it('should create empty state', () => {
      const state = createInitialState();

      expect(state.unlocks).toEqual({});
      expect(state.progress).toEqual({});
    });

    it('should create new object each call', () => {
      const state1 = createInitialState();
      const state2 = createInitialState();

      expect(state1).not.toBe(state2);
      expect(state1.unlocks).not.toBe(state2.unlocks);
    });
  });

  describe('isSideQuestState()', () => {
    it('should return true for valid state', () => {
      const state = { unlocks: {}, progress: {} };
      expect(isSideQuestState(state)).toBe(true);
    });

    it('should return true for state with data', () => {
      const state = {
        unlocks: { 'test-id': { unlockedAt: 123 } },
        progress: { 'test-id': { current: 50 } },
      };
      expect(isSideQuestState(state)).toBe(true);
    });

    it('should return false for null', () => {
      expect(isSideQuestState(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isSideQuestState(undefined)).toBe(false);
    });

    it('should return false for primitive', () => {
      expect(isSideQuestState('string')).toBe(false);
      expect(isSideQuestState(123)).toBe(false);
    });

    it('should return false for missing unlocks', () => {
      expect(isSideQuestState({ progress: {} })).toBe(false);
    });

    it('should return false for missing progress', () => {
      expect(isSideQuestState({ unlocks: {} })).toBe(false);
    });

    it('should return false for null unlocks', () => {
      expect(isSideQuestState({ unlocks: null, progress: {} })).toBe(false);
    });

    it('should return false for null progress', () => {
      expect(isSideQuestState({ unlocks: {}, progress: null })).toBe(false);
    });
  });

  describe('normalizeState()', () => {
    it('should return valid state from empty object', () => {
      const state = normalizeState({});

      expect(state.unlocks).toEqual({});
      expect(state.progress).toEqual({});
    });

    it('should preserve existing unlocks', () => {
      const unlocks = { 'test-id': { unlockedAt: 123 } };
      const state = normalizeState({ unlocks });

      expect(state.unlocks).toBe(unlocks);
    });

    it('should preserve existing progress', () => {
      const progress = { 'test-id': { current: 50 } };
      const state = normalizeState({ progress });

      expect(state.progress).toBe(progress);
    });

    it('should handle null unlocks', () => {
      const state = normalizeState({ unlocks: null, progress: {} });
      expect(state.unlocks).toEqual({});
    });

    it('should handle null progress', () => {
      const state = normalizeState({ unlocks: {}, progress: null });
      expect(state.progress).toEqual({});
    });

    it('should handle non-object unlocks', () => {
      const state = normalizeState({ unlocks: 'invalid', progress: {} });
      expect(state.unlocks).toEqual({});
    });

    it('should handle non-object progress', () => {
      const state = normalizeState({ unlocks: {}, progress: 123 });
      expect(state.progress).toEqual({});
    });
  });
});
