/**
 * Event type definitions for SideQuest.
 */
import type { Achievement } from '../achievements/index.js';
import type { UnlockRecord, ProgressRecord } from '../state/index.js';
/**
 * Payload for unlock events.
 */
export interface UnlockEventPayload {
    /** The achievement that was unlocked */
    achievement: Achievement;
    /** The unlock record with timestamp */
    record: UnlockRecord;
}
/**
 * Payload for progress events.
 */
export interface ProgressEventPayload {
    /** The achievement that had progress updated */
    achievement: Achievement;
    /** The current progress record */
    record: ProgressRecord;
    /** The previous progress value */
    previous: number;
}
/**
 * Map of event names to their payload types.
 */
export interface SideQuestEventMap {
    /** Fired when an achievement is unlocked */
    unlock: UnlockEventPayload;
    /** Fired when achievement progress is updated */
    progress: ProgressEventPayload;
    /** Index signature for type compatibility */
    [key: string]: UnlockEventPayload | ProgressEventPayload;
}
/**
 * Valid event names for SideQuest.
 */
export type SideQuestEventName = keyof SideQuestEventMap;
/**
 * Listener function type for a specific event.
 */
export type EventListener<T> = (payload: T) => void;
/**
 * Unsubscribe function returned when adding a listener.
 */
export type Unsubscribe = () => void;
//# sourceMappingURL=types.d.ts.map