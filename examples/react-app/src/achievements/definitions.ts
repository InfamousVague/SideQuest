import { type Achievement, AchievementType } from 'sidequest';

/**
 * Example achievement definitions showcasing all SideQuest features.
 */
export const achievements: Achievement[] = [
  // ============================================================
  // Trigger Achievements (instant unlock)
  // ============================================================
  {
    type: AchievementType.Trigger,
    id: 'welcome',
    name: 'Welcome!',
    description: 'Open the app for the first time',
    trigger: 'app:open',
    icon: 'hand-wave',
    points: 10,
    group: 'basics',
  },
  {
    type: AchievementType.Trigger,
    id: 'first-click',
    name: 'Click Master',
    description: 'Click your first button',
    trigger: 'button:click',
    icon: 'mouse-pointer-click',
    points: 10,
    group: 'basics',
  },
  {
    type: AchievementType.Trigger,
    id: 'secret-finder',
    name: '???',
    description: '???',
    trigger: 'secret:found',
    icon: 'eye',
    points: 50,
    secret: true,
    secretName: '???',
    secretDescription: 'Find the hidden secret',
    group: 'secrets',
  },

  // ============================================================
  // Incremental Achievements (progress toward target)
  // ============================================================
  {
    type: AchievementType.Incremental,
    id: 'collector-10',
    name: 'Item Collector',
    description: 'Collect 10 items',
    trigger: 'item:collect',
    target: 10,
    increment: 1,
    icon: 'package',
    points: 25,
    group: 'collecting',
  },
  {
    type: AchievementType.Incremental,
    id: 'clicker-50',
    name: 'Dedicated Clicker',
    description: 'Click buttons 50 times',
    trigger: 'button:click',
    target: 50,
    increment: 1,
    icon: 'mouse-pointer-2',
    points: 50,
    group: 'basics',
  },
  {
    type: AchievementType.Incremental,
    id: 'points-master',
    name: 'Points Master',
    description: 'Earn 500 points total',
    trigger: 'points:earn',
    target: 500,
    increment: 1,
    icon: 'coins',
    points: 100,
    group: 'collecting',
  },

  // ============================================================
  // Timed Achievements (complete within time limit)
  // ============================================================
  {
    type: AchievementType.Timed,
    id: 'speed-collector',
    name: 'Speed Collector',
    description: 'Collect 5 items within 30 seconds',
    trigger: 'item:collect',
    startTrigger: 'timer:start',
    target: 5,
    timeLimit: 30000, // 30 seconds
    icon: 'timer',
    points: 75,
    group: 'challenges',
  },

  // ============================================================
  // Streak Achievements (consecutive actions)
  // ============================================================
  {
    type: AchievementType.Streak,
    id: 'daily-visitor',
    name: 'Daily Visitor',
    description: 'Visit 5 days in a row (simulated)',
    trigger: 'daily:visit',
    resetTrigger: 'daily:miss',
    target: 5,
    icon: 'calendar-check',
    points: 100,
    group: 'dedication',
  },
  {
    type: AchievementType.Streak,
    id: 'combo-master',
    name: 'Combo Master',
    description: 'Click 10 times without missing',
    trigger: 'combo:hit',
    resetTrigger: 'combo:miss',
    target: 10,
    maxInterval: 2000, // Must click within 2 seconds
    icon: 'zap',
    points: 50,
    group: 'challenges',
  },

  // ============================================================
  // Tiered Achievements (multiple levels)
  // ============================================================
  {
    type: AchievementType.Tiered,
    id: 'master-collector',
    name: 'Master Collector',
    description: 'Collect items to unlock tiers',
    trigger: 'item:collect',
    icon: 'trophy',
    points: 200,
    group: 'collecting',
    tiers: [
      { id: 'bronze', name: 'Bronze Collector', target: 5 },
      { id: 'silver', name: 'Silver Collector', target: 15 },
      { id: 'gold', name: 'Gold Collector', target: 30 },
      { id: 'platinum', name: 'Platinum Collector', target: 50 },
    ],
  },

  // ============================================================
  // Prerequisites Achievements
  // ============================================================
  {
    type: AchievementType.Trigger,
    id: 'basics-complete',
    name: 'Basics Complete',
    description: 'Complete all basic achievements',
    trigger: 'never:used',
    icon: 'check-circle',
    points: 100,
    group: 'meta',
    requires: ['welcome', 'first-click'],
  },
  {
    type: AchievementType.Trigger,
    id: 'trophy-hunter-5',
    name: 'Trophy Hunter',
    description: 'Unlock any 5 achievements',
    trigger: 'never:used',
    icon: 'award',
    points: 150,
    group: 'meta',
    requiredUnlockCount: 5,
  },
  {
    type: AchievementType.Trigger,
    id: 'collecting-master',
    name: 'Collecting Master',
    description: 'Unlock 3 achievements from the collecting group',
    trigger: 'never:used',
    icon: 'medal',
    points: 200,
    group: 'meta',
    requiredUnlockCount: 3,
    requiredGroup: 'collecting',
  },

  // ============================================================
  // Ultimate Achievement
  // ============================================================
  {
    type: AchievementType.Trigger,
    id: 'completionist',
    name: 'Completionist',
    description: 'Unlock 10 achievements',
    trigger: 'never:used',
    icon: 'crown',
    points: 500,
    group: 'meta',
    requiredUnlockCount: 10,
  },
];

/**
 * Group metadata for display purposes.
 */
export const groups: Record<string, { name: string; description: string; color: string }> = {
  basics: {
    name: 'Basics',
    description: 'Getting started achievements',
    color: 'bg-blue-500',
  },
  collecting: {
    name: 'Collecting',
    description: 'Gather items and resources',
    color: 'bg-green-500',
  },
  challenges: {
    name: 'Challenges',
    description: 'Test your skills',
    color: 'bg-orange-500',
  },
  dedication: {
    name: 'Dedication',
    description: 'Show your commitment',
    color: 'bg-purple-500',
  },
  secrets: {
    name: 'Secrets',
    description: 'Hidden achievements',
    color: 'bg-gray-500',
  },
  meta: {
    name: 'Meta',
    description: 'Achievements about achievements',
    color: 'bg-yellow-500',
  },
};
