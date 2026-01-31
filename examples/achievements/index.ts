/**
 * Achievement Definitions Index
 *
 * This file exports all achievement definitions organized by type.
 * Import individual achievements, arrays by type, or all achievements at once.
 */

import type { Achievement } from '../../src/index.js';

// Re-export individual achievements
export * from './trigger.js';
export * from './incremental.js';
export * from './timed.js';
export * from './streak.js';
export * from './tiered.js';

// Import arrays for combined export
import { triggerAchievements } from './trigger.js';
import { incrementalAchievements } from './incremental.js';
import { timedAchievements } from './timed.js';
import { streakAchievements } from './streak.js';
import { tieredAchievements } from './tiered.js';

/**
 * All achievements combined into a single array.
 * Use this for quick setup or when you want everything.
 */
export const allAchievements: Achievement[] = [
  ...triggerAchievements,
  ...incrementalAchievements,
  ...timedAchievements,
  ...streakAchievements,
  ...tieredAchievements,
];

/**
 * Achievement counts by type (useful for debugging/logging)
 */
export const achievementCounts = {
  trigger: triggerAchievements.length,
  incremental: incrementalAchievements.length,
  timed: timedAchievements.length,
  streak: streakAchievements.length,
  tiered: tieredAchievements.length,
  total: 0, // Computed below
};
achievementCounts.total =
  achievementCounts.trigger +
  achievementCounts.incremental +
  achievementCounts.timed +
  achievementCounts.streak +
  achievementCounts.tiered;
