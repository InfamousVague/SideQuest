/**
 * Base bounty properties shared by all bounty types.
 */

import type { ResetConfig } from '../types.js';

/**
 * Discriminator values for bounty types.
 */
export enum BountyType {
  Trigger = 'trigger',
  Incremental = 'incremental',
  Timed = 'timed',
  Streak = 'streak',
  Tiered = 'tiered',
}

/**
 * Common properties shared by all bounty types.
 */
export interface BaseBounty {
  /** Unique identifier for the bounty */
  id: string;

  /** Display name shown to users */
  name: string;

  /** Description of how to earn the bounty */
  description: string;

  /** Optional icon identifier or URL */
  icon?: string;

  /** Points awarded when unlocked */
  points?: number;

  /**
   * Whether this bounty is hidden until unlocked.
   * Secret bounties show `secretName` and `secretDescription` before unlock.
   */
  secret?: boolean;

  /** Name shown for secret bounties before unlock */
  secretName?: string;

  /** Description shown for secret bounties before unlock */
  secretDescription?: string;

  /** Custom metadata for application-specific data */
  metadata?: Record<string, unknown>;

  /**
   * Optional group/category for organizing bounties.
   * Used with `requiredGroup` to count unlocks from specific categories.
   */
  group?: string;

  /**
   * Bounty IDs that must be unlocked before this bounty can unlock.
   * When all required bounties are unlocked, this bounty auto-unlocks.
   */
  requires?: string[];

  /**
   * Number of bounties that must be unlocked before this can unlock.
   * Useful for "bounty hunter" style meta-bounties.
   * If both `requires` and `requiredUnlockCount` are set, both conditions must be met.
   */
  requiredUnlockCount?: number;

  /**
   * When set with `requiredUnlockCount`, only counts bounties from this group.
   * Example: `requiredUnlockCount: 10, requiredGroup: 'trading'` means
   * "unlock 10 bounties from the trading group".
   */
  requiredGroup?: string;

  /**
   * Optional reset configuration for recurring bounties.
   * When configured, the bounty can be unlocked again after the reset period.
   */
  reset?: ResetConfig;
}
