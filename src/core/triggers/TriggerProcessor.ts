/**
 * Trigger processor for automatic achievement processing.
 *
 * @remarks
 * Handles the logic of processing triggers and updating achievements
 * based on their type. Supports all achievement types:
 * - Trigger: Immediate unlock
 * - Incremental: Progress toward target
 * - Timed: Time-limited progress
 * - Streak: Consecutive action tracking
 * - Tiered: Multi-tier progress
 */

import {
  type Bounty,
  BountyType,
  type TieredBounty,
  type TimedBounty,
  type StreakBounty,
} from '../bounties/index.js';
import type {
  TriggerPayload,
  TriggerResult,
  BountyProcessResult,
  TriggerProcessorConfig,
} from './types.js';

/**
 * Processes triggers and updates achievements automatically.
 */
export class TriggerProcessor {
  private config: TriggerProcessorConfig;

  /** Index of trigger names to achievement IDs for fast lookup */
  private triggerIndex: Map<string, Set<string>> = new Map();

  constructor(config: TriggerProcessorConfig) {
    this.config = config;
  }

  /**
   * Rebuilds the trigger index from all registered achievements.
   * Call this after registering achievements.
   */
  rebuildIndex(): void {
    this.triggerIndex.clear();

    for (const bounty of this.config.getAllBounties()) {
      this.indexBounty(bounty);
    }
  }

  /**
   * Adds a single bounty to the trigger index.
   */
  indexBounty(bounty: Bounty): void {
    const trigger = this.getTriggerName(bounty);
    if (!trigger) return;

    let ids = this.triggerIndex.get(trigger);
    if (!ids) {
      ids = new Set();
      this.triggerIndex.set(trigger, ids);
    }
    ids.add(bounty.id);

    // Also index startTrigger for timed bounties
    if (bounty.type === BountyType.Timed && bounty.startTrigger) {
      let startIds = this.triggerIndex.get(bounty.startTrigger);
      if (!startIds) {
        startIds = new Set();
        this.triggerIndex.set(bounty.startTrigger, startIds);
      }
      startIds.add(bounty.id);
    }

    // Also index resetTrigger for streak bounties
    if (bounty.type === BountyType.Streak && bounty.resetTrigger) {
      let resetIds = this.triggerIndex.get(bounty.resetTrigger);
      if (!resetIds) {
        resetIds = new Set();
        this.triggerIndex.set(bounty.resetTrigger, resetIds);
      }
      resetIds.add(bounty.id);
    }
  }

  /**
   * Removes an achievement from the trigger index.
   */
  removeFromIndex(achievementId: string): void {
    for (const ids of this.triggerIndex.values()) {
      ids.delete(achievementId);
    }
  }

  /**
   * Gets the trigger name from a bounty.
   */
  private getTriggerName(bounty: Bounty): string | undefined {
    if ('trigger' in bounty) {
      return bounty.trigger;
    }
    return undefined;
  }

  /**
   * Processes a trigger and updates all matching achievements.
   *
   * @param trigger - The trigger name to process
   * @param payload - Optional payload with value and metadata
   * @returns Result with details of what was processed
   */
  async process(
    trigger: string,
    payload: TriggerPayload = {}
  ): Promise<TriggerResult> {
    const result: TriggerResult = {
      trigger,
      processed: 0,
      unlocked: 0,
      progressUpdated: 0,
      bounties: [],
    };

    // Get all achievement IDs that match this trigger
    const bountyIds = this.triggerIndex.get(trigger);
    if (!bountyIds || bountyIds.size === 0) {
      return result;
    }

    // Process each matching achievement
    for (const id of bountyIds) {
      const bounty = this.config.getBounty(id);
      if (!bounty) continue;

      const bountyResult = await this.processBounty(
        bounty,
        trigger,
        payload
      );

      result.bounties.push(bountyResult);
      result.processed++;

      if (bountyResult.unlocked) {
        result.unlocked++;
      }
      if (bountyResult.progressUpdated) {
        result.progressUpdated++;
      }
    }

    return result;
  }

  /**
   * Processes a single bounty for a trigger.
   */
  private async processBounty(
    bounty: Bounty,
    trigger: string,
    payload: TriggerPayload
  ): Promise<BountyProcessResult> {
    // Skip if already unlocked (for non-tiered bounties)
    if (
      bounty.type !== BountyType.Tiered &&
      this.config.isUnlocked(bounty.id)
    ) {
      return {
        bounty,
        unlocked: false,
        progressUpdated: false,
        skipped: true,
        skipReason: 'Already unlocked',
      };
    }

    switch (bounty.type) {
      case BountyType.Trigger:
        return this.processTriggerBounty(bounty);

      case BountyType.Incremental:
        return this.processIncrementalBounty(bounty, payload);

      case BountyType.Timed:
        return this.processTimedBounty(bounty, trigger, payload);

      case BountyType.Streak:
        return this.processStreakBounty(bounty, trigger, payload);

      case BountyType.Tiered:
        return this.processTieredBounty(bounty, payload);

      default:
        return {
          bounty,
          unlocked: false,
          progressUpdated: false,
          skipped: true,
          skipReason: 'Unknown bounty type',
        };
    }
  }

  /**
   * Processes a trigger bounty (immediate unlock).
   */
  private async processTriggerBounty(
    bounty: Bounty
  ): Promise<BountyProcessResult> {
    const { unlocked, record } = await this.config.unlock(bounty.id);

    return {
      bounty,
      unlocked,
      progressUpdated: false,
      unlockRecord: record,
      skipped: !unlocked,
      skipReason: unlocked ? undefined : 'Already unlocked',
    };
  }

  /**
   * Processes an incremental bounty (progress toward target).
   */
  private async processIncrementalBounty(
    bounty: Bounty,
    payload: TriggerPayload
  ): Promise<BountyProcessResult> {
    const increment =
      payload.value ?? ('increment' in bounty ? bounty.increment : 1) ?? 1;

    const { previous, current } = await this.config.incrementProgress(
      bounty.id,
      increment
    );

    const target = this.config.getMaxTarget(bounty);
    const shouldUnlock = current >= target;

    let unlocked = false;
    let unlockRecord;

    if (shouldUnlock) {
      const result = await this.config.unlock(bounty.id);
      unlocked = result.unlocked;
      unlockRecord = result.record;
    }

    return {
      bounty,
      unlocked,
      progressUpdated: true,
      previousProgress: previous,
      currentProgress: current,
      unlockRecord,
      progressRecord: this.config.getProgressRecord(bounty.id),
      skipped: false,
    };
  }

  /**
   * Processes a timed bounty (time-limited progress).
   */
  private async processTimedBounty(
    bounty: TimedBounty,
    trigger: string,
    payload: TriggerPayload
  ): Promise<BountyProcessResult> {
    const now = Date.now();
    const progressRecord = this.config.getProgressRecord(bounty.id);

    // Check if deadline has passed (absolute timestamp constraint)
    if (bounty.deadline && now > bounty.deadline) {
      // Deadline passed, reset progress if any exists
      if (progressRecord) {
        await this.config.resetProgress(bounty.id);
      }

      return {
        bounty,
        unlocked: false,
        progressUpdated: !!progressRecord,
        previousProgress: progressRecord?.current ?? 0,
        currentProgress: 0,
        skipped: true,
        skipReason: 'Deadline passed',
      };
    }

    // Check if this is the start trigger
    if (bounty.startTrigger === trigger) {
      // Reset progress to start fresh timer
      await this.config.resetProgress(bounty.id);
      const { previous, current } = await this.config.incrementProgress(
        bounty.id,
        0
      );

      return {
        bounty,
        unlocked: false,
        progressUpdated: true,
        previousProgress: previous,
        currentProgress: current,
        progressRecord: this.config.getProgressRecord(bounty.id),
        skipped: false,
      };
    }

    // Check if duration-based timer has expired
    if (bounty.timeLimit && progressRecord?.startedAt) {
      const elapsed = now - progressRecord.startedAt;
      if (elapsed > bounty.timeLimit) {
        // Timer expired, reset progress
        await this.config.resetProgress(bounty.id);

        return {
          bounty,
          unlocked: false,
          progressUpdated: true,
          previousProgress: progressRecord.current,
          currentProgress: 0,
          skipped: true,
          skipReason: 'Timer expired',
        };
      }
    }

    // Process like incremental
    const increment = payload.value ?? bounty.increment ?? 1;
    const { previous, current } = await this.config.incrementProgress(
      bounty.id,
      increment
    );

    const target = bounty.target;
    const shouldUnlock = current >= target;

    let unlocked = false;
    let unlockRecord;

    if (shouldUnlock) {
      const result = await this.config.unlock(bounty.id);
      unlocked = result.unlocked;
      unlockRecord = result.record;
    }

    return {
      bounty,
      unlocked,
      progressUpdated: true,
      previousProgress: previous,
      currentProgress: current,
      unlockRecord,
      progressRecord: this.config.getProgressRecord(bounty.id),
      skipped: false,
    };
  }

  /**
   * Processes a streak bounty (consecutive actions).
   */
  private async processStreakBounty(
    bounty: StreakBounty,
    trigger: string,
    payload: TriggerPayload
  ): Promise<BountyProcessResult> {
    const now = Date.now();
    const progressRecord = this.config.getProgressRecord(bounty.id);

    // Check if this is the reset trigger
    if (bounty.resetTrigger === trigger) {
      await this.config.resetProgress(bounty.id);

      return {
        bounty,
        unlocked: false,
        progressUpdated: true,
        previousProgress: progressRecord?.current ?? 0,
        currentProgress: 0,
        progressRecord: undefined,
        skipped: false,
      };
    }

    // Check if streak has expired due to maxInterval
    if (progressRecord?.lastUpdatedAt && bounty.maxInterval) {
      const elapsed = now - progressRecord.lastUpdatedAt;
      if (elapsed > bounty.maxInterval) {
        // Streak broken, reset and start fresh
        await this.config.resetProgress(bounty.id);
      }
    }

    // Increment streak
    const { previous, current } = await this.config.incrementProgress(
      bounty.id,
      1
    );

    const target = bounty.target;
    const shouldUnlock = current >= target;

    let unlocked = false;
    let unlockRecord;

    if (shouldUnlock) {
      const result = await this.config.unlock(bounty.id);
      unlocked = result.unlocked;
      unlockRecord = result.record;
    }

    return {
      bounty,
      unlocked,
      progressUpdated: true,
      previousProgress: previous,
      currentProgress: current,
      unlockRecord,
      progressRecord: this.config.getProgressRecord(bounty.id),
      skipped: false,
    };
  }

  /**
   * Processes a tiered bounty (multiple levels).
   */
  private async processTieredBounty(
    bounty: TieredBounty,
    payload: TriggerPayload
  ): Promise<BountyProcessResult> {
    const increment = payload.value ?? bounty.increment ?? 1;

    const { previous, current } = await this.config.incrementProgress(
      bounty.id,
      increment
    );

    // Check which tiers are newly unlocked
    const tiersUnlocked: string[] = [];
    for (const tier of bounty.tiers) {
      if (previous < tier.target && current >= tier.target) {
        tiersUnlocked.push(tier.id);
      }
    }

    // Unlock main bounty if highest tier reached
    const maxTarget = this.config.getMaxTarget(bounty);
    const shouldUnlock = current >= maxTarget && !this.config.isUnlocked(bounty.id);

    let unlocked = false;
    let unlockRecord;

    if (shouldUnlock) {
      const result = await this.config.unlock(bounty.id);
      unlocked = result.unlocked;
      unlockRecord = result.record;
    }

    return {
      bounty,
      unlocked,
      progressUpdated: true,
      previousProgress: previous,
      currentProgress: current,
      unlockRecord,
      progressRecord: this.config.getProgressRecord(bounty.id),
      tiersUnlocked: tiersUnlocked.length > 0 ? tiersUnlocked : undefined,
      skipped: false,
    };
  }
}
