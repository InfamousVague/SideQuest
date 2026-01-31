/**
 * Basic Usage Example
 *
 * This example demonstrates how to:
 * 1. Create a SideQuest instance
 * 2. Import achievement definitions from files
 * 3. Register achievements
 * 4. Query registered achievements
 *
 * Run with: npx tsx examples/basic-usage.ts
 */

import {
  SideQuest,
  createMemoryAdapter,
  AchievementType,
  isTieredAchievement,
  hasProgress,
  getMaxTarget,
} from '../src/index.js';

// Import all achievements from the definitions file
import {
  allAchievements,
  achievementCounts,
  // Or import specific achievements:
  // firstLogin,
  // dailyWarrior,
  // collectorRanks,
} from './achievements/index.js';

async function main() {
  // Create a SideQuest instance with in-memory storage
  const quest = new SideQuest({
    storage: createMemoryAdapter(),
  });

  // Wait for initialization
  await quest.ready;

  console.log('=== SideQuest Basic Usage Example ===\n');

  // Register all achievements at once
  quest.registerAll(allAchievements);

  console.log(`Registered ${achievementCounts.total} achievements:`);
  console.log(`  - ${achievementCounts.trigger} trigger`);
  console.log(`  - ${achievementCounts.incremental} incremental`);
  console.log(`  - ${achievementCounts.timed} timed`);
  console.log(`  - ${achievementCounts.streak} streak`);
  console.log(`  - ${achievementCounts.tiered} tiered`);
  console.log();

  // Query a specific achievement
  const firstLogin = quest.getAchievement('first-login');
  if (firstLogin) {
    console.log(`Achievement: ${firstLogin.name}`);
    console.log(`  Description: ${firstLogin.description}`);
    console.log(`  Type: ${firstLogin.type}`);
    console.log(`  Points: ${firstLogin.points ?? 0}`);
    console.log();
  }

  // List all achievements by type
  const all = quest.getAllAchievements();

  console.log('=== Achievements by Type ===\n');

  for (const type of Object.values(AchievementType)) {
    const ofType = all.filter((a) => a.type === type);
    console.log(`${type.toUpperCase()} (${ofType.length}):`);
    for (const a of ofType) {
      const suffix = a.secret ? ' [SECRET]' : '';
      if (hasProgress(a)) {
        const target = getMaxTarget(a);
        if (isTieredAchievement(a)) {
          console.log(
            `  - ${a.name}: ${a.tiers.length} tiers, max ${target}${suffix}`
          );
        } else {
          console.log(`  - ${a.name}: target ${target}${suffix}`);
        }
      } else {
        console.log(`  - ${a.name}${suffix}`);
      }
    }
    console.log();
  }
}

main().catch(console.error);
