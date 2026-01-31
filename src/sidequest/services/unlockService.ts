import type {
  Bounty,
  BountyRegistry,
  EventEmitter,
  SideQuestEventMap,
  SideQuestState,
  UnlockManager,
  UnlockRecord,
  ResetConfig,
} from '../../core/index.js';

interface UnlockServiceDependencies {
  registry: BountyRegistry;
  unlockManager: UnlockManager;
  events: EventEmitter<SideQuestEventMap>;
  ensureState(): SideQuestState;
  saveState(): Promise<void>;
  calculateNextResetTime(config: ResetConfig, now?: number): number;
  pendingCompletionCounts: Map<string, number>;
  checkPrerequisites(): Promise<void>;
  assertBountyExists(id: string): void;
}

export class SideQuestUnlockService {
  constructor(private readonly deps: UnlockServiceDependencies) {}

  async unlock(id: string): Promise<{ unlocked: boolean; record: UnlockRecord }> {
    this.deps.assertBountyExists(id);
    const bounty = this.deps.registry.get(id)!;
    const result = await this.deps.unlockManager.unlock(id);

    if (result.unlocked) {
      if (bounty.reset) {
        const state = this.deps.ensureState();
        const now = Date.now();
        const pendingCount = this.deps.pendingCompletionCounts.get(id) ?? 0;
        const existingResetRecord = result.record.resetRecord;
        const previousCount = pendingCount || (existingResetRecord?.completionCount ?? 0);
        const completionCount = previousCount + 1;

        this.deps.pendingCompletionCounts.delete(id);

        result.record.resetRecord = {
          completionCount,
          lastResetAt: now,
          nextResetAt: this.deps.calculateNextResetTime(bounty.reset, now),
        };

        state.unlocks[id] = result.record;
        await this.deps.saveState();
      }

      this.deps.events.emit('unlock', {
        bounty,
        record: result.record,
      });
      await this.deps.checkPrerequisites();
    }

    return { unlocked: result.unlocked, record: result.record };
  }

  isUnlocked(id: string): boolean {
    return this.deps.unlockManager.isUnlocked(id);
  }

  getUnlock(id: string): UnlockRecord | undefined {
    return this.deps.unlockManager.getUnlock(id);
  }

  getUnlockedBounties(): Bounty[] {
    const unlockedIds = this.deps.unlockManager.getUnlockedIds();
    return unlockedIds
      .map((value) => this.deps.registry.get(value))
      .filter((value): value is Bounty => value !== undefined);
  }

  getUnlockedCount(): number {
    return this.deps.unlockManager.getUnlockedCount();
  }

  lock(id: string): Promise<boolean> {
    return this.deps.unlockManager.lock(id);
  }
}
