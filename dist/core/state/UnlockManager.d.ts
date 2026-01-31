/**
 * Manages achievement unlock state.
 *
 * This class handles all unlock-related operations including:
 * - Unlocking achievements
 * - Checking unlock status
 * - Querying unlock timestamps
 * - Retrieving unlocked achievement IDs
 *
 * @remarks
 * UnlockManager operates on a shared state object and calls a save
 * callback when state changes. It does not validate achievement IDs -
 * that responsibility belongs to the parent SideQuest class.
 */
import type { SideQuestState, UnlockRecord } from './types.js';
/**
 * Result of an unlock operation.
 */
export interface UnlockResult {
    /** Whether the achievement was newly unlocked */
    unlocked: boolean;
    /** Whether the achievement was already unlocked */
    alreadyUnlocked: boolean;
    /** The unlock record (new or existing) */
    record: UnlockRecord;
}
/**
 * Configuration for UnlockManager.
 */
export interface UnlockManagerConfig {
    /** Function to get current state */
    getState: () => SideQuestState;
    /** Function to persist state changes */
    saveState: () => Promise<void>;
}
/**
 * Manages achievement unlock state.
 */
export declare class UnlockManager {
    private readonly getState;
    private readonly saveState;
    /**
     * Creates a new UnlockManager.
     *
     * @param config - Configuration with state accessors
     */
    constructor(config: UnlockManagerConfig);
    /**
     * Unlocks an achievement.
     *
     * @param id - The achievement ID to unlock
     * @returns Result indicating if newly unlocked or already unlocked
     *
     * @example
     * ```typescript
     * const result = await unlockManager.unlock('first-login');
     * if (result.unlocked) {
     *   console.log(`Unlocked at ${result.record.unlockedAt}`);
     * }
     * ```
     */
    unlock(id: string): Promise<UnlockResult>;
    /**
     * Checks if an achievement is unlocked.
     *
     * @param id - The achievement ID to check
     * @returns True if the achievement is unlocked
     *
     * @example
     * ```typescript
     * if (unlockManager.isUnlocked('first-login')) {
     *   console.log('Already unlocked!');
     * }
     * ```
     */
    isUnlocked(id: string): boolean;
    /**
     * Gets the unlock record for an achievement.
     *
     * @param id - The achievement ID to look up
     * @returns The unlock record, or undefined if not unlocked
     *
     * @example
     * ```typescript
     * const record = unlockManager.getUnlock('first-login');
     * if (record) {
     *   console.log(`Unlocked at ${new Date(record.unlockedAt)}`);
     * }
     * ```
     */
    getUnlock(id: string): UnlockRecord | undefined;
    /**
     * Gets the timestamp when an achievement was unlocked.
     *
     * @param id - The achievement ID to look up
     * @returns The unlock timestamp, or undefined if not unlocked
     */
    getUnlockTime(id: string): number | undefined;
    /**
     * Gets all unlocked achievement IDs.
     *
     * @returns Array of unlocked achievement IDs
     *
     * @example
     * ```typescript
     * const unlockedIds = unlockManager.getUnlockedIds();
     * console.log(`${unlockedIds.length} achievements unlocked`);
     * ```
     */
    getUnlockedIds(): string[];
    /**
     * Gets the count of unlocked achievements.
     *
     * @returns Number of unlocked achievements
     */
    getUnlockedCount(): number;
    /**
     * Locks a previously unlocked achievement.
     *
     * @param id - The achievement ID to lock
     * @returns True if the achievement was locked, false if it wasn't unlocked
     *
     * @remarks
     * Use with caution - this removes the unlock record permanently.
     * Primarily useful for testing or admin functionality.
     */
    lock(id: string): Promise<boolean>;
    /**
     * Resets all unlock state.
     *
     * @remarks
     * Use with caution - this removes all unlock records permanently.
     * Primarily useful for testing or "new game plus" functionality.
     */
    reset(): Promise<void>;
}
//# sourceMappingURL=UnlockManager.d.ts.map