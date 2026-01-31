/**
 * Trigger processing type definitions.
 */

import type { Bounty } from '../bounties/index.js';
import type { UnlockRecord, ProgressRecord } from '../state/index.js';

/**
 * Payload passed when emitting a trigger.
 */
export interface TriggerPayload {
  /** Custom value/amount for incremental progress (default: uses bounty.increment or 1) */
  value?: number;

  /** Additional metadata */
  [key: string]: unknown;
}

/**
 * Result of processing a single bounty.
 */
export interface BountyProcessResult {
  /** The bounty that was processed */
  bounty: Bounty;

  /** Whether the bounty was newly unlocked */
  unlocked: boolean;

  /** Whether progress was updated */
  progressUpdated: boolean;

  /** Previous progress value (if applicable) */
  previousProgress?: number;

  /** Current progress value (if applicable) */
  currentProgress?: number;

  /** Unlock record if unlocked */
  unlockRecord?: UnlockRecord;

  /** Progress record if updated */
  progressRecord?: ProgressRecord;

  /** For tiered bounties: which tiers were newly unlocked */
  tiersUnlocked?: string[];

  /** Whether the bounty was skipped (already unlocked, etc.) */
  skipped: boolean;

  /** Reason for skipping, if applicable */
  skipReason?: string;
}

/**
 * Result of processing a trigger.
 */
export interface TriggerResult {
  /** The trigger that was processed */
  trigger: string;

  /** Number of bounties processed */
  processed: number;

  /** Number of bounties unlocked */
  unlocked: number;

  /** Number of bounties with progress updates */
  progressUpdated: number;

  /** Detailed results for each bounty */
  bounties: BountyProcessResult[];
}

/**
 * Configuration for the trigger processor.
 */
export interface TriggerProcessorConfig {
  /** Function to get bounty by ID */
  getBounty: (id: string) => Bounty | undefined;

  /** Function to get all bounties */
  getAllBounties: () => Bounty[];

  /** Function to check if bounty is unlocked */
  isUnlocked: (id: string) => boolean;

  /** Function to unlock a bounty */
  unlock: (id: string) => Promise<{ unlocked: boolean; record: UnlockRecord }>;

  /** Function to get progress */
  getProgress: (id: string) => number;

  /** Function to get progress record */
  getProgressRecord: (id: string) => ProgressRecord | undefined;

  /** Function to increment progress */
  incrementProgress: (
    id: string,
    amount: number
  ) => Promise<{ previous: number; current: number }>;

  /** Function to reset progress */
  resetProgress: (id: string) => Promise<boolean>;

  /** Function to get max target for progress bounties */
  getMaxTarget: (bounty: Bounty) => number;

  /** Function to check if bounty has progress */
  hasProgress: (bounty: Bounty) => boolean;
}
