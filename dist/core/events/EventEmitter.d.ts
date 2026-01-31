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
export declare class EventEmitter<TEventMap extends {
    [key: string]: unknown;
}> {
    /**
     * Map of event names to sets of listeners.
     */
    private listeners;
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
    on<K extends keyof TEventMap>(event: K, listener: EventListener<TEventMap[K]>): Unsubscribe;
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
    once<K extends keyof TEventMap>(event: K, listener: EventListener<TEventMap[K]>): Unsubscribe;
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
    off<K extends keyof TEventMap>(event: K, listener: EventListener<TEventMap[K]>): boolean;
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
    removeAllListeners<K extends keyof TEventMap>(event?: K): void;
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
    emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void;
    /**
     * Gets the count of listeners for an event.
     *
     * @param event - The event name
     * @returns Number of registered listeners
     */
    listenerCount<K extends keyof TEventMap>(event: K): number;
    /**
     * Checks if there are any listeners for an event.
     *
     * @param event - The event name
     * @returns True if there are listeners registered
     */
    hasListeners<K extends keyof TEventMap>(event: K): boolean;
    /**
     * Gets all registered event names.
     *
     * @returns Array of event names that have listeners
     */
    eventNames(): (keyof TEventMap)[];
}
//# sourceMappingURL=EventEmitter.d.ts.map