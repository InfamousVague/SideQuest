import type { StorageAdapter, TriggerPayload, TriggerResult, Bounty, UnlockRecord } from '../core/index.js';
import { EventEmitter } from '../core/events/EventEmitter.js';
import type { SideQuest } from '../index.js';
import type { Quest, QuestStep, QuestStepBounty } from './types.js';
import { QuestStatus, QuestStepStatus } from './types.js';
import type { QuestSystemState, QuestInstanceState, QuestStepState } from './state/types.js';
import {
  createInitialQuestState,
  createInitialQuestInstanceState,
  createInitialQuestStepState,
} from './state/types.js';
import { QuestRegistry } from './registry/QuestRegistry.js';
import type { QuestEventMap, QuestEventName } from './events/types.js';

/**
 * Options for creating a QuestManager.
 */
export interface QuestManagerOptions {
  /** The SideQuest instance to wrap */
  sideQuest: SideQuest;

  /** Storage adapter for quest state */
  storage: StorageAdapter;

  /** Storage key for quest state */
  storageKey?: string;
}

type EventListener<T> = (payload: T) => void;
type Unsubscribe = () => void;

/**
 * Manages quests - multi-step progressions built on top of achievements.
 *
 * @example
 * ```typescript
 * const questManager = new QuestManager({
 *   sideQuest: sidequest,
 *   storage: localStorageAdapter,
 * });
 *
 * await questManager.ready;
 *
 * questManager.registerQuest({
 *   id: 'tutorial',
 *   name: 'Getting Started',
 *   description: 'Learn the basics',
 *   steps: [
 *     {
 *       id: 'step-1',
 *       name: 'First Steps',
 *       description: 'Complete your first action',
 *       achievements: [{ achievementId: 'first-action' }],
 *     },
 *   ],
 * });
 *
 * await questManager.startQuest('tutorial');
 * ```
 */
export class QuestManager {
  private readonly _sideQuest: SideQuest;
  private readonly registry: QuestRegistry;
  private state: QuestSystemState;
  private readonly events: EventEmitter<QuestEventMap>;
  private readonly storage: StorageAdapter;
  private readonly storageKey: string;

  /** Set of achievement IDs currently active in quests */
  private activeAchievementIds: Set<string> = new Set();

  /** Map of achievementId -> questId for reverse lookup */
  private achievementToQuestMap: Map<string, string> = new Map();

  /** Promise that resolves when manager is ready */
  readonly ready: Promise<void>;

  constructor(options: QuestManagerOptions) {
    this._sideQuest = options.sideQuest;
    this.storage = options.storage;
    this.storageKey = options.storageKey ?? 'sidequest-quests';
    this.registry = new QuestRegistry();
    this.state = createInitialQuestState();
    this.events = new EventEmitter<QuestEventMap>();

    this.ready = this.initialize();
  }

  /**
   * Access to underlying SideQuest instance.
   */
  get sideQuest(): SideQuest {
    return this._sideQuest;
  }

  // ============================================================
  // Initialization
  // ============================================================

  private async initialize(): Promise<void> {
    await this._sideQuest.ready;
    await this.load();

    // Subscribe to SideQuest unlock events
    this._sideQuest.on('unlock', ({ bounty, record }) => {
      this.handleBountyUnlock(bounty.id, record);
    });

    // Sync state with SideQuest in case achievements were unlocked while offline
    await this.syncState();
  }

  private async load(): Promise<void> {
    const raw = await this.storage.get(this.storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        this.state = this.migrateState(parsed);
      } catch {
        this.state = createInitialQuestState();
      }
    }
  }

  private async save(): Promise<void> {
    await this.storage.set(this.storageKey, JSON.stringify(this.state));
  }

  private migrateState(state: QuestSystemState): QuestSystemState {
    // Handle version migrations here
    if (!state.version) {
      return {
        ...state,
        version: 1,
      };
    }
    return state;
  }

  /**
   * Sync quest state with SideQuest unlock state.
   * Handles achievements that may have been unlocked while offline.
   */
  private async syncState(): Promise<void> {
    for (const [questId, questState] of Object.entries(this.state.quests)) {
      const quest = this.registry.get(questId);
      if (!quest) continue;

      if (questState.status === QuestStatus.InProgress) {
        await this.syncQuestProgress(quest, questState);
      }
    }
  }

  private async syncQuestProgress(quest: Quest, state: QuestInstanceState): Promise<void> {
    const step = quest.steps[state.currentStepIndex];
    if (!step) return;

    let stepState = state.steps[step.id];
    if (!stepState) {
      stepState = createInitialQuestStepState(QuestStepStatus.Active);
      state.steps[step.id] = stepState;
    }

    let changed = false;

    for (const stepAch of step.achievements) {
      if (!stepState.completedAchievements[stepAch.achievementId]) {
        if (this._sideQuest.isUnlocked(stepAch.achievementId)) {
          const unlockRecord = this._sideQuest.getUnlock(stepAch.achievementId);
          stepState.completedAchievements[stepAch.achievementId] = unlockRecord?.unlockedAt ?? Date.now();
          changed = true;
        }
      }
    }

    if (changed) {
      if (this.isStepComplete(step, stepState)) {
        await this.completeStep(quest, state, step);
      } else {
        await this.save();
      }
    }
  }

  // ============================================================
  // Quest Registration
  // ============================================================

  /**
   * Register a quest definition.
   */
  registerQuest(quest: Quest): void {
    this.registry.register(quest);
    this.rebuildMaps();
  }

  /**
   * Register multiple quest definitions.
   */
  registerQuests(quests: Quest[]): void {
    this.registry.registerAll(quests);
    this.rebuildMaps();
  }

  /**
   * Unregister a quest definition.
   */
  unregisterQuest(id: string): boolean {
    const result = this.registry.unregister(id);
    if (result) {
      this.rebuildMaps();
    }
    return result;
  }

  /**
   * Get a quest definition by ID.
   */
  getQuest(id: string): Quest | undefined {
    return this.registry.get(id);
  }

  /**
   * Get all registered quests.
   */
  getAllQuests(): Quest[] {
    return this.registry.getAll();
  }

  /**
   * Get quests by group.
   */
  getQuestsByGroup(group: string): Quest[] {
    return this.registry.getByGroup(group);
  }

  // ============================================================
  // Quest Lifecycle
  // ============================================================

  /**
   * Start a quest (activates first step).
   * @throws Error if quest is not registered or already in progress
   */
  async startQuest(questId: string): Promise<QuestInstanceState> {
    const quest = this.registry.get(questId);
    if (!quest) {
      throw new Error(`Quest "${questId}" is not registered`);
    }

    let state = this.state.quests[questId];
    if (state && state.status === QuestStatus.InProgress) {
      throw new Error(`Quest "${questId}" is already in progress`);
    }

    // Check prerequisites
    if (quest.requires && quest.requires.length > 0) {
      for (const requiredQuestId of quest.requires) {
        const requiredState = this.state.quests[requiredQuestId];
        if (!requiredState || requiredState.status !== QuestStatus.Completed) {
          throw new Error(`Quest "${questId}" requires quest "${requiredQuestId}" to be completed first`);
        }
      }
    }

    // Create or reset state
    const now = Date.now();
    state = createInitialQuestInstanceState(questId);
    state.status = QuestStatus.InProgress;
    state.startedAt = now;

    // Preserve completion count from previous state
    const previousState = this.state.quests[questId];
    if (previousState) {
      state.completionCount = previousState.completionCount;
    }

    this.state.quests[questId] = state;

    // Activate first step (validated to exist in registry)
    const firstStep = quest.steps[0]!;
    state.steps[firstStep.id] = createInitialQuestStepState(QuestStepStatus.Active);
    state.steps[firstStep.id]!.activatedAt = now;

    this.rebuildMaps();
    await this.save();

    // Emit events
    this.events.emit('quest:started', { quest, timestamp: now });
    this.events.emit('quest:step:activated', {
      quest,
      step: firstStep,
      stepIndex: 0,
      timestamp: now,
    });

    return state;
  }

  /**
   * Abandon an in-progress quest.
   */
  async abandonQuest(questId: string): Promise<boolean> {
    const quest = this.registry.get(questId);
    const state = this.state.quests[questId];

    if (!quest || !state || state.status !== QuestStatus.InProgress) {
      return false;
    }

    const stepsCompleted = Object.values(state.steps).filter(
      (s) => s.status === QuestStepStatus.Completed
    ).length;

    state.status = QuestStatus.Abandoned;
    this.rebuildMaps();
    await this.save();

    this.events.emit('quest:abandoned', {
      quest,
      stepsCompleted,
      timestamp: Date.now(),
    });

    return true;
  }

  /**
   * Reset a completed quest (for repeatable quests).
   * @throws Error if quest is not repeatable or not completed
   */
  async resetQuest(questId: string): Promise<boolean> {
    const quest = this.registry.get(questId);
    const state = this.state.quests[questId];

    if (!quest) {
      throw new Error(`Quest "${questId}" is not registered`);
    }

    if (!quest.repeatable) {
      throw new Error(`Quest "${questId}" is not repeatable`);
    }

    if (!state || state.status !== QuestStatus.Completed) {
      throw new Error(`Quest "${questId}" is not completed`);
    }

    const previousCompletionCount = state.completionCount;

    // Reset quest achievements progress
    for (const step of quest.steps) {
      for (const stepAch of step.achievements) {
        await this._sideQuest.lock(stepAch.achievementId);
        await this._sideQuest.resetProgress(stepAch.achievementId);
      }
    }

    // Reset quest state but preserve completion count
    const newState = createInitialQuestInstanceState(questId);
    newState.completionCount = previousCompletionCount;
    this.state.quests[questId] = newState;

    this.rebuildMaps();
    await this.save();

    this.events.emit('quest:reset', {
      quest,
      previousCompletionCount,
      timestamp: Date.now(),
    });

    return true;
  }

  // ============================================================
  // State Queries
  // ============================================================

  /**
   * Get the state of a quest.
   */
  getQuestState(questId: string): QuestInstanceState | undefined {
    return this.state.quests[questId];
  }

  /**
   * Get the current active step of a quest.
   */
  getCurrentStep(questId: string): QuestStep | undefined {
    const quest = this.registry.get(questId);
    const state = this.state.quests[questId];

    if (!quest || !state || state.status !== QuestStatus.InProgress) {
      return undefined;
    }

    return quest.steps[state.currentStepIndex];
  }

  /**
   * Get the current step index (0-based).
   */
  getCurrentStepIndex(questId: string): number {
    const state = this.state.quests[questId];
    return state?.currentStepIndex ?? -1;
  }

  /**
   * Get the status of a specific step.
   */
  getStepStatus(questId: string, stepId: string): QuestStepStatus {
    const state = this.state.quests[questId];
    return state?.steps[stepId]?.status ?? QuestStepStatus.Locked;
  }

  /**
   * Check if a quest has been started.
   */
  isQuestStarted(questId: string): boolean {
    const state = this.state.quests[questId];
    return !!state && state.status !== QuestStatus.NotStarted;
  }

  /**
   * Check if a quest is currently in progress.
   */
  isQuestInProgress(questId: string): boolean {
    const state = this.state.quests[questId];
    return state?.status === QuestStatus.InProgress;
  }

  /**
   * Check if a quest is completed.
   */
  isQuestCompleted(questId: string): boolean {
    const state = this.state.quests[questId];
    return state?.status === QuestStatus.Completed;
  }

  /**
   * Check if a step is currently active.
   */
  isStepActive(questId: string, stepId: string): boolean {
    return this.getStepStatus(questId, stepId) === QuestStepStatus.Active;
  }

  /**
   * Check if a step is completed.
   */
  isStepCompleted(questId: string, stepId: string): boolean {
    return this.getStepStatus(questId, stepId) === QuestStepStatus.Completed;
  }

  /**
   * Check if an achievement is visible (in active or completed step).
   */
  isAchievementVisible(achievementId: string): boolean {
    const questId = this.achievementToQuestMap.get(achievementId);
    if (!questId) return false;

    const quest = this.registry.get(questId);
    const state = this.state.quests[questId];
    if (!quest || !state) return false;

    // Find which step this achievement belongs to
    for (const step of quest.steps) {
      if (step.achievements.some((a) => a.achievementId === achievementId)) {
        const stepState = state.steps[step.id];
        // Visible if step is active or completed
        return (
          stepState?.status === QuestStepStatus.Active ||
          stepState?.status === QuestStepStatus.Completed
        );
      }
    }

    return false;
  }

  /**
   * Check if an achievement can make progress (in active step, not completed).
   */
  isAchievementActive(achievementId: string): boolean {
    return this.activeAchievementIds.has(achievementId);
  }

  /**
   * Get all achievements that are currently active across all quests.
   */
  getActiveAchievements(): Bounty[] {
    const achievements: Bounty[] = [];
    for (const id of this.activeAchievementIds) {
      const bounty = this._sideQuest.getBounty(id);
      if (bounty) {
        achievements.push(bounty);
      }
    }
    return achievements;
  }

  /**
   * Get all visible achievements (active + completed steps).
   */
  getVisibleAchievements(): Bounty[] {
    const visible: Bounty[] = [];

    for (const quest of this.registry.getAll()) {
      const state = this.state.quests[quest.id];
      if (!state || state.status === QuestStatus.NotStarted) continue;

      for (const step of quest.steps) {
        const stepState = state.steps[step.id];
        if (
          stepState?.status === QuestStepStatus.Active ||
          stepState?.status === QuestStepStatus.Completed
        ) {
          for (const stepAch of step.achievements) {
            const bounty = this._sideQuest.getBounty(stepAch.achievementId);
            if (bounty) {
              visible.push(bounty);
            }
          }
        }
      }
    }

    return visible;
  }

  /**
   * Get quests that are available to start (prerequisites met).
   */
  getAvailableQuests(): Quest[] {
    return this.registry.getAll().filter((quest) => {
      const state = this.state.quests[quest.id];

      // Already started or completed (and not repeatable)
      if (state) {
        if (state.status === QuestStatus.InProgress) return false;
        if (state.status === QuestStatus.Completed && !quest.repeatable) return false;
      }

      // Check prerequisites
      if (quest.requires && quest.requires.length > 0) {
        for (const requiredQuestId of quest.requires) {
          const requiredState = this.state.quests[requiredQuestId];
          if (!requiredState || requiredState.status !== QuestStatus.Completed) {
            return false;
          }
        }
      }

      return true;
    });
  }

  /**
   * Get all in-progress quests.
   */
  getInProgressQuests(): Quest[] {
    return this.registry.getAll().filter((quest) => {
      const state = this.state.quests[quest.id];
      return state?.status === QuestStatus.InProgress;
    });
  }

  /**
   * Get all completed quests.
   */
  getCompletedQuests(): Quest[] {
    return this.registry.getAll().filter((quest) => {
      const state = this.state.quests[quest.id];
      return state?.status === QuestStatus.Completed;
    });
  }

  // ============================================================
  // Trigger Processing
  // ============================================================

  /**
   * Emit a trigger. Only bounties in active quest steps will be processed.
   * Non-quest bounties are passed through to SideQuest normally.
   */
  async emit(trigger: string, payload: TriggerPayload = {}): Promise<TriggerResult> {
    // Get all bounties that would match this trigger
    const allBounties = this._sideQuest.getAllBounties();
    const toTemporarilyDisable: string[] = [];

    for (const bounty of allBounties) {
      // Check if this is a quest bounty
      if (this.achievementToQuestMap.has(bounty.id)) {
        // Only allow if it's in an active step
        if (!this.activeAchievementIds.has(bounty.id)) {
          toTemporarilyDisable.push(bounty.id);
        }
      }
    }

    // Temporarily unregister inactive quest bounties
    const disabledBounties: Bounty[] = [];
    for (const id of toTemporarilyDisable) {
      const bounty = this._sideQuest.getBounty(id);
      if (bounty) {
        disabledBounties.push(bounty);
        this._sideQuest.unregister(id);
      }
    }

    try {
      // Process trigger with only active bounties
      const result = await this._sideQuest.emit(trigger, payload);
      return result;
    } finally {
      // Re-register disabled bounties
      for (const bounty of disabledBounties) {
        this._sideQuest.register(bounty);
      }
    }
  }

  // ============================================================
  // Bounty Unlock Handling
  // ============================================================

  private async handleBountyUnlock(bountyId: string, unlockRecord: UnlockRecord): Promise<void> {
    const questId = this.achievementToQuestMap.get(bountyId);
    if (!questId) return;

    const quest = this.registry.get(questId);
    const state = this.state.quests[questId];
    if (!quest || !state || state.status !== QuestStatus.InProgress) return;

    const step = quest.steps[state.currentStepIndex];
    if (!step) return;

    const stepBounty = step.achievements.find((a) => a.achievementId === bountyId);
    if (!stepBounty) return;

    let stepState = state.steps[step.id];
    if (!stepState) {
      stepState = createInitialQuestStepState(QuestStepStatus.Active);
      state.steps[step.id] = stepState;
    }

    // Already marked as completed
    if (stepState.completedAchievements[bountyId]) return;

    stepState.completedAchievements[bountyId] = unlockRecord.unlockedAt;

    const bounty = this._sideQuest.getBounty(bountyId);
    const remainingCount = this.getRemainingBountyCount(step, stepState);

    if (bounty) {
      this.events.emit('quest:step:bounty:completed', {
        quest,
        step,
        bounty,
        unlockRecord,
        remainingCount,
      });
    }

    if (this.isStepComplete(step, stepState)) {
      await this.completeStep(quest, state, step);
    } else {
      await this.save();
    }
  }

  private getRemainingBountyCount(step: QuestStep, stepState: QuestStepState): number {
    const requiredAchievements = step.achievements.filter((a) => a.required !== false);
    const requiredCount = step.requiredCount ?? requiredAchievements.length;

    let completedCount = 0;
    for (const ach of requiredAchievements) {
      if (stepState.completedAchievements[ach.achievementId]) {
        completedCount++;
      }
    }

    return Math.max(0, requiredCount - completedCount);
  }

  private isStepComplete(step: QuestStep, stepState: QuestStepState): boolean {
    const requiredAchievements = step.achievements.filter((a) => a.required !== false);
    const requiredCount = step.requiredCount ?? requiredAchievements.length;

    let completedCount = 0;
    for (const ach of requiredAchievements) {
      if (stepState.completedAchievements[ach.achievementId]) {
        completedCount++;
      }
    }

    return completedCount >= requiredCount;
  }

  private async completeStep(quest: Quest, state: QuestInstanceState, step: QuestStep): Promise<void> {
    let stepState = state.steps[step.id];
    const now = Date.now();

    if (!stepState) {
      stepState = createInitialQuestStepState(QuestStepStatus.Completed);
      state.steps[step.id] = stepState;
    }

    stepState.status = QuestStepStatus.Completed;
    stepState.completedAt = now;

    // Remove completed step's achievements from active set
    for (const stepAch of step.achievements) {
      this.activeAchievementIds.delete(stepAch.achievementId);
    }

    const stepIndex = state.currentStepIndex;
    const isFinalStep = stepIndex >= quest.steps.length - 1;

    this.events.emit('quest:step:completed', {
      quest,
      step,
      stepIndex,
      isFinalStep,
      timestamp: now,
    });

    if (isFinalStep) {
      await this.completeQuest(quest, state);
    } else {
      await this.activateNextStep(quest, state);
    }
  }

  private async activateNextStep(quest: Quest, state: QuestInstanceState): Promise<void> {
    state.currentStepIndex++;
    const nextStep = quest.steps[state.currentStepIndex];
    if (!nextStep) return; // Should not happen, but guard anyway

    const now = Date.now();

    state.steps[nextStep.id] = createInitialQuestStepState(QuestStepStatus.Active);
    state.steps[nextStep.id]!.activatedAt = now;

    // Add new step's achievements to active set
    for (const stepAch of nextStep.achievements) {
      this.activeAchievementIds.add(stepAch.achievementId);
    }

    this.events.emit('quest:step:activated', {
      quest,
      step: nextStep,
      stepIndex: state.currentStepIndex,
      timestamp: now,
    });

    await this.save();
  }

  private async completeQuest(quest: Quest, state: QuestInstanceState): Promise<void> {
    const now = Date.now();

    state.status = QuestStatus.Completed;
    state.completedAt = now;
    state.completionCount++;

    const duration = now - (state.startedAt ?? now);

    this.events.emit('quest:completed', {
      quest,
      duration,
      completionCount: state.completionCount,
      timestamp: now,
    });

    await this.save();
  }

  // ============================================================
  // Events
  // ============================================================

  /**
   * Subscribe to a quest event.
   */
  on<K extends QuestEventName>(event: K, listener: EventListener<QuestEventMap[K]>): Unsubscribe {
    return this.events.on(event, listener);
  }

  /**
   * Subscribe to a quest event (one-time).
   */
  once<K extends QuestEventName>(event: K, listener: EventListener<QuestEventMap[K]>): Unsubscribe {
    return this.events.once(event, listener);
  }

  /**
   * Unsubscribe from a quest event.
   */
  off<K extends QuestEventName>(event: K, listener: EventListener<QuestEventMap[K]>): boolean {
    return this.events.off(event, listener);
  }

  /**
   * Remove all listeners.
   */
  removeAllListeners(event?: QuestEventName): void {
    this.events.removeAllListeners(event);
  }

  // ============================================================
  // Reset
  // ============================================================

  /**
   * Reset all quest state.
   */
  async resetAll(): Promise<void> {
    this.state = createInitialQuestState();
    this.rebuildMaps();
    await this.save();
  }

  // ============================================================
  // Internal Helpers
  // ============================================================

  private rebuildMaps(): void {
    this.activeAchievementIds.clear();
    this.achievementToQuestMap.clear();

    for (const quest of this.registry.getAll()) {
      // Build achievement -> quest map
      for (const step of quest.steps) {
        for (const stepAch of step.achievements) {
          this.achievementToQuestMap.set(stepAch.achievementId, quest.id);
        }
      }

      // Build active achievement set
      const state = this.state.quests[quest.id];
      if (state && state.status === QuestStatus.InProgress) {
        const currentStep = quest.steps[state.currentStepIndex];
        if (currentStep) {
          const stepState = state.steps[currentStep.id];
          for (const stepAch of currentStep.achievements) {
            // Only active if not already completed in this step
            if (!stepState?.completedAchievements[stepAch.achievementId]) {
              this.activeAchievementIds.add(stepAch.achievementId);
            }
          }
        }
      }
    }
  }
}
