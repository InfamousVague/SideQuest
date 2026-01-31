/**
 * Event type definitions for SideQuest.
 */

import type { Bounty } from '../bounties/index.js';
import type { UnlockRecord, ProgressRecord, ImportResult } from '../state/index.js';

/**
 * Payload for unlock events.
 */
export interface UnlockEventPayload {
  /** The bounty that was unlocked */
  bounty: Bounty;

  /** The unlock record with timestamp */
  record: UnlockRecord;
}

/**
 * Payload for progress events.
 */
export interface ProgressEventPayload {
  /** The bounty that had progress updated */
  bounty: Bounty;

  /** The current progress record */
  record: ProgressRecord;

  /** The previous progress value */
  previous: number;
}

/**
 * Payload for reset events (when a bounty's unlock is reset for a new cycle).
 */
export interface ResetEventPayload {
  /** The bounty that was reset */
  bounty: Bounty;

  /** Number of times this bounty has been completed */
  completionCount: number;

  /** When the next reset will occur */
  nextResetAt: number;
}

/**
 * Payload for state imported events.
 */
export interface StateImportedEventPayload {
  /** The result of the import operation */
  result: ImportResult;
}

/**
 * Map of event names to their payload types.
 */
export interface SideQuestEventMap {
  /** Fired when a bounty is unlocked */
  unlock: UnlockEventPayload;

  /** Fired when bounty progress is updated */
  progress: ProgressEventPayload;

  /** Fired when a bounty is reset for a new cycle */
  reset: ResetEventPayload;

  /** Fired when state is imported */
  stateImported: StateImportedEventPayload;

  /** Index signature for type compatibility */
  [key: string]: UnlockEventPayload | ProgressEventPayload | ResetEventPayload | StateImportedEventPayload;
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
