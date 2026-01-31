/**
 * Example Tiered Achievement Definitions
 *
 * Tiered achievements have multiple levels that unlock progressively.
 * Great for Bronze/Silver/Gold or I/II/III ranking systems.
 */

import { AchievementType, type TieredAchievement } from '../../src/index.js';

/**
 * Collection tiers
 */
export const collectorRanks: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'collector-ranks',
  name: 'Collector',
  description: 'Collect items to rank up',
  trigger: 'item:collected',
  icon: 'box',
  tiers: [
    {
      id: 'bronze',
      name: 'Bronze Collector',
      target: 10,
      points: 10,
      icon: 'medal-bronze',
    },
    {
      id: 'silver',
      name: 'Silver Collector',
      target: 50,
      points: 25,
      icon: 'medal-silver',
    },
    {
      id: 'gold',
      name: 'Gold Collector',
      target: 100,
      points: 50,
      icon: 'medal-gold',
    },
    {
      id: 'platinum',
      name: 'Platinum Collector',
      target: 500,
      points: 100,
      icon: 'medal-platinum',
    },
  ],
};

/**
 * Combat/gameplay tiers
 */
export const warriorRanks: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'warrior-ranks',
  name: 'Warrior',
  description: 'Defeat enemies to rank up',
  trigger: 'enemy:defeated',
  icon: 'sword',
  tiers: [
    { id: 'i', name: 'Warrior I', target: 10, points: 10 },
    { id: 'ii', name: 'Warrior II', target: 50, points: 25 },
    { id: 'iii', name: 'Warrior III', target: 100, points: 50 },
    { id: 'iv', name: 'Warrior IV', target: 250, points: 75 },
    { id: 'v', name: 'Warrior V', target: 500, points: 100 },
  ],
};

export const explorerRanks: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'explorer-ranks',
  name: 'Explorer',
  description: 'Discover new locations',
  trigger: 'location:discovered',
  icon: 'compass',
  tiers: [
    { id: 'novice', name: 'Novice Explorer', target: 5, points: 15 },
    { id: 'adept', name: 'Adept Explorer', target: 15, points: 30 },
    { id: 'expert', name: 'Expert Explorer', target: 30, points: 60 },
    { id: 'master', name: 'Master Explorer', target: 50, points: 100 },
  ],
};

/**
 * Social tiers
 */
export const influencerRanks: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'influencer-ranks',
  name: 'Influencer',
  description: 'Gain followers to rank up',
  trigger: 'follower:gained',
  icon: 'users',
  tiers: [
    { id: 'starter', name: 'Rising Star', target: 10, points: 10 },
    { id: 'micro', name: 'Micro Influencer', target: 100, points: 50 },
    { id: 'mid', name: 'Influencer', target: 1000, points: 100 },
    { id: 'macro', name: 'Macro Influencer', target: 10000, points: 250 },
    { id: 'mega', name: 'Mega Influencer', target: 100000, points: 500 },
  ],
};

export const helperRanks: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'helper-ranks',
  name: 'Helper',
  description: 'Help others in the community',
  trigger: 'answer:accepted',
  icon: 'helping-hand',
  tiers: [
    { id: 'helper', name: 'Helper', target: 5, points: 15 },
    { id: 'contributor', name: 'Contributor', target: 25, points: 40 },
    { id: 'expert', name: 'Expert', target: 100, points: 100 },
    { id: 'guru', name: 'Guru', target: 500, points: 250 },
  ],
};

/**
 * Star rating system
 */
export const reviewerStars: TieredAchievement = {
  type: AchievementType.Tiered,
  id: 'reviewer-stars',
  name: 'Reviewer',
  description: 'Write reviews to earn stars',
  trigger: 'review:submitted',
  icon: 'star',
  tiers: [
    { id: '1-star', name: '1-Star Reviewer', target: 1, icon: 'star-1' },
    { id: '2-star', name: '2-Star Reviewer', target: 5, icon: 'star-2' },
    { id: '3-star', name: '3-Star Reviewer', target: 15, icon: 'star-3' },
    { id: '4-star', name: '4-Star Reviewer', target: 30, icon: 'star-4' },
    { id: '5-star', name: '5-Star Reviewer', target: 50, icon: 'star-5' },
  ],
};

/**
 * All tiered achievements for easy import
 */
export const tieredAchievements: TieredAchievement[] = [
  collectorRanks,
  warriorRanks,
  explorerRanks,
  influencerRanks,
  helperRanks,
  reviewerStars,
];
