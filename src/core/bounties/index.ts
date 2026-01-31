/**
 * Bounty type definitions for SideQuest.
 *
 * @remarks
 * This module exports all bounty types, type guards, and utilities.
 */

// Base types
export { BountyType, type BaseBounty } from './base.js';

// Bounty types
export { type TriggerBounty } from './trigger.js';
export { type IncrementalBounty } from './incremental.js';
export { type TimedBounty } from './timed.js';
export { type StreakBounty } from './streak.js';
export { type TieredBounty, type BountyTier } from './tiered.js';

// Re-import for union type and utilities
import { BountyType } from './base.js';
import type { TriggerBounty } from './trigger.js';
import type { IncrementalBounty } from './incremental.js';
import type { TimedBounty } from './timed.js';
import type { StreakBounty } from './streak.js';
import type { TieredBounty } from './tiered.js';

// ============================================================
// Union Type
// ============================================================

/**
 * Union of all bounty types.
 *
 * @remarks
 * Use this type when accepting any bounty definition.
 * TypeScript will narrow the type based on the `type` discriminator.
 *
 * @example
 * ```typescript
 * function processBounty(bounty: Bounty) {
 *   switch (bounty.type) {
 *     case BountyType.Trigger:
 *       console.log(`Trigger: ${bounty.trigger}`);
 *       break;
 *     case BountyType.Tiered:
 *       console.log(`Tiers: ${bounty.tiers.length}`);
 *       break;
 *     // TypeScript ensures all cases are handled
 *   }
 * }
 * ```
 */
export type Bounty =
  | TriggerBounty
  | IncrementalBounty
  | TimedBounty
  | StreakBounty
  | TieredBounty;

// ============================================================
// Type Guards
// ============================================================

/**
 * Type guard to check if a bounty is a specific type.
 */
export function isBountyType<T extends BountyType>(
  bounty: Bounty,
  type: T
): bounty is Extract<Bounty, { type: T }> {
  return bounty.type === type;
}

/**
 * Type guard for trigger bounties.
 */
export function isTriggerBounty(
  bounty: Bounty
): bounty is TriggerBounty {
  return bounty.type === BountyType.Trigger;
}

/**
 * Type guard for incremental bounties.
 */
export function isIncrementalBounty(
  bounty: Bounty
): bounty is IncrementalBounty {
  return bounty.type === BountyType.Incremental;
}

/**
 * Type guard for timed bounties.
 */
export function isTimedBounty(
  bounty: Bounty
): bounty is TimedBounty {
  return bounty.type === BountyType.Timed;
}

/**
 * Type guard for streak bounties.
 */
export function isStreakBounty(
  bounty: Bounty
): bounty is StreakBounty {
  return bounty.type === BountyType.Streak;
}

/**
 * Type guard for tiered bounties.
 */
export function isTieredBounty(
  bounty: Bounty
): bounty is TieredBounty {
  return bounty.type === BountyType.Tiered;
}

/**
 * Type guard to check if any bounty is secret.
 */
export function isSecretBounty(bounty: Bounty): boolean {
  return bounty.secret === true;
}

// ============================================================
// Utility Types
// ============================================================

/**
 * Extract bounty type by its discriminator value.
 */
export type BountyOfType<T extends BountyType> = Extract<
  Bounty,
  { type: T }
>;

/**
 * Bounties that track progress (have a target).
 */
export type ProgressBounty =
  | IncrementalBounty
  | TimedBounty
  | StreakBounty
  | TieredBounty;

/**
 * Check if a bounty tracks progress.
 */
export function hasProgress(
  bounty: Bounty
): bounty is ProgressBounty {
  return bounty.type !== BountyType.Trigger;
}

/**
 * Get the maximum target for a bounty.
 * For tiered bounties, returns the highest tier's target.
 */
export function getMaxTarget(bounty: ProgressBounty): number {
  if (bounty.type === BountyType.Tiered) {
    return Math.max(...bounty.tiers.map((t) => t.target));
  }
  return bounty.target;
}
