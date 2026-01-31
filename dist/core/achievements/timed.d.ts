/**
 * Timed achievement type definition.
 */
import { AchievementType, type BaseAchievement } from './base.js';
/**
 * Achievement that must be completed within a time limit.
 *
 * @remarks
 * Extends incremental achievements with time constraints. The timer
 * starts on `startTrigger` (or the first progress event if not specified)
 * and the target must be reached before `timeLimit` expires.
 *
 * @example
 * ```typescript
 * const speedRunner: TimedAchievement = {
 *   type: AchievementType.Timed,
 *   id: 'speed-runner',
 *   name: 'Speed Runner',
 *   description: 'Complete 10 levels in under 5 minutes',
 *   trigger: 'level:complete',
 *   target: 10,
 *   timeLimit: 300000, // 5 minutes
 *   startTrigger: 'game:start',
 * };
 * ```
 */
export interface TimedAchievement extends BaseAchievement {
    type: AchievementType.Timed;
    /** Event that increments progress */
    trigger: string;
    /** Target value to reach for unlock */
    target: number;
    /** Time limit in milliseconds */
    timeLimit: number;
    /** Event that starts the timer (defaults to first trigger event) */
    startTrigger?: string;
    /** Amount to increment per event (defaults to 1) */
    increment?: number;
}
//# sourceMappingURL=timed.d.ts.map