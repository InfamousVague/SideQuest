import {
  hasProgress,
  getMaxTarget,
  type BountyRegistry,
  type EventEmitter,
  type ProgressManager,
  type ProgressRecord,
  type SideQuestEventMap,
} from '../../core/index.js';

interface ProgressServiceDependencies {
  progressManager: ProgressManager;
  registry: BountyRegistry;
  events: EventEmitter<SideQuestEventMap>;
  assertBountyExists(id: string): void;
}

export class SideQuestProgressService {
  constructor(private readonly deps: ProgressServiceDependencies) {}

  get(id: string): number {
    return this.deps.progressManager.get(id);
  }

  getRecord(id: string): ProgressRecord | undefined {
    return this.deps.progressManager.getRecord(id);
  }

  async set(id: string, value: number): Promise<ProgressRecord> {
    this.deps.assertBountyExists(id);
    const previous = this.deps.progressManager.get(id);
    const record = await this.deps.progressManager.set(id, value);

    this.deps.events.emit('progress', {
      bounty: this.deps.registry.get(id)!,
      record,
      previous,
    });

    return record;
  }

  async increment(id: string, amount: number = 1): Promise<{ previous: number; current: number; added: number }> {
    this.deps.assertBountyExists(id);
    const result = await this.deps.progressManager.increment(id, amount);

    this.deps.events.emit('progress', {
      bounty: this.deps.registry.get(id)!,
      record: this.deps.progressManager.getRecord(id)!,
      previous: result.previous,
    });

    return result;
  }

  reset(id: string): Promise<boolean> {
    return this.deps.progressManager.resetOne(id);
  }

  isComplete(id: string): boolean {
    this.deps.assertBountyExists(id);
    const bounty = this.deps.registry.get(id)!;

    if (!hasProgress(bounty)) {
      return false;
    }

    const current = this.deps.progressManager.get(id);
    const target = getMaxTarget(bounty);

    return current >= target;
  }
}
