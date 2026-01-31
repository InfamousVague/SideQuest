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
export declare function createInitialState(): SideQuestState;
/**
 * Type guard to check if a value is a valid SideQuestState.
 */
export declare function isSideQuestState(value: unknown): value is SideQuestState;
/**
 * Ensures the state object has all required properties.
 * Migrates older state formats if necessary.
 */
export declare function normalizeState(data: Record<string, unknown>): SideQuestState;
//# sourceMappingURL=types.d.ts.map