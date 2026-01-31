/**
 * Incremental bounty type definition.
 */

import { BountyType, type BaseBounty } from './base.js';

/**
 * Bounty with progress tracking toward a target.
 *
 * @remarks
 * Tracks cumulative progress. Unlocks when progress reaches or exceeds
 * the target value.
 *
 * @example
 * ```typescript
 * const collector: IncrementalBounty = {
 *   type: BountyType.Incremental,
 *   id: 'item-collector',
 *   name: 'Collector',
 *   description: 'Collect 100 items',
 *   trigger: 'item:collected',
 *   target: 100,
 * };
 * ```
 */
export interface IncrementalBounty extends BaseBounty {
  type: BountyType.Incremental;

  /** Event that increments progress */
  trigger: string;

  /** Target value to reach for unlock */
  target: number;

  /** Amount to increment per event (defaults to 1) */
  increment?: number;
}
