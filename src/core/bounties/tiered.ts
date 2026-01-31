/**
 * Tiered bounty type definition.
 */

import { BountyType, type BaseBounty } from './base.js';

/**
 * Individual tier within a tiered bounty.
 */
export interface BountyTier {
  /** Unique identifier for this tier */
  id: string;

  /** Display name (e.g., "Bronze", "Silver", "Gold") */
  name: string;

  /** Target value to reach this tier */
  target: number;

  /** Points awarded for reaching this tier */
  points?: number;

  /** Optional tier-specific icon */
  icon?: string;
}

/**
 * Bounty with multiple levels/tiers.
 *
 * @remarks
 * Tracks progress through multiple tiers. Each tier unlocks independently
 * when its target is reached. Useful for progressive bounties like
 * "Bronze/Silver/Gold" or "I/II/III" rankings.
 *
 * @example
 * ```typescript
 * const masterCollector: TieredBounty = {
 *   type: BountyType.Tiered,
 *   id: 'master-collector',
 *   name: 'Collector',
 *   description: 'Collect items to rank up',
 *   trigger: 'item:collected',
 *   tiers: [
 *     { id: 'bronze', name: 'Bronze Collector', target: 10, points: 10 },
 *     { id: 'silver', name: 'Silver Collector', target: 50, points: 25 },
 *     { id: 'gold', name: 'Gold Collector', target: 100, points: 50 },
 *   ],
 * };
 * ```
 */
export interface TieredBounty extends BaseBounty {
  type: BountyType.Tiered;

  /** Event that increments progress */
  trigger: string;

  /** Ordered array of tiers (lowest to highest) */
  tiers: BountyTier[];

  /** Amount to increment per event (defaults to 1) */
  increment?: number;
}
