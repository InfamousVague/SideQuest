/**
 * Timed bounty type definition.
 */

import { BountyType, type BaseBounty } from './base.js';

/**
 * Bounty that must be completed within a time limit or before a deadline.
 *
 * @remarks
 * Extends incremental bounties with time constraints. Supports two modes:
 *
 * **Duration mode (`timeLimit`)**: The timer starts on `startTrigger` (or the
 * first progress event if not specified) and the target must be reached before
 * `timeLimit` expires.
 *
 * **Deadline mode (`deadline`)**: The target must be reached before the specified
 * absolute timestamp (e.g., end of an event, end of day).
 *
 * Both constraints can be combined - the bounty fails if either expires.
 *
 * @example
 * ```typescript
 * // Duration-based: Complete within 5 minutes of starting
 * const speedRunner: TimedBounty = {
 *   type: BountyType.Timed,
 *   id: 'speed-runner',
 *   name: 'Speed Runner',
 *   description: 'Complete 10 levels in under 5 minutes',
 *   trigger: 'level:complete',
 *   target: 10,
 *   timeLimit: 300000, // 5 minutes
 *   startTrigger: 'session:start',
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Deadline-based: Complete before a specific date
 * const eventBounty: TimedBounty = {
 *   type: BountyType.Timed,
 *   id: 'holiday-event',
 *   name: 'Holiday Spirit',
 *   description: 'Collect 100 snowflakes before the event ends',
 *   trigger: 'snowflake:collect',
 *   target: 100,
 *   deadline: new Date('2024-12-31T23:59:59').getTime(),
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Combined: Complete within 10 minutes AND before midnight
 * const timedEventChallenge: TimedBounty = {
 *   type: BountyType.Timed,
 *   id: 'daily-challenge',
 *   name: 'Daily Speed Challenge',
 *   description: 'Complete 5 puzzles in 10 minutes before daily reset',
 *   trigger: 'puzzle:complete',
 *   target: 5,
 *   timeLimit: 600000, // 10 minutes
 *   deadline: getMidnightTimestamp(), // Must also be before midnight
 * };
 * ```
 */
export interface TimedBounty extends BaseBounty {
  type: BountyType.Timed;

  /** Event that increments progress */
  trigger: string;

  /** Target value to reach for unlock */
  target: number;

  /**
   * Time limit in milliseconds (duration-based constraint).
   * Timer starts on `startTrigger` or first progress event.
   * At least one of `timeLimit` or `deadline` must be specified.
   */
  timeLimit?: number;

  /**
   * Absolute timestamp (in milliseconds since epoch) by which the
   * bounty must be completed (deadline-based constraint).
   * Use `Date.getTime()` or `Date.now()` to get timestamp values.
   * At least one of `timeLimit` or `deadline` must be specified.
   */
  deadline?: number;

  /** Event that starts the timer (defaults to first trigger event) */
  startTrigger?: string;

  /** Amount to increment per event (defaults to 1) */
  increment?: number;
}
