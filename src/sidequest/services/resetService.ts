import type {
  BountyRegistry,
  EventEmitter,
  ProgressManager,
  ResetConfig,
  SideQuestEventMap,
  SideQuestState,
  UnlockManager,
} from '../../core/index.js';

interface ResetServiceDependencies {
  registry: BountyRegistry;
  unlockManager: UnlockManager;
  progressManager: ProgressManager;
  events: EventEmitter<SideQuestEventMap>;
  ensureState(): SideQuestState;
  saveState(): Promise<void>;
  calculateNextResetTime(config: ResetConfig, now?: number): number;
  pendingCompletionCounts: Map<string, number>;
  assertBountyExists(id: string): void;
}

export class SideQuestResetService {
  constructor(private readonly deps: ResetServiceDependencies) {}

  async resetAll(): Promise<void> {
    await this.deps.unlockManager.reset();
    await this.deps.progressManager.resetAll();
  }

  async checkAndResetDue(bountyId: string): Promise<boolean> {
    this.deps.assertBountyExists(bountyId);

    const bounty = this.deps.registry.get(bountyId)!;
    if (!bounty.reset) {
      return false;
    }

    const state = this.deps.ensureState();
    const unlockRecord = state.unlocks[bountyId];

    if (!unlockRecord) {
      return false;
    }

    const resetRecord = unlockRecord.resetRecord;
    if (!resetRecord) {
      return false;
    }

    const now = Date.now();
    if (now < resetRecord.nextResetAt) {
      return false;
    }

    if (
      bounty.reset.maxCompletions !== undefined &&
      resetRecord.completionCount >= bounty.reset.maxCompletions
    ) {
      return false;
    }

    this.deps.pendingCompletionCounts.set(bountyId, resetRecord.completionCount);

    delete state.unlocks[bountyId];
    delete state.progress[bountyId];

    await this.deps.saveState();

    this.deps.events.emit('reset', {
      bounty,
      completionCount: resetRecord.completionCount,
      nextResetAt: this.deps.calculateNextResetTime(bounty.reset, now),
    });

    return true;
  }

  async checkAllResets(): Promise<string[]> {
    const resetIds: string[] = [];

    for (const bounty of this.deps.registry.getAll()) {
      if (bounty.reset) {
        const wasReset = await this.checkAndResetDue(bounty.id);
        if (wasReset) {
          resetIds.push(bounty.id);
        }
      }
    }

    return resetIds;
  }

  getNextResetTime(bountyId: string): number | undefined {
    const state = this.deps.ensureState();
    const unlockRecord = state.unlocks[bountyId];

    if (!unlockRecord?.resetRecord) {
      return undefined;
    }

    return unlockRecord.resetRecord.nextResetAt;
  }

  getCompletionCount(bountyId: string): number {
    const state = this.deps.ensureState();
    const unlockRecord = state.unlocks[bountyId];

    if (!unlockRecord?.resetRecord) {
      return 0;
    }

    return unlockRecord.resetRecord.completionCount;
  }
}
