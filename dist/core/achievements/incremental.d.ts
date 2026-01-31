/**
 * Incremental achievement type definition.
 */
import { AchievementType, type BaseAchievement } from './base.js';
/**
 * Achievement with progress tracking toward a target.
 *
 * @remarks
 * Tracks cumulative progress. Unlocks when progress reaches or exceeds
 * the target value.
 *
 * @example
 * ```typescript
 * const collector: IncrementalAchievement = {
 *   type: AchievementType.Incremental,
 *   id: 'item-collector',
 *   name: 'Collector',
 *   description: 'Collect 100 items',
 *   trigger: 'item:collected',
 *   target: 100,
 * };
 * ```
 */
export interface IncrementalAchievement extends BaseAchievement {
    type: AchievementType.Incremental;
    /** Event that increments progress */
    trigger: string;
    /** Target value to reach for unlock */
    target: number;
    /** Amount to increment per event (defaults to 1) */
    increment?: number;
}
//# sourceMappingURL=incremental.d.ts.map