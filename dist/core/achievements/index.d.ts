/**
 * Achievement type definitions for SideQuest.
 *
 * @remarks
 * This module exports all achievement types, type guards, and utilities.
 */
export { AchievementType, type BaseAchievement } from './base.js';
export { type TriggerAchievement } from './trigger.js';
export { type IncrementalAchievement } from './incremental.js';
export { type TimedAchievement } from './timed.js';
export { type StreakAchievement } from './streak.js';
export { type TieredAchievement, type AchievementTier } from './tiered.js';
import { AchievementType } from './base.js';
import type { TriggerAchievement } from './trigger.js';
import type { IncrementalAchievement } from './incremental.js';
import type { TimedAchievement } from './timed.js';
import type { StreakAchievement } from './streak.js';
import type { TieredAchievement } from './tiered.js';
/**
 * Union of all achievement types.
 *
 * @remarks
 * Use this type when accepting any achievement definition.
 * TypeScript will narrow the type based on the `type` discriminator.
 *
 * @example
 * ```typescript
 * function processAchievement(achievement: Achievement) {
 *   switch (achievement.type) {
 *     case AchievementType.Trigger:
 *       console.log(`Trigger: ${achievement.trigger}`);
 *       break;
 *     case AchievementType.Tiered:
 *       console.log(`Tiers: ${achievement.tiers.length}`);
 *       break;
 *     // TypeScript ensures all cases are handled
 *   }
 * }
 * ```
 */
export type Achievement = TriggerAchievement | IncrementalAchievement | TimedAchievement | StreakAchievement | TieredAchievement;
/**
 * Type guard to check if an achievement is a specific type.
 */
export declare function isAchievementType<T extends AchievementType>(achievement: Achievement, type: T): achievement is Extract<Achievement, {
    type: T;
}>;
/**
 * Type guard for trigger achievements.
 */
export declare function isTriggerAchievement(achievement: Achievement): achievement is TriggerAchievement;
/**
 * Type guard for incremental achievements.
 */
export declare function isIncrementalAchievement(achievement: Achievement): achievement is IncrementalAchievement;
/**
 * Type guard for timed achievements.
 */
export declare function isTimedAchievement(achievement: Achievement): achievement is TimedAchievement;
/**
 * Type guard for streak achievements.
 */
export declare function isStreakAchievement(achievement: Achievement): achievement is StreakAchievement;
/**
 * Type guard for tiered achievements.
 */
export declare function isTieredAchievement(achievement: Achievement): achievement is TieredAchievement;
/**
 * Type guard to check if any achievement is secret.
 */
export declare function isSecretAchievement(achievement: Achievement): boolean;
/**
 * Extract achievement type by its discriminator value.
 */
export type AchievementOfType<T extends AchievementType> = Extract<Achievement, {
    type: T;
}>;
/**
 * Achievements that track progress (have a target).
 */
export type ProgressAchievement = IncrementalAchievement | TimedAchievement | StreakAchievement | TieredAchievement;
/**
 * Check if an achievement tracks progress.
 */
export declare function hasProgress(achievement: Achievement): achievement is ProgressAchievement;
/**
 * Get the maximum target for an achievement.
 * For tiered achievements, returns the highest tier's target.
 */
export declare function getMaxTarget(achievement: ProgressAchievement): number;
//# sourceMappingURL=index.d.ts.map