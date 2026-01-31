/**
 * Prerequisite processor for auto-unlocking achievements based on requirements.
 */

import type { Bounty } from '../bounties/index.js';
import type { UnlockRecord } from '../state/index.js';

/**
 * Configuration for the PrerequisiteProcessor.
 */
export interface PrerequisiteProcessorConfig {
  /** Get all registered bounties */
  getAllBounties: () => Bounty[];

  /** Check if a bounty is unlocked */
  isUnlocked: (id: string) => boolean;

  /** Get count of unlocked bounties */
  getUnlockedCount: () => number;

  /** Unlock a bounty (internal, no events) */
  unlock: (id: string) => Promise<{ unlocked: boolean; record: UnlockRecord }>;
}

/**
 * Result of checking prerequisites.
 */
export interface PrerequisiteCheckResult {
  /** Bounty that was auto-unlocked */
  bounty: Bounty;

  /** The unlock record */
  record: UnlockRecord;
}

/**
 * Processes bounty prerequisites and auto-unlocks when requirements are met.
 */
export class PrerequisiteProcessor {
  private config: PrerequisiteProcessorConfig;

  constructor(config: PrerequisiteProcessorConfig) {
    this.config = config;
  }

  /**
   * Checks all bounties and unlocks those whose prerequisites are now met.
   * @returns Array of bounties that were auto-unlocked
   */
  async checkAndUnlock(): Promise<PrerequisiteCheckResult[]> {
    const results: PrerequisiteCheckResult[] = [];
    const unlockedCount = this.config.getUnlockedCount();

    for (const bounty of this.config.getAllBounties()) {
      // Skip if already unlocked
      if (this.config.isUnlocked(bounty.id)) {
        continue;
      }

      // Check if prerequisites are satisfied
      if (this.arePrerequisitesMet(bounty, unlockedCount)) {
        const result = await this.config.unlock(bounty.id);
        if (result.unlocked) {
          results.push({
            bounty,
            record: result.record,
          });
        }
      }
    }

    return results;
  }

  /**
   * Checks if a bounty's prerequisites are met.
   */
  arePrerequisitesMet(bounty: Bounty, unlockedCount?: number): boolean {
    const { requires, requiredUnlockCount, requiredGroup } = bounty;

    // If no prerequisites defined, they're not met via this path
    if (!requires && requiredUnlockCount === undefined) {
      return false;
    }

    // Check specific required bounties
    if (requires && requires.length > 0) {
      for (const requiredId of requires) {
        if (!this.config.isUnlocked(requiredId)) {
          return false;
        }
      }
    }

    // Check required unlock count
    if (requiredUnlockCount !== undefined) {
      let countToCheck = unlockedCount ?? this.config.getUnlockedCount();

      // If requiredGroup is set, count only bounties from that group
      if (requiredGroup) {
        countToCheck = this.getUnlockedCountByGroup(requiredGroup);
      }

      if (countToCheck < requiredUnlockCount) {
        return false;
      }
    }

    return true;
  }

  /**
   * Counts unlocked bounties in a specific group.
   */
  getUnlockedCountByGroup(group: string): number {
    let count = 0;
    for (const bounty of this.config.getAllBounties()) {
      if (
        bounty.group === group &&
        this.config.isUnlocked(bounty.id)
      ) {
        count++;
      }
    }
    return count;
  }
}
