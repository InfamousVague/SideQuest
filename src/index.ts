export * from './adapters/index.js';
export * from './core/index.js';

import {
  StorageEnabled,
  type StorageEnabledOptions,
  type Achievement,
  type SideQuestState,
  type UnlockRecord,
  type ProgressRecord,
  UnlockManager,
  ProgressManager,
  hasProgress,
  getMaxTarget,
  EventEmitter,
  type SideQuestEventMap,
  type SideQuestEventName,
  type EventListener,
  type Unsubscribe,
  TriggerProcessor,
  type TriggerPayload,
  type TriggerResult,
} from './core/index.js';

/**
 * Configuration options for creating a SideQuest instance.
 */
export interface SideQuestOptions extends StorageEnabledOptions {}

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
export class SideQuest extends StorageEnabled {
  /**
   * In-memory store for achievement definitions.
   * Definitions come from code, not storage - only progress is persisted.
   */
  private achievements: Map<string, Achievement> = new Map();

  /** Manages unlock state */
  private unlockManager: UnlockManager;

  /** Manages progress state */
  private progressManager: ProgressManager;

  /** Event emitter for achievement events */
  private events: EventEmitter<SideQuestEventMap> =
    new EventEmitter<SideQuestEventMap>();

  /** Trigger processor for automatic achievement processing */
  private triggerProcessor: TriggerProcessor;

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
  constructor(options: SideQuestOptions) {
    super(options);

    // Initialize managers with state accessors
    const managerConfig = {
      getState: () => this.ensureState(),
      saveState: () => this.save(),
    };

    this.unlockManager = new UnlockManager(managerConfig);
    this.progressManager = new ProgressManager(managerConfig);

    // Initialize trigger processor with config that uses managers directly
    // (bypassing SideQuest's event-emitting methods)
    this.triggerProcessor = new TriggerProcessor({
      getAchievement: (id) => this.achievements.get(id),
      getAllAchievements: () => Array.from(this.achievements.values()),
      isUnlocked: (id) => this.unlockManager.isUnlocked(id),
      unlock: (id) => this.unlockManager.unlock(id),
      getProgress: (id) => this.progressManager.get(id),
      getProgressRecord: (id) => this.progressManager.getRecord(id),
      incrementProgress: (id, amount) => this.progressManager.increment(id, amount),
      resetProgress: (id) => this.progressManager.resetOne(id),
      getMaxTarget: (achievement) =>
        hasProgress(achievement) ? getMaxTarget(achievement) : 0,
      hasProgress: (achievement) => hasProgress(achievement),
    });
  }

  /**
   * Ensures the state object has proper structure and returns it.
   * Modifies this.data in place if needed, so changes persist.
   * @internal
   */
  private ensureState(): SideQuestState {
    // Ensure unlocks object exists
    if (typeof this.data.unlocks !== 'object' || this.data.unlocks === null) {
      this.data.unlocks = {};
    }

    // Ensure progress object exists
    if (typeof this.data.progress !== 'object' || this.data.progress === null) {
      this.data.progress = {};
    }

    return this.data as unknown as SideQuestState;
  }

  // ============================================================
  // Events
  // ============================================================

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
  on<K extends SideQuestEventName>(
    event: K,
    listener: EventListener<SideQuestEventMap[K]>
  ): Unsubscribe {
    return this.events.on(event, listener);
  }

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
  once<K extends SideQuestEventName>(
    event: K,
    listener: EventListener<SideQuestEventMap[K]>
  ): Unsubscribe {
    return this.events.once(event, listener);
  }

  /**
   * Removes a specific listener from an event.
   *
   * @param event - The event name
   * @param listener - The listener to remove
   * @returns True if removed, false if not found
   */
  off<K extends SideQuestEventName>(
    event: K,
    listener: EventListener<SideQuestEventMap[K]>
  ): boolean {
    return this.events.off(event, listener);
  }

  /**
   * Removes all listeners for an event, or all events.
   *
   * @param event - Optional event name. If omitted, clears all.
   */
  removeAllListeners(event?: SideQuestEventName): void {
    this.events.removeAllListeners(event);
  }

  // ============================================================
  // Achievement Registration
  // ============================================================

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
  register(achievement: Achievement): void {
    if (this.achievements.has(achievement.id)) {
      throw new Error(
        `Achievement with id "${achievement.id}" is already registered`
      );
    }
    this.achievements.set(achievement.id, achievement);
    this.triggerProcessor.indexAchievement(achievement);
  }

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
  registerAll(achievements: Achievement[]): void {
    for (const achievement of achievements) {
      this.register(achievement);
    }
  }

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
  getAchievement(id: string): Achievement | undefined {
    return this.achievements.get(id);
  }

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
  getAllAchievements(): Achievement[] {
    return Array.from(this.achievements.values());
  }

  // ============================================================
  // Unlock Tracking
  // ============================================================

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
  async unlock(id: string): Promise<{ unlocked: boolean; record: UnlockRecord }> {
    this.assertAchievementExists(id);
    const result = await this.unlockManager.unlock(id);

    // Emit unlock event if newly unlocked
    if (result.unlocked) {
      this.events.emit('unlock', {
        achievement: this.achievements.get(id)!,
        record: result.record,
      });
    }

    return { unlocked: result.unlocked, record: result.record };
  }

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
  isUnlocked(id: string): boolean {
    return this.unlockManager.isUnlocked(id);
  }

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
  getUnlock(id: string): UnlockRecord | undefined {
    return this.unlockManager.getUnlock(id);
  }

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
  getUnlockedAchievements(): Achievement[] {
    const unlockedIds = this.unlockManager.getUnlockedIds();
    return unlockedIds
      .map((id) => this.achievements.get(id))
      .filter((a): a is Achievement => a !== undefined);
  }

  /**
   * Gets the count of unlocked achievements.
   *
   * @returns Number of unlocked achievements
   */
  getUnlockedCount(): number {
    return this.unlockManager.getUnlockedCount();
  }

  /**
   * Locks a previously unlocked achievement (removes unlock record).
   *
   * @param id - The achievement ID to lock
   * @returns True if the achievement was locked, false if it wasn't unlocked
   *
   * @remarks
   * Use with caution - primarily for testing or admin functionality.
   */
  async lock(id: string): Promise<boolean> {
    return this.unlockManager.lock(id);
  }

  // ============================================================
  // Progress Tracking
  // ============================================================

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
  getProgress(id: string): number {
    return this.progressManager.get(id);
  }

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
  getProgressRecord(id: string): ProgressRecord | undefined {
    return this.progressManager.getRecord(id);
  }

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
  async setProgress(id: string, value: number): Promise<ProgressRecord> {
    this.assertAchievementExists(id);
    const previous = this.progressManager.get(id);
    const record = await this.progressManager.set(id, value);

    // Emit progress event
    this.events.emit('progress', {
      achievement: this.achievements.get(id)!,
      record,
      previous,
    });

    return record;
  }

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
  async incrementProgress(
    id: string,
    amount: number = 1
  ): Promise<{ previous: number; current: number; added: number }> {
    this.assertAchievementExists(id);
    const result = await this.progressManager.increment(id, amount);

    // Emit progress event
    this.events.emit('progress', {
      achievement: this.achievements.get(id)!,
      record: this.progressManager.getRecord(id)!,
      previous: result.previous,
    });

    return result;
  }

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
  async resetProgress(id: string): Promise<boolean> {
    return this.progressManager.resetOne(id);
  }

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
  isProgressComplete(id: string): boolean {
    this.assertAchievementExists(id);

    const achievement = this.achievements.get(id)!;

    if (!hasProgress(achievement)) {
      return false;
    }

    const current = this.progressManager.get(id);
    const target = getMaxTarget(achievement);

    return current >= target;
  }

  // ============================================================
  // Trigger Processing
  // ============================================================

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
  async emit(trigger: string, payload: TriggerPayload = {}): Promise<TriggerResult> {
    const result = await this.triggerProcessor.process(trigger, payload);

    // Emit events for each processed achievement
    for (const achievementResult of result.achievements) {
      if (achievementResult.skipped) continue;

      // Emit unlock event if newly unlocked
      if (achievementResult.unlocked && achievementResult.unlockRecord) {
        this.events.emit('unlock', {
          achievement: achievementResult.achievement,
          record: achievementResult.unlockRecord,
        });
      }

      // Emit progress event if progress was updated
      if (achievementResult.progressUpdated && achievementResult.progressRecord) {
        this.events.emit('progress', {
          achievement: achievementResult.achievement,
          record: achievementResult.progressRecord,
          previous: achievementResult.previousProgress ?? 0,
        });
      }
    }

    return result;
  }

  // ============================================================
  // Reset
  // ============================================================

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
  async resetAll(): Promise<void> {
    await this.unlockManager.reset();
    await this.progressManager.resetAll();
  }

  // ============================================================
  // Private Helpers
  // ============================================================

  /**
   * Asserts that an achievement with the given ID is registered.
   * @throws Error if the achievement is not registered
   */
  private assertAchievementExists(id: string): void {
    if (!this.achievements.has(id)) {
      throw new Error(`Achievement with id "${id}" is not registered`);
    }
  }
}
