/**
 * State type definitions for persisted achievement data.
 *
 * These types define the shape of data stored via StorageAdapter.
 * Bounty definitions live in memory; only state is persisted.
 */

// ============================================================
// Reset/Repeat Scheduling Types
// ============================================================

/**
 * Record tracking reset state for a bounty.
 */
export interface ResetRecord {
  /** Number of times this bounty has been completed */
  completionCount: number;

  /** Timestamp of the last reset */
  lastResetAt: number;

  /** Timestamp when the next reset is due */
  nextResetAt: number;
}

// ============================================================
// Core State Types
// ============================================================

/**
 * Record of a single achievement unlock.
 */
export interface UnlockRecord {
  /** Timestamp when the achievement was unlocked */
  unlockedAt: number;

  /** Reset tracking record for recurring bounties */
  resetRecord?: ResetRecord;
}

/**
 * Progress record for a single achievement.
 */
export interface ProgressRecord {
  /** Current progress value */
  current: number;

  /** Timestamp when progress tracking started (for timed achievements) */
  startedAt?: number;

  /** Timestamp of last progress update (for streak achievements) */
  lastUpdatedAt?: number;
}

/**
 * Complete persisted state structure.
 */
export interface SideQuestState {
  /** Map of achievement ID to unlock record */
  unlocks: Record<string, UnlockRecord>;

  /** Map of achievement ID to progress record */
  progress: Record<string, ProgressRecord>;
}

/**
 * Creates an empty initial state.
 */
export function createInitialState(): SideQuestState {
  return {
    unlocks: {},
    progress: {},
  };
}

/**
 * Type guard to check if a value is a valid SideQuestState.
 */
export function isSideQuestState(value: unknown): value is SideQuestState {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  return (
    typeof obj.unlocks === 'object' &&
    obj.unlocks !== null &&
    typeof obj.progress === 'object' &&
    obj.progress !== null
  );
}

/**
 * Ensures the state object has all required properties.
 * Migrates older state formats if necessary.
 */
export function normalizeState(data: Record<string, unknown>): SideQuestState {
  return {
    unlocks:
      typeof data.unlocks === 'object' && data.unlocks !== null
        ? (data.unlocks as Record<string, UnlockRecord>)
        : {},
    progress:
      typeof data.progress === 'object' && data.progress !== null
        ? (data.progress as Record<string, ProgressRecord>)
        : {},
  };
}

// ============================================================
// Batch Operation Types
// ============================================================

import type { UnlockResult } from './UnlockManager.js';

/**
 * Result of unlocking multiple bounties at once.
 */
export interface UnlockManyResult {
  /** Map of bounty ID to unlock result */
  results: Map<string, UnlockResult>;

  /** IDs that were newly unlocked */
  unlocked: string[];

  /** IDs that were already unlocked */
  alreadyUnlocked: string[];

  /** IDs that failed with their errors */
  errors: Map<string, Error>;
}

/**
 * Result of emitting multiple triggers at once.
 */
export interface EmitManyResult {
  /** Results for each trigger processed */
  results: import('../triggers/types.js').TriggerResult[];

  /** Total number of bounties unlocked across all triggers */
  totalUnlocked: number;

  /** All bounties that were unlocked */
  bounties: import('../bounties/index.js').Bounty[];
}

// ============================================================
// Import/Export Types
// ============================================================

/**
 * Exported state structure for backup/migration.
 */
export interface ExportedState {
  /** Version number for future migrations */
  version: number;

  /** Timestamp when the export was created */
  exportedAt: number;

  /** All unlock records */
  unlocks: Record<string, UnlockRecord>;

  /** All progress records */
  progress: Record<string, ProgressRecord>;
}

/**
 * Options for importing state.
 */
export interface ImportOptions {
  /** If true, merge with existing state instead of replacing (default: false) */
  merge?: boolean;

  /** If true, skip validation that bounties exist (default: false) */
  skipValidation?: boolean;
}

/**
 * Result of a state import operation.
 */
export interface ImportResult {
  /** Whether the import was successful */
  imported: boolean;

  /** Number of unlock records imported */
  unlocksImported: number;

  /** Number of progress records imported */
  progressImported: number;

  /** Any errors encountered during import */
  errors?: string[];
}
