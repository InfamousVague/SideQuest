import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  type TriggerAchievement,
  type IncrementalAchievement,
  type UnlockEventPayload,
  type ProgressEventPayload,
} from '../../src/index.js';

describe('SideQuest Events', () => {
  let quest: SideQuest;

  const triggerAchievement: TriggerAchievement = {
    type: AchievementType.Trigger,
    id: 'first-login',
    name: 'Welcome!',
    description: 'Log in for the first time',
    trigger: 'user:login',
    points: 10,
  };

  const incrementalAchievement: IncrementalAchievement = {
    type: AchievementType.Incremental,
    id: 'collector',
    name: 'Collector',
    description: 'Collect 100 items',
    trigger: 'item:collected',
    target: 100,
  };

  beforeEach(async () => {
    quest = new SideQuest({
      storage: createMemoryAdapter(),
    });
    await quest.ready;
    quest.register(triggerAchievement);
    quest.register(incrementalAchievement);
  });

  describe('unlock events', () => {
    it('should emit unlock event when achievement is unlocked', async () => {
      const listener = vi.fn();
      quest.on('unlock', listener);

      await quest.unlock('first-login');

      expect(listener).toHaveBeenCalledTimes(1);
      const payload: UnlockEventPayload = listener.mock.calls[0][0];
      expect(payload.achievement).toEqual(triggerAchievement);
      expect(payload.record.unlockedAt).toBeTypeOf('number');
    });

    it('should not emit unlock event for already unlocked', async () => {
      const listener = vi.fn();
      await quest.unlock('first-login');

      quest.on('unlock', listener);
      await quest.unlock('first-login');

      expect(listener).not.toHaveBeenCalled();
    });

    it('should support multiple unlock listeners', async () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      quest.on('unlock', listener1);
      quest.on('unlock', listener2);
      await quest.unlock('first-login');

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });

    it('should support unsubscribing from unlock events', async () => {
      const listener = vi.fn();
      const unsubscribe = quest.on('unlock', listener);

      unsubscribe();
      await quest.unlock('first-login');

      expect(listener).not.toHaveBeenCalled();
    });

    it('should support once() for unlock events', async () => {
      const listener = vi.fn();
      quest.once('unlock', listener);

      await quest.unlock('first-login');
      await quest.unlock('collector');

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('progress events', () => {
    it('should emit progress event on setProgress', async () => {
      const listener = vi.fn();
      quest.on('progress', listener);

      await quest.setProgress('collector', 50);

      expect(listener).toHaveBeenCalledTimes(1);
      const payload: ProgressEventPayload = listener.mock.calls[0][0];
      expect(payload.achievement).toEqual(incrementalAchievement);
      expect(payload.record.current).toBe(50);
      expect(payload.previous).toBe(0);
    });

    it('should emit progress event on incrementProgress', async () => {
      const listener = vi.fn();
      quest.on('progress', listener);

      await quest.incrementProgress('collector', 10);

      expect(listener).toHaveBeenCalledTimes(1);
      const payload: ProgressEventPayload = listener.mock.calls[0][0];
      expect(payload.achievement).toEqual(incrementalAchievement);
      expect(payload.record.current).toBe(10);
      expect(payload.previous).toBe(0);
    });

    it('should track previous value correctly', async () => {
      const listener = vi.fn();
      await quest.setProgress('collector', 25);

      quest.on('progress', listener);
      await quest.setProgress('collector', 50);

      const payload: ProgressEventPayload = listener.mock.calls[0][0];
      expect(payload.previous).toBe(25);
      expect(payload.record.current).toBe(50);
    });

    it('should support unsubscribing from progress events', async () => {
      const listener = vi.fn();
      const unsubscribe = quest.on('progress', listener);

      unsubscribe();
      await quest.setProgress('collector', 50);

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('off()', () => {
    it('should remove a specific listener', async () => {
      const listener = vi.fn();
      quest.on('unlock', listener);
      quest.off('unlock', listener);

      await quest.unlock('first-login');

      expect(listener).not.toHaveBeenCalled();
    });

    it('should return true when listener was removed', () => {
      const listener = vi.fn();
      quest.on('unlock', listener);

      const result = quest.off('unlock', listener);
      expect(result).toBe(true);
    });

    it('should return false when listener was not found', () => {
      const listener = vi.fn();
      const result = quest.off('unlock', listener);

      expect(result).toBe(false);
    });
  });

  describe('removeAllListeners()', () => {
    it('should remove all listeners for an event', async () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      quest.on('unlock', listener1);
      quest.on('unlock', listener2);
      quest.removeAllListeners('unlock');

      await quest.unlock('first-login');

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });

    it('should remove all listeners when no event specified', async () => {
      const unlockListener = vi.fn();
      const progressListener = vi.fn();

      quest.on('unlock', unlockListener);
      quest.on('progress', progressListener);
      quest.removeAllListeners();

      await quest.unlock('first-login');
      await quest.setProgress('collector', 50);

      expect(unlockListener).not.toHaveBeenCalled();
      expect(progressListener).not.toHaveBeenCalled();
    });
  });

  describe('event payload types', () => {
    it('unlock payload should have achievement and record', async () => {
      const listener = vi.fn();
      quest.on('unlock', listener);

      await quest.unlock('first-login');

      const payload: UnlockEventPayload = listener.mock.calls[0][0];
      expect(payload).toHaveProperty('achievement');
      expect(payload).toHaveProperty('record');
      expect(payload.achievement.id).toBe('first-login');
      expect(payload.record).toHaveProperty('unlockedAt');
    });

    it('progress payload should have achievement, record, and previous', async () => {
      const listener = vi.fn();
      quest.on('progress', listener);

      await quest.setProgress('collector', 50);

      const payload: ProgressEventPayload = listener.mock.calls[0][0];
      expect(payload).toHaveProperty('achievement');
      expect(payload).toHaveProperty('record');
      expect(payload).toHaveProperty('previous');
      expect(payload.achievement.id).toBe('collector');
      expect(payload.record).toHaveProperty('current');
      expect(payload.record).toHaveProperty('startedAt');
    });
  });
});
