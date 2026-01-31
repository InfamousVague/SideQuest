/**
 * Example Trigger Achievement Definitions
 *
 * Trigger achievements unlock when a single event occurs.
 * They're ideal for one-time milestones and discoveries.
 */

import { AchievementType, type TriggerAchievement } from '../../src/index.js';

/**
 * First-time user actions
 */
export const firstLogin: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'first-login',
  name: 'Welcome!',
  description: 'Log in for the first time',
  trigger: 'user:login',
  points: 10,
  icon: 'door-open',
};

export const profileComplete: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'profile-complete',
  name: 'Looking Good',
  description: 'Complete your profile',
  trigger: 'profile:complete',
  points: 25,
  icon: 'user-check',
};

export const firstPurchase: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'first-purchase',
  name: 'First Steps',
  description: 'Make your first purchase',
  trigger: 'purchase:complete',
  points: 50,
  icon: 'shopping-cart',
};

/**
 * Discovery achievements (often secret)
 */
export const easterEgg: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'easter-egg',
  name: 'Easter Egg Hunter',
  description: 'Found the hidden easter egg',
  trigger: 'easter-egg:found',
  points: 100,
  secret: true,
  secretName: '???',
  secretDescription: 'Some secrets are meant to be found...',
  icon: 'egg',
};

export const konami: TriggerAchievement = {
  type: AchievementType.Trigger,
  id: 'konami-code',
  name: 'Classic Gamer',
  description: 'Enter the Konami code',
  trigger: 'konami:entered',
  points: 50,
  secret: true,
  secretName: '↑↑↓↓←→←→BA',
  secretDescription: 'A classic never dies',
  icon: 'gamepad',
};

/**
 * All trigger achievements for easy import
 */
export const triggerAchievements: TriggerAchievement[] = [
  firstLogin,
  profileComplete,
  firstPurchase,
  easterEgg,
  konami,
];
