import {
  StorageEnabled,
  type StorageEnabledOptions,
  type Bounty,
  type SideQuestState,
  type UnlockRecord,
  type ProgressRecord,
  type TriggerPayload,
  type TriggerResult,
  type UnlockManyResult,
  type EmitManyResult,
  type ExportedState,
  type ImportOptions,
  type ImportResult,
  EventEmitter,
  type SideQuestEventMap,
  type SideQuestEventName,
  type EventListener,
  type Unsubscribe,
  UnlockManager,
  ProgressManager,
  hasProgress,
  getMaxTarget,
  TriggerProcessor,
  BountyRegistry,
  PrerequisiteProcessor,
  ResetSchedule,
  type ResetConfig,
} from '../core/index.js';
import { SideQuestEventsService } from './services/eventsService.js';
import { SideQuestRegistrationService } from './services/registrationService.js';
import { SideQuestUnlockService } from './services/unlockService.js';
import { SideQuestProgressService } from './services/progressService.js';
import { SideQuestTriggerService } from './services/triggerService.js';
import { SideQuestBatchService } from './services/batchService.js';
import { SideQuestImportExportService } from './services/importExportService.js';
import { SideQuestResetService } from './services/resetService.js';

/**
 * Configuration options for creating a {@link SideQuest} instance.
 *
 * @remarks
 * All options from {@link StorageEnabledOptions} are supported. In most cases you will
 * pass a storage adapter to persist player progress across sessions.
 */
export interface SideQuestOptions extends StorageEnabledOptions {}

/**
 * Main entry point for the SideQuest bounty system.
 *
 * @remarks
 * SideQuest provides a storage-agnostic API for defining, tracking, and rewarding
 * bounties (achievements, quests, etc.) within your application. It handles
 * registration, unlock state, progress tracking, event dispatch, trigger processing,
 * batch operations, import/export, and scheduled resets.
 *
 * @example Basic setup
 * ```typescript
 * import { SideQuest, localStorageAdapter } from 'sidequest';
 *
 * const quest = new SideQuest({
 *   storage: localStorageAdapter,
 * });
 *
 * await quest.ready;
 * quest.register({
 *   id: 'first-login',
 *   name: 'Welcome Aboard',
 *   description: 'Sign in for the first time',
 *   type: 'trigger',
 *   trigger: { event: 'user:login' },
 * });
 *
 * quest.on('unlock', ({ bounty }) => console.log(`Unlocked ${bounty.name}`));
 * ```
 */
export class SideQuest extends StorageEnabled {
  private readonly registry: BountyRegistry;
  private readonly unlockManager: UnlockManager;
  private readonly progressManager: ProgressManager;
  private readonly events: EventEmitter<SideQuestEventMap>;
  private readonly triggerProcessor: TriggerProcessor;
  private readonly prerequisiteProcessor: PrerequisiteProcessor;
  private readonly pendingCompletionCounts: Map<string, number> = new Map();

  private readonly eventsService: SideQuestEventsService;
  private readonly registrationService: SideQuestRegistrationService;
  private readonly unlockService: SideQuestUnlockService;
  private readonly progressService: SideQuestProgressService;
  private readonly triggerService: SideQuestTriggerService;
  private readonly batchService: SideQuestBatchService;
  private readonly importExportService: SideQuestImportExportService;
  private readonly resetService: SideQuestResetService;

  private static readonly EXPORT_VERSION = 1;

  /**
   * Creates a new SideQuest instance.
   *
   * @param options - Configuration options including storage adapter details.
   */
  constructor(options: SideQuestOptions) {
    super(options);

    this.events = new EventEmitter<SideQuestEventMap>();

    const managerConfig = {
      getState: () => this.ensureState(),
      saveState: () => this.save(),
    };

    this.unlockManager = new UnlockManager(managerConfig);
    this.progressManager = new ProgressManager(managerConfig);
    this.registry = new BountyRegistry();

    this.triggerProcessor = new TriggerProcessor({
      getBounty: (id) => this.registry.get(id),
      getAllBounties: () => this.registry.getAll(),
      isUnlocked: (id) => this.unlockManager.isUnlocked(id),
      unlock: (id) => this.unlockManager.unlock(id),
      getProgress: (id) => this.progressManager.get(id),
      getProgressRecord: (id) => this.progressManager.getRecord(id),
      incrementProgress: (id, amount) => this.progressManager.increment(id, amount),
      resetProgress: (id) => this.progressManager.resetOne(id),
      getMaxTarget: (bounty) => (hasProgress(bounty) ? getMaxTarget(bounty) : 0),
      hasProgress: (bounty) => hasProgress(bounty),
    });

    this.registry.setTriggerProcessor(this.triggerProcessor);

    this.prerequisiteProcessor = new PrerequisiteProcessor({
      getAllBounties: () => this.registry.getAll(),
      isUnlocked: (id) => this.unlockManager.isUnlocked(id),
      getUnlockedCount: () => this.unlockManager.getUnlockedCount(),
      unlock: (id) => this.unlockManager.unlock(id),
    });

    this.eventsService = new SideQuestEventsService(this.events);
    this.registrationService = new SideQuestRegistrationService(this.registry);
    this.unlockService = new SideQuestUnlockService({
      registry: this.registry,
      unlockManager: this.unlockManager,
      events: this.events,
      ensureState: () => this.ensureState(),
      saveState: () => this.save(),
      calculateNextResetTime: (config, now) => this.calculateNextResetTime(config, now),
      pendingCompletionCounts: this.pendingCompletionCounts,
      checkPrerequisites: () => this.checkPrerequisites(),
      assertBountyExists: (id) => this.assertBountyExists(id),
    });
    this.progressService = new SideQuestProgressService({
      progressManager: this.progressManager,
      registry: this.registry,
      events: this.events,
      assertBountyExists: (id) => this.assertBountyExists(id),
    });
    this.triggerService = new SideQuestTriggerService({
      triggerProcessor: this.triggerProcessor,
      events: this.events,
      checkPrerequisites: () => this.checkPrerequisites(),
    });
    this.batchService = new SideQuestBatchService({
      registry: this.registry,
      progressManager: this.progressManager,
      events: this.events,
      ensureState: () => this.ensureState(),
      saveState: () => this.save(),
      checkPrerequisites: () => this.checkPrerequisites(),
      assertBountyExists: (id) => this.assertBountyExists(id),
      emitTrigger: (trigger, payload) => this.triggerService.emit(trigger, payload),
    });
    this.importExportService = new SideQuestImportExportService({
      registry: this.registry,
      events: this.events,
      ensureState: () => this.ensureState(),
      saveState: () => this.save(),
      exportVersion: SideQuest.EXPORT_VERSION,
    });
    this.resetService = new SideQuestResetService({
      registry: this.registry,
      unlockManager: this.unlockManager,
      progressManager: this.progressManager,
      events: this.events,
      ensureState: () => this.ensureState(),
      saveState: () => this.save(),
      calculateNextResetTime: (config, now) => this.calculateNextResetTime(config, now),
      pendingCompletionCounts: this.pendingCompletionCounts,
      assertBountyExists: (id) => this.assertBountyExists(id),
    });
  }

  /**
   * Subscribes to SideQuest events.
   *
   * @param event - Event name to listen for.
   * @param listener - Callback that receives the event payload.
   * @returns Unsubscribe function that removes the listener when called.
   *
   * @example
   * ```typescript
   * const unsubscribe = quest.on('unlock', ({ bounty }) => {
   *   console.log('Unlocked', bounty.id);
   * });
   *
   * // Later
   * unsubscribe();
   * ```
   */
  on<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe {
    return this.eventsService.on(event, listener);
  }

  /**
   * Subscribes to a SideQuest event that will fire at most once.
   *
   * @param event - Event name to listen for.
   * @param listener - Callback invoked the first time the event fires.
   * @returns Unsubscribe function to cancel the listener before it fires.
   */
  once<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe {
    return this.eventsService.once(event, listener);
  }

  /**
   * Removes a specific listener from a SideQuest event.
   *
   * @param event - Event name.
   * @param listener - Listener that should be removed.
   * @returns `true` if the listener was removed, `false` otherwise.
   */
  off<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): boolean {
    return this.eventsService.off(event, listener);
  }

  /**
   * Removes all listeners for the provided event, or all events when omitted.
   *
   * @param event - Optional event name whose listeners should be cleared.
   */
  removeAllListeners(event?: SideQuestEventName): void {
    this.eventsService.removeAll(event);
  }

  /**
   * Registers a single bounty definition.
   *
   * @param bounty - Bounty definition to register.
   * @throws Error if a bounty with the same `id` already exists.
   */
  register(bounty: Bounty): void {
    this.registrationService.register(bounty);
  }

  /**
   * Registers multiple bounty definitions at once.
   *
   * @param bounties - Array of bounty definitions to register.
   * @throws Error if any `id` is already registered.
   */
  registerAll(bounties: Bounty[]): void {
    this.registrationService.registerAll(bounties);
  }

  /**
   * Retrieves a bounty definition by ID.
   *
   * @param id - Bounty identifier.
   * @returns The registered bounty or `undefined` when not found.
   */
  getBounty(id: string): Bounty | undefined {
    return this.registrationService.get(id);
  }

  /**
   * Returns all registered bounty definitions.
   */
  getAllBounties(): Bounty[] {
    return this.registrationService.getAll();
  }

  /**
   * Removes a bounty definition by ID.
   *
   * @param id - Bounty identifier.
   * @returns `true` when the bounty existed and was removed.
   */
  unregister(id: string): boolean {
    return this.registrationService.unregister(id);
  }

  /**
   * Unlocks a bounty and emits the appropriate events.
   *
   * @param id - Bounty identifier.
   * @returns Result containing the unlock state and record.
   * @throws Error if the bounty is not registered.
   */
  async unlock(id: string): Promise<{ unlocked: boolean; record: UnlockRecord }> {
    return this.unlockService.unlock(id);
  }

  /**
   * Checks whether a bounty is currently unlocked.
   */
  isUnlocked(id: string): boolean {
    return this.unlockService.isUnlocked(id);
  }

  /**
   * Retrieves the unlock record for a bounty if one exists.
   */
  getUnlock(id: string): UnlockRecord | undefined {
    return this.unlockService.getUnlock(id);
  }

  /**
   * Lists all bounties that have been unlocked.
   */
  getUnlockedBounties(): Bounty[] {
    return this.unlockService.getUnlockedBounties();
  }

  /**
   * Returns the number of unlocked bounties.
   */
  getUnlockedCount(): number {
    return this.unlockService.getUnlockedCount();
  }

  /**
   * Relocks a previously unlocked bounty.
   *
   * @param id - Bounty identifier.
   * @returns `true` if the bounty was locked.
   */
  lock(id: string): Promise<boolean> {
    return this.unlockService.lock(id);
  }

  /**
   * Reads the current progress value for a bounty.
   *
   * @param id - Bounty identifier.
   * @returns Numeric progress, defaulting to `0` when not set.
   */
  getProgress(id: string): number {
    return this.progressService.get(id);
  }

  /**
   * Retrieves the full progress record including timestamps.
   */
  getProgressRecord(id: string): ProgressRecord | undefined {
    return this.progressService.getRecord(id);
  }

  /**
   * Sets the progress for a bounty and emits a `progress` event.
   *
   * @param id - Bounty identifier.
   * @param value - New progress value.
   * @returns Updated progress record.
   * @throws Error if the bounty is not registered.
   */
  setProgress(id: string, value: number): Promise<ProgressRecord> {
    return this.progressService.set(id, value);
  }

  /**
   * Increments progress for a bounty by the supplied amount.
   *
   * @param id - Bounty identifier.
   * @param amount - Amount to add, defaults to `1`.
   * @returns Summary of the change including previous and current values.
   * @throws Error if the bounty is not registered.
   */
  incrementProgress(id: string, amount: number = 1): Promise<{ previous: number; current: number; added: number }> {
    return this.progressService.increment(id, amount);
  }

  /**
   * Resets progress for a bounty.
   *
   * @param id - Bounty identifier.
   * @returns `true` if a record existed and was cleared.
   */
  resetProgress(id: string): Promise<boolean> {
    return this.progressService.reset(id);
  }

  /**
   * Determines whether a bounty has reached its completion target.
   *
   * @param id - Bounty identifier.
   * @returns `true` when the progress meets or exceeds the target.
   */
  isProgressComplete(id: string): boolean {
    return this.progressService.isComplete(id);
  }

  /**
   * Processes a trigger and updates any affected bounties.
   *
   * @param trigger - Trigger name to emit.
   * @param payload - Optional payload object passed to the trigger processor.
   * @returns Result describing unlocks and progress updates.
   */
  emit(trigger: string, payload: TriggerPayload = {}): Promise<TriggerResult> {
    return this.triggerService.emit(trigger, payload);
  }

  /**
   * Clears all unlock and progress state.
   */
  async resetAll(): Promise<void> {
    await this.resetService.resetAll();
  }

  /**
   * Unlocks multiple bounties with a single storage write.
   *
   * @param bountyIds - Array of bounty identifiers to unlock.
   * @returns Summary of successes, duplicates, and errors.
   */
  unlockMany(bountyIds: string[]): Promise<UnlockManyResult> {
    return this.batchService.unlockMany(bountyIds);
  }

  /**
   * Emits an array of triggers sequentially.
   *
   * @param triggers - Trigger names or objects containing payloads.
   * @returns Aggregated result including total unlock count.
   */
  emitMany(triggers: Array<string | { trigger: string; payload?: TriggerPayload }>): Promise<EmitManyResult> {
    return this.batchService.emitMany(triggers);
  }

  /**
   * Sets progress for multiple bounties in one pass.
   *
   * @param updates - Array of `{ bountyId, value }` updates.
   * @returns Array of updated progress records.
   */
  setProgressMany(updates: Array<{ bountyId: string; value: number }>): Promise<ProgressRecord[]> {
    return this.batchService.setProgressMany(updates);
  }

  /**
   * Exports all unlock and progress data.
   *
   * @returns Serializable export payload including version metadata.
   */
  exportState(): ExportedState {
    return this.importExportService.exportState();
  }

  /**
   * Exports state as a JSON string.
   */
  exportStateJSON(): string {
    return this.importExportService.exportStateJSON();
  }

  /**
   * Imports unlock and progress data.
   *
   * @param exportedState - The state payload produced by {@link exportState}.
   * @param options - Import customization flags.
   * @returns Result describing how many records were imported and any errors.
   */
  importState(exportedState: ExportedState, options: ImportOptions = {}): Promise<ImportResult> {
    return this.importExportService.importState(exportedState, options);
  }

  /**
   * Imports state from a JSON string.
   *
   * @param json - JSON string produced by {@link exportStateJSON}.
   * @param options - Import customization flags.
   * @returns Import result including errors if parsing fails.
   */
  importStateJSON(json: string, options: ImportOptions = {}): Promise<ImportResult> {
    return this.importExportService.importStateJSON(json, options);
  }

  /**
   * Checks whether a bounty is due for reset and resets it when necessary.
   *
   * @param bountyId - Bounty identifier.
   * @returns `true` if the bounty was reset.
   */
  checkAndResetDue(bountyId: string): Promise<boolean> {
    return this.resetService.checkAndResetDue(bountyId);
  }

  /**
   * Processes reset scheduling for all registered bounties.
   *
   * @returns Array of bounty identifiers that were reset.
   */
  checkAllResets(): Promise<string[]> {
    return this.resetService.checkAllResets();
  }

  /**
   * Retrieves the next scheduled reset time for a bounty.
   *
   * @param bountyId - Bounty identifier.
   * @returns Timestamp in milliseconds or `undefined` when not scheduled.
   */
  getNextResetTime(bountyId: string): number | undefined {
    return this.resetService.getNextResetTime(bountyId);
  }

  /**
   * Returns how many times a resettable bounty has been completed.
   *
   * @param bountyId - Bounty identifier.
   */
  getCompletionCount(bountyId: string): number {
    return this.resetService.getCompletionCount(bountyId);
  }

  private ensureState(): SideQuestState {
    if (typeof this.data.unlocks !== 'object' || this.data.unlocks === null) {
      this.data.unlocks = {};
    }
    if (typeof this.data.progress !== 'object' || this.data.progress === null) {
      this.data.progress = {};
    }
    return this.data as unknown as SideQuestState;
  }

  private calculateNextResetTime(config: ResetConfig, now: number = Date.now()): number {
    const date = new Date(now);

    switch (config.schedule) {
      case ResetSchedule.Daily: {
        const next = new Date(
          Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0)
        );
        return next.getTime();
      }
      case ResetSchedule.Weekly: {
        const daysUntilSunday = ((7 - date.getUTCDay()) % 7) || 7;
        const next = new Date(
          Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + daysUntilSunday, 0, 0, 0, 0)
        );
        return next.getTime();
      }
      case ResetSchedule.Monthly: {
        const next = new Date(
          Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1, 0, 0, 0, 0)
        );
        return next.getTime();
      }
      case ResetSchedule.Custom: {
        const interval = config.customInterval ?? 86_400_000;
        return now + interval;
      }
      default:
        return now + 86_400_000;
    }
  }

  private assertBountyExists(id: string): void {
    if (!this.registry.has(id)) {
      throw new Error(`Bounty with id "${id}" is not registered`);
    }
  }

  private async checkPrerequisites(): Promise<void> {
    const results = await this.prerequisiteProcessor.checkAndUnlock();

    for (const { bounty, record } of results) {
      this.events.emit('unlock', { bounty, record });
    }
  }
}
