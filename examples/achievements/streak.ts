/**
 * Example Streak Achievement Definitions
 *
 * Streak achievements require consecutive actions without breaking the chain.
 * Streaks reset if the chain is broken (by time or reset trigger).
 */

import { AchievementType, type StreakAchievement } from '../../src/index.js';

// Time constants for readability
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Daily engagement streaks
 */
export const dailyWarrior: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'daily-warrior',
  name: 'Daily Warrior',
  description: 'Log in 7 days in a row',
  trigger: 'daily:login',
  target: 7,
  maxInterval: 48 * HOUR, // 48-hour grace period
  points: 50,
  icon: 'calendar-check',
};

export const dedicatedUser: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'dedicated-user',
  name: 'Dedicated',
  description: 'Log in 30 days in a row',
  trigger: 'daily:login',
  target: 30,
  maxInterval: 48 * HOUR,
  points: 200,
  icon: 'award',
};

export const legendaryCommitment: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'legendary-commitment',
  name: 'Legendary Commitment',
  description: 'Log in 100 days in a row',
  trigger: 'daily:login',
  target: 100,
  maxInterval: 48 * HOUR,
  points: 500,
  icon: 'trophy',
};

/**
 * Activity streaks
 */
export const workoutStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'workout-streak',
  name: 'Fitness Fanatic',
  description: 'Work out 14 days in a row',
  trigger: 'workout:complete',
  target: 14,
  maxInterval: 36 * HOUR,
  points: 100,
  icon: 'dumbbell',
};

export const learningStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'learning-streak',
  name: 'Knowledge Seeker',
  description: 'Complete a lesson 10 days in a row',
  trigger: 'lesson:complete',
  target: 10,
  maxInterval: 48 * HOUR,
  points: 75,
  icon: 'book-open',
};

/**
 * Performance streaks (reset on failure)
 */
export const winStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'win-streak',
  name: 'On Fire',
  description: 'Win 5 games in a row',
  trigger: 'game:win',
  target: 5,
  resetTrigger: 'game:lose',
  points: 75,
  icon: 'flame',
};

export const perfectStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'perfect-streak',
  name: 'Perfectionist',
  description: 'Get 10 perfect scores in a row',
  trigger: 'score:perfect',
  target: 10,
  resetTrigger: 'score:imperfect',
  points: 150,
  icon: 'target',
};

export const noErrorStreak: StreakAchievement = {
  type: AchievementType.Streak,
  id: 'no-error-streak',
  name: 'Flawless',
  description: 'Complete 20 tasks without errors',
  trigger: 'task:success',
  target: 20,
  resetTrigger: 'task:error',
  points: 100,
  icon: 'shield-check',
};

/**
 * All streak achievements for easy import
 */
export const streakAchievements: StreakAchievement[] = [
  dailyWarrior,
  dedicatedUser,
  legendaryCommitment,
  workoutStreak,
  learningStreak,
  winStreak,
  perfectStreak,
  noErrorStreak,
];
