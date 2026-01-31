/**
 * Example Timed Achievement Definitions
 *
 * Timed achievements must be completed within a time limit.
 * If time expires before reaching the target, progress resets.
 */

import { AchievementType, type TimedAchievement } from '../../src/index.js';

// Time constants for readability
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/**
 * Speed run achievements
 */
export const speedRunner: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'speed-runner',
  name: 'Speed Runner',
  description: 'Complete 10 levels in under 5 minutes',
  trigger: 'level:complete',
  target: 10,
  timeLimit: 5 * MINUTE,
  startTrigger: 'speedrun:start',
  points: 150,
  icon: 'bolt',
};

export const blitzMode: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'blitz-mode',
  name: 'Blitz Mode',
  description: 'Score 1000 points in 60 seconds',
  trigger: 'points:scored',
  target: 1000,
  timeLimit: 60 * SECOND,
  startTrigger: 'blitz:start',
  points: 100,
  icon: 'zap',
};

/**
 * Quick action achievements
 */
export const quickDraw: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'quick-draw',
  name: 'Quick Draw',
  description: 'Make 5 trades in 30 seconds',
  trigger: 'trade:executed',
  target: 5,
  timeLimit: 30 * SECOND,
  points: 75,
  icon: 'refresh-cw',
};

export const socialSprint: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'social-sprint',
  name: 'Social Sprint',
  description: 'Send 10 messages in 2 minutes',
  trigger: 'message:sent',
  target: 10,
  timeLimit: 2 * MINUTE,
  points: 50,
  icon: 'message-circle',
};

/**
 * Session-based achievements
 */
export const morningRoutine: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'morning-routine',
  name: 'Morning Routine',
  description: 'Complete 3 tasks within 1 hour of logging in',
  trigger: 'task:complete',
  target: 3,
  timeLimit: 1 * HOUR,
  startTrigger: 'user:login',
  points: 50,
  icon: 'sunrise',
};

export const productiveSession: TimedAchievement = {
  type: AchievementType.Timed,
  id: 'productive-session',
  name: 'Productive Session',
  description: 'Complete 5 items in a 30-minute focus session',
  trigger: 'item:complete',
  target: 5,
  timeLimit: 30 * MINUTE,
  startTrigger: 'focus:start',
  points: 75,
  icon: 'clock',
};

/**
 * All timed achievements for easy import
 */
export const timedAchievements: TimedAchievement[] = [
  speedRunner,
  blitzMode,
  quickDraw,
  socialSprint,
  morningRoutine,
  productiveSession,
];
