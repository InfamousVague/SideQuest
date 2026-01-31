import type {
  Bounty,
  BountyRegistry,
  EmitManyResult,
  EventEmitter,
  ProgressManager,
  ProgressRecord,
  SideQuestEventMap,
  SideQuestState,
  TriggerPayload,
  TriggerResult,
  UnlockManyResult,
  UnlockRecord,
} from '../../core/index.js';

interface BatchServiceDependencies {
  registry: BountyRegistry;
  progressManager: ProgressManager;
  events: EventEmitter<SideQuestEventMap>;
  ensureState(): SideQuestState;
  saveState(): Promise<void>;
  checkPrerequisites(): Promise<void>;
  assertBountyExists(id: string): void;
  emitTrigger(trigger: string, payload: TriggerPayload): Promise<TriggerResult>;
}

export class SideQuestBatchService {
  constructor(private readonly deps: BatchServiceDependencies) {}

  async unlockMany(bountyIds: string[]): Promise<UnlockManyResult> {
    const results = new Map<string, { unlocked: boolean; alreadyUnlocked: boolean; record: UnlockRecord }>();
    const unlocked: string[] = [];
    const alreadyUnlocked: string[] = [];
    const errors = new Map<string, Error>();

    const state = this.deps.ensureState();

    for (const id of bountyIds) {
      try {
        if (!this.deps.registry.has(id)) {
          errors.set(id, new Error(`Bounty with id "${id}" is not registered`));
          continue;
        }

        const existing = state.unlocks[id];
        if (existing) {
          results.set(id, {
            unlocked: false,
            alreadyUnlocked: true,
            record: existing,
          });
          alreadyUnlocked.push(id);
          continue;
        }

        const record: UnlockRecord = {
          unlockedAt: Date.now(),
        };

        state.unlocks[id] = record;
        results.set(id, {
          unlocked: true,
          alreadyUnlocked: false,
          record,
        });
        unlocked.push(id);
      } catch (error) {
        errors.set(id, error instanceof Error ? error : new Error(String(error)));
      }
    }

    if (unlocked.length > 0) {
      await this.deps.saveState();

      for (const id of unlocked) {
        const result = results.get(id)!;
        this.deps.events.emit('unlock', {
          bounty: this.deps.registry.get(id)!,
          record: result.record,
        });
      }

      await this.deps.checkPrerequisites();
    }

    return {
      results,
      unlocked,
      alreadyUnlocked,
      errors,
    };
  }

  async emitMany(triggers: Array<string | { trigger: string; payload?: TriggerPayload }>): Promise<EmitManyResult> {
    const results: TriggerResult[] = [];
    let totalUnlocked = 0;
    const bounties: Bounty[] = [];

    for (const item of triggers) {
      const trigger = typeof item === 'string' ? item : item.trigger;
      const payload = typeof item === 'string' ? {} : item.payload ?? {};

      const result = await this.deps.emitTrigger(trigger, payload);
      results.push(result);
      totalUnlocked += result.unlocked;

      for (const bountyResult of result.bounties) {
        if (bountyResult.unlocked) {
          bounties.push(bountyResult.bounty);
        }
      }
    }

    return {
      results,
      totalUnlocked,
      bounties,
    };
  }

  async setProgressMany(updates: Array<{ bountyId: string; value: number }>): Promise<ProgressRecord[]> {
    const records: ProgressRecord[] = [];
    const state = this.deps.ensureState();

    for (const { bountyId, value } of updates) {
      this.deps.assertBountyExists(bountyId);
      const previous = this.deps.progressManager.get(bountyId);
      const now = Date.now();

      const existing = state.progress[bountyId];
      const record: ProgressRecord = {
        current: value,
        startedAt: existing?.startedAt ?? now,
        lastUpdatedAt: now,
      };

      state.progress[bountyId] = record;
      records.push(record);

      this.deps.events.emit('progress', {
        bounty: this.deps.registry.get(bountyId)!,
        record,
        previous,
      });
    }

    if (updates.length > 0) {
      await this.deps.saveState();
    }

    return records;
  }
}
