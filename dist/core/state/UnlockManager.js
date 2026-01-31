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
/**
 * Manages achievement unlock state.
 */
export class UnlockManager {
    getState;
    saveState;
    /**
     * Creates a new UnlockManager.
     *
     * @param config - Configuration with state accessors
     */
    constructor(config) {
        this.getState = config.getState;
        this.saveState = config.saveState;
    }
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
    async unlock(id) {
        const state = this.getState();
        // Check if already unlocked
        const existing = state.unlocks[id];
        if (existing) {
            return {
                unlocked: false,
                alreadyUnlocked: true,
                record: existing,
            };
        }
        // Create unlock record
        const record = {
            unlockedAt: Date.now(),
        };
        state.unlocks[id] = record;
        await this.saveState();
        return {
            unlocked: true,
            alreadyUnlocked: false,
            record,
        };
    }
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
    isUnlocked(id) {
        return id in this.getState().unlocks;
    }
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
    getUnlock(id) {
        return this.getState().unlocks[id];
    }
    /**
     * Gets the timestamp when an achievement was unlocked.
     *
     * @param id - The achievement ID to look up
     * @returns The unlock timestamp, or undefined if not unlocked
     */
    getUnlockTime(id) {
        return this.getState().unlocks[id]?.unlockedAt;
    }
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
    getUnlockedIds() {
        return Object.keys(this.getState().unlocks);
    }
    /**
     * Gets the count of unlocked achievements.
     *
     * @returns Number of unlocked achievements
     */
    getUnlockedCount() {
        return Object.keys(this.getState().unlocks).length;
    }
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
    async lock(id) {
        const state = this.getState();
        if (!(id in state.unlocks)) {
            return false;
        }
        delete state.unlocks[id];
        await this.saveState();
        return true;
    }
    /**
     * Resets all unlock state.
     *
     * @remarks
     * Use with caution - this removes all unlock records permanently.
     * Primarily useful for testing or "new game plus" functionality.
     */
    async reset() {
        const state = this.getState();
        state.unlocks = {};
        await this.saveState();
    }
}
//# sourceMappingURL=UnlockManager.js.map