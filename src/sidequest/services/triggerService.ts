import type {
  EventEmitter,
  SideQuestEventMap,
  TriggerPayload,
  TriggerProcessor,
  TriggerResult,
} from '../../core/index.js';

interface TriggerServiceDependencies {
  triggerProcessor: TriggerProcessor;
  events: EventEmitter<SideQuestEventMap>;
  checkPrerequisites(): Promise<void>;
}

export class SideQuestTriggerService {
  constructor(private readonly deps: TriggerServiceDependencies) {}

  async emit(trigger: string, payload: TriggerPayload = {}): Promise<TriggerResult> {
    const result = await this.deps.triggerProcessor.process(trigger, payload);

    let anyUnlocked = false;

    for (const bountyResult of result.bounties) {
      if (bountyResult.skipped) continue;

      if (bountyResult.unlocked && bountyResult.unlockRecord) {
        anyUnlocked = true;
        this.deps.events.emit('unlock', {
          bounty: bountyResult.bounty,
          record: bountyResult.unlockRecord,
        });
      }

      if (bountyResult.progressUpdated && bountyResult.progressRecord) {
        this.deps.events.emit('progress', {
          bounty: bountyResult.bounty,
          record: bountyResult.progressRecord,
          previous: bountyResult.previousProgress ?? 0,
        });
      }
    }

    if (anyUnlocked) {
      await this.deps.checkPrerequisites();
    }

    return result;
  }
}
