/**
 * Achievement type definitions for SideQuest.
 *
 * @remarks
 * This module exports all achievement types, type guards, and utilities.
 */
// Base types
export { AchievementType } from './base.js';
// Achievement types
export {} from './trigger.js';
export {} from './incremental.js';
export {} from './timed.js';
export {} from './streak.js';
export {} from './tiered.js';
// Re-import for union type and utilities
import { AchievementType } from './base.js';
// ============================================================
// Type Guards
// ============================================================
/**
 * Type guard to check if an achievement is a specific type.
 */
export function isAchievementType(achievement, type) {
    return achievement.type === type;
}
/**
 * Type guard for trigger achievements.
 */
export function isTriggerAchievement(achievement) {
    return achievement.type === AchievementType.Trigger;
}
/**
 * Type guard for incremental achievements.
 */
export function isIncrementalAchievement(achievement) {
    return achievement.type === AchievementType.Incremental;
}
/**
 * Type guard for timed achievements.
 */
export function isTimedAchievement(achievement) {
    return achievement.type === AchievementType.Timed;
}
/**
 * Type guard for streak achievements.
 */
export function isStreakAchievement(achievement) {
    return achievement.type === AchievementType.Streak;
}
/**
 * Type guard for tiered achievements.
 */
export function isTieredAchievement(achievement) {
    return achievement.type === AchievementType.Tiered;
}
/**
 * Type guard to check if any achievement is secret.
 */
export function isSecretAchievement(achievement) {
    return achievement.secret === true;
}
/**
 * Check if an achievement tracks progress.
 */
export function hasProgress(achievement) {
    return achievement.type !== AchievementType.Trigger;
}
/**
 * Get the maximum target for an achievement.
 * For tiered achievements, returns the highest tier's target.
 */
export function getMaxTarget(achievement) {
    if (achievement.type === AchievementType.Tiered) {
        return Math.max(...achievement.tiers.map((t) => t.target));
    }
    return achievement.target;
}
//# sourceMappingURL=index.js.map