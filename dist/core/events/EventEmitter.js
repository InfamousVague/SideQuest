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
/**
 * Generic typed event emitter class.
 */
export class EventEmitter {
    /**
     * Map of event names to sets of listeners.
     */
    listeners = new Map();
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
    on(event, listener) {
        let listeners = this.listeners.get(event);
        if (!listeners) {
            listeners = new Set();
            this.listeners.set(event, listeners);
        }
        listeners.add(listener);
        // Return unsubscribe function
        return () => {
            listeners.delete(listener);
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
    once(event, listener) {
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
    off(event, listener) {
        const listeners = this.listeners.get(event);
        if (!listeners) {
            return false;
        }
        return listeners.delete(listener);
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
    removeAllListeners(event) {
        if (event !== undefined) {
            this.listeners.delete(event);
        }
        else {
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
    emit(event, payload) {
        const listeners = this.listeners.get(event);
        if (!listeners) {
            return;
        }
        // Create a copy to avoid issues if listeners modify the set
        for (const listener of [...listeners]) {
            try {
                listener(payload);
            }
            catch (error) {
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
    listenerCount(event) {
        return this.listeners.get(event)?.size ?? 0;
    }
    /**
     * Checks if there are any listeners for an event.
     *
     * @param event - The event name
     * @returns True if there are listeners registered
     */
    hasListeners(event) {
        return this.listenerCount(event) > 0;
    }
    /**
     * Gets all registered event names.
     *
     * @returns Array of event names that have listeners
     */
    eventNames() {
        return [...this.listeners.keys()].filter((event) => this.listenerCount(event) > 0);
    }
}
//# sourceMappingURL=EventEmitter.js.map