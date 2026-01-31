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
/**
 * Manages achievement progress state.
 */
export class ProgressManager {
    getState;
    saveState;
    /**
     * Creates a new ProgressManager.
     *
     * @param config - Configuration with state accessors
     */
    constructor(config) {
        this.getState = config.getState;
        this.saveState = config.saveState;
    }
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
    getRecord(id) {
        return this.getState().progress[id];
    }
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
    get(id) {
        return this.getState().progress[id]?.current ?? 0;
    }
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
    async set(id, value, options = {}) {
        const state = this.getState();
        const existing = state.progress[id];
        const now = Date.now();
        const record = {
            current: value,
            startedAt: options.startedAt ?? existing?.startedAt ?? now,
            lastUpdatedAt: options.lastUpdatedAt ?? now,
        };
        state.progress[id] = record;
        await this.saveState();
        return record;
    }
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
    async increment(id, amount = 1) {
        const state = this.getState();
        const existing = state.progress[id];
        const previous = existing?.current ?? 0;
        const current = previous + amount;
        const now = Date.now();
        const record = {
            current,
            startedAt: existing?.startedAt ?? now,
            lastUpdatedAt: now,
        };
        state.progress[id] = record;
        await this.saveState();
        return {
            previous,
            current,
            added: amount,
        };
    }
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
    async resetOne(id) {
        const state = this.getState();
        if (!(id in state.progress)) {
            return false;
        }
        delete state.progress[id];
        await this.saveState();
        return true;
    }
    /**
     * Resets progress for all achievements.
     *
     * @remarks
     * Use with caution - this removes all progress records permanently.
     */
    async resetAll() {
        const state = this.getState();
        state.progress = {};
        await this.saveState();
    }
    /**
     * Gets all achievement IDs that have progress recorded.
     *
     * @returns Array of achievement IDs with progress
     */
    getAchievementIdsWithProgress() {
        return Object.keys(this.getState().progress);
    }
    /**
     * Gets the timestamp when progress tracking started.
     *
     * @param id - The achievement ID
     * @returns The start timestamp, or undefined if no progress
     */
    getStartedAt(id) {
        return this.getState().progress[id]?.startedAt;
    }
    /**
     * Gets the timestamp of the last progress update.
     *
     * @param id - The achievement ID
     * @returns The last update timestamp, or undefined if no progress
     */
    getLastUpdatedAt(id) {
        return this.getState().progress[id]?.lastUpdatedAt;
    }
    /**
     * Checks if progress tracking has started for an achievement.
     *
     * @param id - The achievement ID
     * @returns True if progress has been recorded
     */
    hasProgress(id) {
        return id in this.getState().progress;
    }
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
    async restart(id) {
        const now = Date.now();
        const record = {
            current: 0,
            startedAt: now,
            lastUpdatedAt: now,
        };
        const state = this.getState();
        state.progress[id] = record;
        await this.saveState();
        return record;
    }
}
//# sourceMappingURL=ProgressManager.js.map