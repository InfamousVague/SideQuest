/**
 * Example Incremental Achievement Definitions
 *
 * Incremental achievements track cumulative progress toward a goal.
 * Progress never resets - it accumulates over time.
 */

import {
  AchievementType,
  type IncrementalAchievement,
} from '../../src/index.js';

/**
 * Collection achievements
 */
export const itemCollector: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'item-collector',
  name: 'Collector',
  description: 'Collect 100 items',
  trigger: 'item:collected',
  target: 100,
  points: 50,
  icon: 'box',
};

export const coinHoarder: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'coin-hoarder',
  name: 'Coin Hoarder',
  description: 'Earn 10,000 coins',
  trigger: 'coins:earned',
  target: 10000,
  points: 100,
  icon: 'coins',
};

/**
 * Activity achievements
 */
export const socialButterfly: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'social-butterfly',
  name: 'Social Butterfly',
  description: 'Make 50 friends',
  trigger: 'friend:added',
  target: 50,
  points: 75,
  icon: 'users',
};

export const prolificWriter: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'prolific-writer',
  name: 'Prolific Writer',
  description: 'Write 25 posts',
  trigger: 'post:created',
  target: 25,
  points: 50,
  icon: 'pencil',
};

export const helpfulReviewer: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'helpful-reviewer',
  name: 'Helpful Reviewer',
  description: 'Write 10 reviews',
  trigger: 'review:submitted',
  target: 10,
  points: 40,
  icon: 'star',
};

/**
 * Gameplay achievements
 */
export const enemySlayer: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'enemy-slayer',
  name: 'Enemy Slayer',
  description: 'Defeat 500 enemies',
  trigger: 'enemy:defeated',
  target: 500,
  points: 100,
  icon: 'sword',
};

export const questCompleter: IncrementalAchievement = {
  type: AchievementType.Incremental,
  id: 'quest-completer',
  name: 'Quest Completer',
  description: 'Complete 20 quests',
  trigger: 'quest:complete',
  target: 20,
  points: 75,
  icon: 'scroll',
};

/**
 * All incremental achievements for easy import
 */
export const incrementalAchievements: IncrementalAchievement[] = [
  itemCollector,
  coinHoarder,
  socialButterfly,
  prolificWriter,
  helpfulReviewer,
  enemySlayer,
  questCompleter,
];
