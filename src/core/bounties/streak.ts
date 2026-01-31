/**
 * Streak bounty type definition.
 */

import { BountyType, type BaseBounty } from './base.js';

/**
 * Bounty requiring consecutive actions without interruption.
 *
 * @remarks
 * Tracks a streak of consecutive trigger events. The streak resets if
 * `resetTrigger` fires or if more than `maxInterval` passes between events.
 *
 * @example
 * ```typescript
 * const dailyStreak: StreakBounty = {
 *   type: BountyType.Streak,
 *   id: 'daily-warrior',
 *   name: 'Daily Warrior',
 *   description: 'Log in 7 days in a row',
 *   trigger: 'daily:login',
 *   target: 7,
 *   maxInterval: 86400000 * 2, // 48 hours grace period
 * };
 * ```
 */
export interface StreakBounty extends BaseBounty {
  type: BountyType.Streak;

  /** Event that increments the streak */
  trigger: string;

  /** Streak length required for unlock */
  target: number;

  /** Event that resets the streak to zero */
  resetTrigger?: string;

  /** Maximum time between events before streak resets (in ms) */
  maxInterval?: number;
}
