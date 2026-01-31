/**
 * State type definitions for persisted achievement data.
 *
 * These types define the shape of data stored via StorageAdapter.
 * Achievement definitions live in memory; only state is persisted.
 */

/**
 * Record of a single achievement unlock.
 */
export interface UnlockRecord {
  /** Timestamp when the achievement was unlocked */
  unlockedAt: number;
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
