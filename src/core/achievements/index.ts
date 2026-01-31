/**
 * Achievement type definitions for SideQuest.
 *
 * @remarks
 * This module exports all achievement types, type guards, and utilities.
 */

// Base types
export { AchievementType, type BaseAchievement } from './base.js';

// Achievement types
export { type TriggerAchievement } from './trigger.js';
export { type IncrementalAchievement } from './incremental.js';
export { type TimedAchievement } from './timed.js';
export { type StreakAchievement } from './streak.js';
export { type TieredAchievement, type AchievementTier } from './tiered.js';

// Re-import for union type and utilities
import { AchievementType } from './base.js';
import type { TriggerAchievement } from './trigger.js';
import type { IncrementalAchievement } from './incremental.js';
import type { TimedAchievement } from './timed.js';
import type { StreakAchievement } from './streak.js';
import type { TieredAchievement } from './tiered.js';

// ============================================================
// Union Type
// ============================================================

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
export type Achievement =
  | TriggerAchievement
  | IncrementalAchievement
  | TimedAchievement
  | StreakAchievement
  | TieredAchievement;

// ============================================================
// Type Guards
// ============================================================

/**
 * Type guard to check if an achievement is a specific type.
 */
export function isAchievementType<T extends AchievementType>(
  achievement: Achievement,
  type: T
): achievement is Extract<Achievement, { type: T }> {
  return achievement.type === type;
}

/**
 * Type guard for trigger achievements.
 */
export function isTriggerAchievement(
  achievement: Achievement
): achievement is TriggerAchievement {
  return achievement.type === AchievementType.Trigger;
}

/**
 * Type guard for incremental achievements.
 */
export function isIncrementalAchievement(
  achievement: Achievement
): achievement is IncrementalAchievement {
  return achievement.type === AchievementType.Incremental;
}

/**
 * Type guard for timed achievements.
 */
export function isTimedAchievement(
  achievement: Achievement
): achievement is TimedAchievement {
  return achievement.type === AchievementType.Timed;
}

/**
 * Type guard for streak achievements.
 */
export function isStreakAchievement(
  achievement: Achievement
): achievement is StreakAchievement {
  return achievement.type === AchievementType.Streak;
}

/**
 * Type guard for tiered achievements.
 */
export function isTieredAchievement(
  achievement: Achievement
): achievement is TieredAchievement {
  return achievement.type === AchievementType.Tiered;
}

/**
 * Type guard to check if any achievement is secret.
 */
export function isSecretAchievement(achievement: Achievement): boolean {
  return achievement.secret === true;
}

// ============================================================
// Utility Types
// ============================================================

/**
 * Extract achievement type by its discriminator value.
 */
export type AchievementOfType<T extends AchievementType> = Extract<
  Achievement,
  { type: T }
>;

/**
 * Achievements that track progress (have a target).
 */
export type ProgressAchievement =
  | IncrementalAchievement
  | TimedAchievement
  | StreakAchievement
  | TieredAchievement;

/**
 * Check if an achievement tracks progress.
 */
export function hasProgress(
  achievement: Achievement
): achievement is ProgressAchievement {
  return achievement.type !== AchievementType.Trigger;
}

/**
 * Get the maximum target for an achievement.
 * For tiered achievements, returns the highest tier's target.
 */
export function getMaxTarget(achievement: ProgressAchievement): number {
  if (achievement.type === AchievementType.Tiered) {
    return Math.max(...achievement.tiers.map((t) => t.target));
  }
  return achievement.target;
}
