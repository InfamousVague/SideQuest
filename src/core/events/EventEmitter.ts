/**
 * Generic typed event emitter.
 *
 * @remarks
 * A lightweight, type-safe event emitter that can be used standalone
 * or composed into other classes. Supports multiple listeners per event,
 * one-time listeners, and easy unsubscription.
 *
 * @typeParam TEventMap - Map of event names to payload types
 *
 * @example
 * ```typescript
 * interface MyEvents {
 *   message: { text: string };
 *   count: { value: number };
 * }
 *
 * const emitter = new EventEmitter<MyEvents>();
 *
 * emitter.on('message', (payload) => {
 *   console.log(payload.text);
 * });
 *
 * emitter.emit('message', { text: 'Hello!' });
 * ```
 */

import type { EventListener, Unsubscribe } from './types.js';

/**
 * Generic typed event emitter class.
 */
export class EventEmitter<TEventMap extends { [key: string]: unknown }> {
  /**
   * Map of event names to sets of listeners.
   */
  private listeners: Map<keyof TEventMap, Set<EventListener<unknown>>> =
    new Map();

  /**
   * Adds a listener for an event.
   *
   * @param event - The event name to listen for
   * @param listener - The callback function
   * @returns Unsubscribe function to remove the listener
   *
   * @example
   * ```typescript
   * const unsubscribe = emitter.on('unlock', (payload) => {
   *   console.log(`Unlocked: ${payload.achievement.name}`);
   * });
   *
   * // Later: stop listening
   * unsubscribe();
   * ```
   */
  on<K extends keyof TEventMap>(
    event: K,
    listener: EventListener<TEventMap[K]>
  ): Unsubscribe {
    let listeners = this.listeners.get(event);

    if (!listeners) {
      listeners = new Set();
      this.listeners.set(event, listeners);
    }

    listeners.add(listener as EventListener<unknown>);

    // Return unsubscribe function
    return () => {
      listeners!.delete(listener as EventListener<unknown>);
    };
  }

  /**
   * Adds a one-time listener that automatically removes itself after firing.
   *
   * @param event - The event name to listen for
   * @param listener - The callback function
   * @returns Unsubscribe function to remove the listener before it fires
   *
   * @example
   * ```typescript
   * emitter.once('unlock', (payload) => {
   *   console.log('First unlock!');
   * });
   * ```
   */
  once<K extends keyof TEventMap>(
    event: K,
    listener: EventListener<TEventMap[K]>
  ): Unsubscribe {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe();
      listener(payload);
    });

    return unsubscribe;
  }

  /**
   * Removes a specific listener from an event.
   *
   * @param event - The event name
   * @param listener - The listener to remove
   * @returns True if the listener was removed, false if it wasn't found
   *
   * @example
   * ```typescript
   * const myListener = (payload) => console.log(payload);
   * emitter.on('unlock', myListener);
   * emitter.off('unlock', myListener);
   * ```
   */
  off<K extends keyof TEventMap>(
    event: K,
    listener: EventListener<TEventMap[K]>
  ): boolean {
    const listeners = this.listeners.get(event);

    if (!listeners) {
      return false;
    }

    return listeners.delete(listener as EventListener<unknown>);
  }

  /**
   * Removes all listeners for an event, or all listeners entirely.
   *
   * @param event - Optional event name. If omitted, clears all events.
   *
   * @example
   * ```typescript
   * // Remove all 'unlock' listeners
   * emitter.removeAllListeners('unlock');
   *
   * // Remove all listeners for all events
   * emitter.removeAllListeners();
   * ```
   */
  removeAllListeners<K extends keyof TEventMap>(event?: K): void {
    if (event !== undefined) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Emits an event to all registered listeners.
   *
   * @param event - The event name to emit
   * @param payload - The payload to pass to listeners
   *
   * @example
   * ```typescript
   * emitter.emit('unlock', {
   *   achievement: myAchievement,
   *   record: { unlockedAt: Date.now() },
   * });
   * ```
   */
  emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void {
    const listeners = this.listeners.get(event);

    if (!listeners) {
      return;
    }

    // Create a copy to avoid issues if listeners modify the set
    for (const listener of [...listeners]) {
      try {
        listener(payload);
      } catch (error) {
        // Don't let one listener's error break others
        console.error(`Error in event listener for "${String(event)}":`, error);
      }
    }
  }

  /**
   * Gets the count of listeners for an event.
   *
   * @param event - The event name
   * @returns Number of registered listeners
   */
  listenerCount<K extends keyof TEventMap>(event: K): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  /**
   * Checks if there are any listeners for an event.
   *
   * @param event - The event name
   * @returns True if there are listeners registered
   */
  hasListeners<K extends keyof TEventMap>(event: K): boolean {
    return this.listenerCount(event) > 0;
  }

  /**
   * Gets all registered event names.
   *
   * @returns Array of event names that have listeners
   */
  eventNames(): (keyof TEventMap)[] {
    return [...this.listeners.keys()].filter(
      (event) => this.listenerCount(event) > 0
    );
  }
}
