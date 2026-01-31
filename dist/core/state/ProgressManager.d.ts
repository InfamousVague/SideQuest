/**
 * Manages achievement progress state.
 *
 * This class handles all progress-related operations including:
 * - Getting and setting progress values
 * - Incrementing progress
 * - Tracking timestamps for timed/streak achievements
 * - Resetting progress
 *
 * @remarks
 * ProgressManager operates on a shared state object and calls a save
 * callback when state changes. It does not validate achievement IDs
 * or check achievement types - that responsibility belongs to the
 * parent SideQuest class.
 */
import type { SideQuestState, ProgressRecord } from './types.js';
/**
 * Options for setting progress.
 */
export interface SetProgressOptions {
    /** Override the startedAt timestamp (for timed achievements) */
    startedAt?: number;
    /** Override the lastUpdatedAt timestamp (for streak achievements) */
    lastUpdatedAt?: number;
}
/**
 * Result of an increment operation.
 */
export interface IncrementResult {
    /** Previous progress value */
    previous: number;
    /** New progress value */
    current: number;
    /** Amount that was added */
    added: number;
}
/**
 * Configuration for ProgressManager.
 */
export interface ProgressManagerConfig {
    /** Function to get current state */
    getState: () => SideQuestState;
    /** Function to persist state changes */
    saveState: () => Promise<void>;
}
/**
 * Manages achievement progress state.
 */
export declare class ProgressManager {
    private readonly getState;
    private readonly saveState;
    /**
     * Creates a new ProgressManager.
     *
     * @param config - Configuration with state accessors
     */
    constructor(config: ProgressManagerConfig);
    /**
     * Gets the progress record for an achievement.
     *
     * @param id - The achievement ID to look up
     * @returns The progress record, or undefined if no progress recorded
     *
     * @example
     * ```typescript
     * const record = progressManager.getRecord('collector');
     * if (record) {
     *   console.log(`Progress: ${record.current}`);
     * }
     * ```
     */
    getRecord(id: string): ProgressRecord | undefined;
    /**
     * Gets the current progress value for an achievement.
     *
     * @param id - The achievement ID to look up
     * @returns The current progress value, or 0 if no progress recorded
     *
     * @example
     * ```typescript
     * const progress = progressManager.get('collector');
     * console.log(`Collected ${progress} items`);
     * ```
     */
    get(id: string): number;
    /**
     * Sets the progress value for an achievement.
     *
     * @param id - The achievement ID
     * @param value - The progress value to set
     * @param options - Optional timestamp overrides
     * @returns The new progress record
     *
     * @example
     * ```typescript
     * await progressManager.set('collector', 50);
     * ```
     */
    set(id: string, value: number, options?: SetProgressOptions): Promise<ProgressRecord>;
    /**
     * Increments the progress value for an achievement.
     *
     * @param id - The achievement ID
     * @param amount - The amount to add (default: 1)
     * @returns Result with previous, current, and added values
     *
     * @example
     * ```typescript
     * const result = await progressManager.increment('collector', 5);
     * console.log(`Progress: ${result.previous} -> ${result.current}`);
     * ```
     */
    increment(id: string, amount?: number): Promise<IncrementResult>;
    /**
     * Resets progress for a single achievement.
     *
     * @param id - The achievement ID to reset
     * @returns True if progress was reset, false if no progress existed
     *
     * @example
     * ```typescript
     * await progressManager.resetOne('timed-challenge');
     * ```
     */
    resetOne(id: string): Promise<boolean>;
    /**
     * Resets progress for all achievements.
     *
     * @remarks
     * Use with caution - this removes all progress records permanently.
     */
    resetAll(): Promise<void>;
    /**
     * Gets all achievement IDs that have progress recorded.
     *
     * @returns Array of achievement IDs with progress
     */
    getAchievementIdsWithProgress(): string[];
    /**
     * Gets the timestamp when progress tracking started.
     *
     * @param id - The achievement ID
     * @returns The start timestamp, or undefined if no progress
     */
    getStartedAt(id: string): number | undefined;
    /**
     * Gets the timestamp of the last progress update.
     *
     * @param id - The achievement ID
     * @returns The last update timestamp, or undefined if no progress
     */
    getLastUpdatedAt(id: string): number | undefined;
    /**
     * Checks if progress tracking has started for an achievement.
     *
     * @param id - The achievement ID
     * @returns True if progress has been recorded
     */
    hasProgress(id: string): boolean;
    /**
     * Starts fresh progress tracking for an achievement.
     * Resets current value to 0 and sets new timestamps.
     *
     * @param id - The achievement ID
     * @returns The new progress record
     *
     * @remarks
     * Useful for timed achievements that need to restart their timer.
     */
    restart(id: string): Promise<ProgressRecord>;
}
//# sourceMappingURL=ProgressManager.d.ts.map