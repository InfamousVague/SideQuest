import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from '../../src/core/events/index.js';

interface TestEventMap {
  message: { text: string };
  count: { value: number };
  [key: string]: { text: string } | { value: number };
}

describe('EventEmitter', () => {
  let emitter: EventEmitter<TestEventMap>;

  beforeEach(() => {
    emitter = new EventEmitter<TestEventMap>();
  });

  describe('on()', () => {
    it('should add a listener', () => {
      const listener = vi.fn();
      emitter.on('message', listener);

      emitter.emit('message', { text: 'hello' });

      expect(listener).toHaveBeenCalledWith({ text: 'hello' });
    });

    it('should support multiple listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('message', listener1);
      emitter.on('message', listener2);
      emitter.emit('message', { text: 'hello' });

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });

    it('should return unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = emitter.on('message', listener);

      unsubscribe();
      emitter.emit('message', { text: 'hello' });

      expect(listener).not.toHaveBeenCalled();
    });

    it('should handle different event types independently', () => {
      const messageListener = vi.fn();
      const countListener = vi.fn();

      emitter.on('message', messageListener);
      emitter.on('count', countListener);
      emitter.emit('message', { text: 'hello' });

      expect(messageListener).toHaveBeenCalled();
      expect(countListener).not.toHaveBeenCalled();
    });
  });

  describe('once()', () => {
    it('should fire listener only once', () => {
      const listener = vi.fn();
      emitter.once('message', listener);

      emitter.emit('message', { text: 'first' });
      emitter.emit('message', { text: 'second' });

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith({ text: 'first' });
    });

    it('should return unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = emitter.once('message', listener);

      unsubscribe();
      emitter.emit('message', { text: 'hello' });

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('off()', () => {
    it('should remove a specific listener', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('message', listener1);
      emitter.on('message', listener2);
      emitter.off('message', listener1);
      emitter.emit('message', { text: 'hello' });

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });

    it('should return true when listener was removed', () => {
      const listener = vi.fn();
      emitter.on('message', listener);

      const result = emitter.off('message', listener);
      expect(result).toBe(true);
    });

    it('should return false when listener was not found', () => {
      const listener = vi.fn();
      const result = emitter.off('message', listener);

      expect(result).toBe(false);
    });

    it('should return false for unknown event', () => {
      const listener = vi.fn();
      const result = emitter.off('message', listener);

      expect(result).toBe(false);
    });
  });

  describe('removeAllListeners()', () => {
    it('should remove all listeners for an event', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on('message', listener1);
      emitter.on('message', listener2);
      emitter.removeAllListeners('message');
      emitter.emit('message', { text: 'hello' });

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });

    it('should remove all listeners for all events', () => {
      const messageListener = vi.fn();
      const countListener = vi.fn();

      emitter.on('message', messageListener);
      emitter.on('count', countListener);
      emitter.removeAllListeners();
      emitter.emit('message', { text: 'hello' });
      emitter.emit('count', { value: 1 });

      expect(messageListener).not.toHaveBeenCalled();
      expect(countListener).not.toHaveBeenCalled();
    });
  });

  describe('emit()', () => {
    it('should do nothing if no listeners', () => {
      // Should not throw
      emitter.emit('message', { text: 'hello' });
    });

    it('should catch and log listener errors', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const errorListener = vi.fn(() => {
        throw new Error('test error');
      });
      const normalListener = vi.fn();

      emitter.on('message', errorListener);
      emitter.on('message', normalListener);
      emitter.emit('message', { text: 'hello' });

      expect(consoleError).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalled(); // Should still be called

      consoleError.mockRestore();
    });
  });

  describe('listenerCount()', () => {
    it('should return 0 for no listeners', () => {
      expect(emitter.listenerCount('message')).toBe(0);
    });

    it('should return count of listeners', () => {
      emitter.on('message', vi.fn());
      emitter.on('message', vi.fn());

      expect(emitter.listenerCount('message')).toBe(2);
    });

    it('should decrease after removing listener', () => {
      const listener = vi.fn();
      emitter.on('message', listener);
      emitter.off('message', listener);

      expect(emitter.listenerCount('message')).toBe(0);
    });
  });

  describe('hasListeners()', () => {
    it('should return false when no listeners', () => {
      expect(emitter.hasListeners('message')).toBe(false);
    });

    it('should return true when listeners exist', () => {
      emitter.on('message', vi.fn());
      expect(emitter.hasListeners('message')).toBe(true);
    });
  });

  describe('eventNames()', () => {
    it('should return empty array when no listeners', () => {
      expect(emitter.eventNames()).toEqual([]);
    });

    it('should return array of event names with listeners', () => {
      emitter.on('message', vi.fn());
      emitter.on('count', vi.fn());

      const names = emitter.eventNames();
      expect(names).toContain('message');
      expect(names).toContain('count');
      expect(names).toHaveLength(2);
    });

    it('should not include events with removed listeners', () => {
      const listener = vi.fn();
      emitter.on('message', listener);
      emitter.off('message', listener);

      expect(emitter.eventNames()).toEqual([]);
    });
  });
});
