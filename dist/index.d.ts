export * from './adapters/index.js';
export * from './core/index.js';
import { StorageEnabled, type StorageEnabledOptions, type Achievement, type UnlockRecord, type ProgressRecord, type SideQuestEventMap, type SideQuestEventName, type EventListener, type Unsubscribe, type TriggerPayload, type TriggerResult } from './core/index.js';
/**
 * Configuration options for creating a SideQuest instance.
 */
export interface SideQuestOptions extends StorageEnabledOptions {
}
/**
 * The main SideQuest achievement library class.
 *
 * @remarks
 * SideQuest provides a storage-agnostic way to track achievements in your application.
 * It extends {@link StorageEnabled} to handle persistence automatically.
 *
 * @example
 * ```typescript
 * import { SideQuest, localStorageAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: localStorageAdapter,
 * });
 *
 * await quest.ready;
 * ```
 */
export declare class SideQuest extends StorageEnabled {
    /**
     * In-memory store for achievement definitions.
     * Definitions come from code, not storage - only progress is persisted.
     */
    private achievements;
    /** Manages unlock state */
    private unlockManager;
    /** Manages progress state */
    private progressManager;
    /** Event emitter for achievement events */
    private events;
    /** Trigger processor for automatic achievement processing */
    private triggerProcessor;
    /**
     * Creates a new SideQuest instance.
     *
     * @param options - Configuration options
     * @param options.storage - The storage adapter to use
     * @param options.storageKey - Optional custom storage key (defaults to 'sidequest')
     *
     * @example
     * ```typescript
     * const quest = new SideQuest({
     *   storage: localStorageAdapter,
     * });
     * await quest.ready;
     * ```
     */
    constructor(options: SideQuestOptions);
    /**
     * Ensures the state object has proper structure and returns it.
     * Modifies this.data in place if needed, so changes persist.
     * @internal
     */
    private ensureState;
    /**
     * Adds a listener for an event.
     *
     * @param event - The event name ('unlock' or 'progress')
     * @param listener - The callback function
     * @returns Unsubscribe function to remove the listener
     *
     * @example
     * ```typescript
     * const unsubscribe = quest.on('unlock', (payload) => {
     *   console.log(`Unlocked: ${payload.achievement.name}`);
     * });
     *
     * // Later: stop listening
     * unsubscribe();
     * ```
     */
    on<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe;
    /**
     * Adds a one-time listener that removes itself after firing once.
     *
     * @param event - The event name ('unlock' or 'progress')
     * @param listener - The callback function
     * @returns Unsubscribe function to remove before it fires
     *
     * @example
     * ```typescript
     * quest.once('unlock', (payload) => {
     *   console.log('First unlock!');
     * });
     * ```
     */
    once<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe;
    /**
     * Removes a specific listener from an event.
     *
     * @param event - The event name
     * @param listener - The listener to remove
     * @returns True if removed, false if not found
     */
    off<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): boolean;
    /**
     * Removes all listeners for an event, or all events.
     *
     * @param event - Optional event name. If omitted, clears all.
     */
    removeAllListeners(event?: SideQuestEventName): void;
    /**
     * Registers a single achievement definition.
     *
     * @param achievement - The achievement to register
     * @throws Error if an achievement with the same ID is already registered
     *
     * @example
     * ```typescript
     * quest.register({
     *   type: AchievementType.Trigger,
     *   id: 'first-login',
     *   name: 'Welcome!',
     *   description: 'Log in for the first time',
     *   trigger: 'user:login',
     * });
     * ```
     */
    register(achievement: Achievement): void;
    /**
     * Registers multiple achievement definitions.
     *
     * @param achievements - Array of achievements to register
     * @throws Error if any achievement ID is already registered
     *
     * @example
     * ```typescript
     * quest.registerAll([
     *   { type: AchievementType.Trigger, id: 'first-login', ... },
     *   { type: AchievementType.Incremental, id: 'collector', ... },
     * ]);
     * ```
     */
    registerAll(achievements: Achievement[]): void;
    /**
     * Retrieves an achievement definition by ID.
     *
     * @param id - The achievement ID to look up
     * @returns The achievement definition, or undefined if not found
     *
     * @example
     * ```typescript
     * const achievement = quest.getAchievement('first-login');
     * if (achievement) {
     *   console.log(achievement.name); // "Welcome!"
     * }
     * ```
     */
    getAchievement(id: string): Achievement | undefined;
    /**
     * Retrieves all registered achievement definitions.
     *
     * @returns Array of all registered achievements
     *
     * @example
     * ```typescript
     * const all = quest.getAllAchievements();
     * console.log(`${all.length} achievements registered`);
     * ```
     */
    getAllAchievements(): Achievement[];
    /**
     * Unlocks an achievement.
     *
     * @param id - The achievement ID to unlock
     * @returns Object with `unlocked` (true if newly unlocked) and `record` (unlock details)
     * @throws Error if the achievement ID is not registered
     *
     * @example
     * ```typescript
     * const result = await quest.unlock('first-login');
     * if (result.unlocked) {
     *   console.log('Achievement unlocked!');
     * } else {
     *   console.log('Already unlocked');
     * }
     * ```
     */
    unlock(id: string): Promise<{
        unlocked: boolean;
        record: UnlockRecord;
    }>;
    /**
     * Checks if an achievement is unlocked.
     *
     * @param id - The achievement ID to check
     * @returns True if the achievement is unlocked
     *
     * @example
     * ```typescript
     * if (quest.isUnlocked('first-login')) {
     *   console.log('Welcome back!');
     * }
     * ```
     */
    isUnlocked(id: string): boolean;
    /**
     * Gets the unlock record for an achievement.
     *
     * @param id - The achievement ID
     * @returns The unlock record with timestamp, or undefined if not unlocked
     *
     * @example
     * ```typescript
     * const record = quest.getUnlock('first-login');
     * if (record) {
     *   console.log(`Unlocked on ${new Date(record.unlockedAt)}`);
     * }
     * ```
     */
    getUnlock(id: string): UnlockRecord | undefined;
    /**
     * Gets all unlocked achievements.
     *
     * @returns Array of unlocked achievement definitions
     *
     * @example
     * ```typescript
     * const unlocked = quest.getUnlockedAchievements();
     * console.log(`${unlocked.length} achievements unlocked!`);
     * ```
     */
    getUnlockedAchievements(): Achievement[];
    /**
     * Gets the count of unlocked achievements.
     *
     * @returns Number of unlocked achievements
     */
    getUnlockedCount(): number;
    /**
     * Locks a previously unlocked achievement (removes unlock record).
     *
     * @param id - The achievement ID to lock
     * @returns True if the achievement was locked, false if it wasn't unlocked
     *
     * @remarks
     * Use with caution - primarily for testing or admin functionality.
     */
    lock(id: string): Promise<boolean>;
    /**
     * Gets the current progress for an achievement.
     *
     * @param id - The achievement ID
     * @returns Current progress value (0 if no progress recorded)
     *
     * @example
     * ```typescript
     * const progress = quest.getProgress('collector');
     * console.log(`Collected ${progress} of 100 items`);
     * ```
     */
    getProgress(id: string): number;
    /**
     * Gets the full progress record for an achievement.
     *
     * @param id - The achievement ID
     * @returns Progress record with value and timestamps, or undefined
     *
     * @example
     * ```typescript
     * const record = quest.getProgressRecord('speed-runner');
     * if (record) {
     *   const elapsed = Date.now() - record.startedAt;
     *   console.log(`Started ${elapsed}ms ago`);
     * }
     * ```
     */
    getProgressRecord(id: string): ProgressRecord | undefined;
    /**
     * Sets the progress for an achievement.
     *
     * @param id - The achievement ID
     * @param value - The progress value to set
     * @returns The new progress record
     * @throws Error if the achievement ID is not registered
     *
     * @example
     * ```typescript
     * await quest.setProgress('collector', 50);
     * ```
     */
    setProgress(id: string, value: number): Promise<ProgressRecord>;
    /**
     * Increments the progress for an achievement.
     *
     * @param id - The achievement ID
     * @param amount - Amount to add (default: 1)
     * @returns Object with previous, current, and added values
     * @throws Error if the achievement ID is not registered
     *
     * @example
     * ```typescript
     * const result = await quest.incrementProgress('collector', 5);
     * console.log(`Progress: ${result.previous} -> ${result.current}`);
     * ```
     */
    incrementProgress(id: string, amount?: number): Promise<{
        previous: number;
        current: number;
        added: number;
    }>;
    /**
     * Resets progress for an achievement.
     *
     * @param id - The achievement ID
     * @returns True if progress was reset, false if no progress existed
     *
     * @example
     * ```typescript
     * await quest.resetProgress('timed-challenge');
     * ```
     */
    resetProgress(id: string): Promise<boolean>;
    /**
     * Checks if an achievement's progress has reached its target.
     *
     * @param id - The achievement ID
     * @returns True if progress >= target, false otherwise
     * @throws Error if the achievement ID is not registered
     *
     * @remarks
     * For trigger achievements (no target), always returns false.
     * For tiered achievements, checks against the highest tier.
     *
     * @example
     * ```typescript
     * if (quest.isProgressComplete('collector')) {
     *   await quest.unlock('collector');
     * }
     * ```
     */
    isProgressComplete(id: string): boolean;
    /**
     * Emits a trigger to process achievements automatically.
     *
     * @param trigger - The trigger name to emit
     * @param payload - Optional payload with value and metadata
     * @returns Result with details of what was processed
     *
     * @remarks
     * This method processes all achievements registered for the given trigger:
     * - Trigger achievements: Immediately unlocked
     * - Incremental achievements: Progress incremented
     * - Timed achievements: Progress tracked with time limit
     * - Streak achievements: Consecutive progress tracked
     * - Tiered achievements: Progress across multiple tiers
     *
     * Events are emitted for each achievement that is unlocked or has progress updated.
     *
     * @example
     * ```typescript
     * // Simple trigger
     * await quest.emit('user:login');
     *
     * // Trigger with custom value
     * await quest.emit('items:collected', { value: 5 });
     *
     * // Trigger with metadata
     * await quest.emit('enemy:defeated', { value: 1, enemyType: 'boss' });
     * ```
     */
    emit(trigger: string, payload?: TriggerPayload): Promise<TriggerResult>;
    /**
     * Resets all unlock and progress state.
     *
     * @remarks
     * Use with caution - this permanently removes all unlock records
     * and progress data. Achievement definitions are not affected.
     *
     * @example
     * ```typescript
     * await quest.resetAll();
     * ```
     */
    resetAll(): Promise<void>;
    /**
     * Asserts that an achievement with the given ID is registered.
     * @throws Error if the achievement is not registered
     */
    private assertAchievementExists;
}
//# sourceMappingURL=index.d.ts.map