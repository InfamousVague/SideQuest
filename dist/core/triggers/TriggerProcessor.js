/**
 * Trigger processor for automatic achievement processing.
 *
 * @remarks
 * Handles the logic of processing triggers and updating achievements
 * based on their type. Supports all achievement types:
 * - Trigger: Immediate unlock
 * - Incremental: Progress toward target
 * - Timed: Time-limited progress
 * - Streak: Consecutive action tracking
 * - Tiered: Multi-tier progress
 */
import { AchievementType, } from '../achievements/index.js';
/**
 * Processes triggers and updates achievements automatically.
 */
export class TriggerProcessor {
    config;
    /** Index of trigger names to achievement IDs for fast lookup */
    triggerIndex = new Map();
    constructor(config) {
        this.config = config;
    }
    /**
     * Rebuilds the trigger index from all registered achievements.
     * Call this after registering achievements.
     */
    rebuildIndex() {
        this.triggerIndex.clear();
        for (const achievement of this.config.getAllAchievements()) {
            this.indexAchievement(achievement);
        }
    }
    /**
     * Adds a single achievement to the trigger index.
     */
    indexAchievement(achievement) {
        const trigger = this.getTriggerName(achievement);
        if (!trigger)
            return;
        let ids = this.triggerIndex.get(trigger);
        if (!ids) {
            ids = new Set();
            this.triggerIndex.set(trigger, ids);
        }
        ids.add(achievement.id);
        // Also index startTrigger for timed achievements
        if (achievement.type === AchievementType.Timed && achievement.startTrigger) {
            let startIds = this.triggerIndex.get(achievement.startTrigger);
            if (!startIds) {
                startIds = new Set();
                this.triggerIndex.set(achievement.startTrigger, startIds);
            }
            startIds.add(achievement.id);
        }
        // Also index resetTrigger for streak achievements
        if (achievement.type === AchievementType.Streak && achievement.resetTrigger) {
            let resetIds = this.triggerIndex.get(achievement.resetTrigger);
            if (!resetIds) {
                resetIds = new Set();
                this.triggerIndex.set(achievement.resetTrigger, resetIds);
            }
            resetIds.add(achievement.id);
        }
    }
    /**
     * Removes an achievement from the trigger index.
     */
    removeFromIndex(achievementId) {
        for (const ids of this.triggerIndex.values()) {
            ids.delete(achievementId);
        }
    }
    /**
     * Gets the trigger name from an achievement.
     */
    getTriggerName(achievement) {
        if ('trigger' in achievement) {
            return achievement.trigger;
        }
        return undefined;
    }
    /**
     * Processes a trigger and updates all matching achievements.
     *
     * @param trigger - The trigger name to process
     * @param payload - Optional payload with value and metadata
     * @returns Result with details of what was processed
     */
    async process(trigger, payload = {}) {
        const result = {
            trigger,
            processed: 0,
            unlocked: 0,
            progressUpdated: 0,
            achievements: [],
        };
        // Get all achievement IDs that match this trigger
        const achievementIds = this.triggerIndex.get(trigger);
        if (!achievementIds || achievementIds.size === 0) {
            return result;
        }
        // Process each matching achievement
        for (const id of achievementIds) {
            const achievement = this.config.getAchievement(id);
            if (!achievement)
                continue;
            const achievementResult = await this.processAchievement(achievement, trigger, payload);
            result.achievements.push(achievementResult);
            result.processed++;
            if (achievementResult.unlocked) {
                result.unlocked++;
            }
            if (achievementResult.progressUpdated) {
                result.progressUpdated++;
            }
        }
        return result;
    }
    /**
     * Processes a single achievement for a trigger.
     */
    async processAchievement(achievement, trigger, payload) {
        // Skip if already unlocked (for non-tiered achievements)
        if (achievement.type !== AchievementType.Tiered &&
            this.config.isUnlocked(achievement.id)) {
            return {
                achievement,
                unlocked: false,
                progressUpdated: false,
                skipped: true,
                skipReason: 'Already unlocked',
            };
        }
        switch (achievement.type) {
            case AchievementType.Trigger:
                return this.processTriggerAchievement(achievement);
            case AchievementType.Incremental:
                return this.processIncrementalAchievement(achievement, payload);
            case AchievementType.Timed:
                return this.processTimedAchievement(achievement, trigger, payload);
            case AchievementType.Streak:
                return this.processStreakAchievement(achievement, trigger, payload);
            case AchievementType.Tiered:
                return this.processTieredAchievement(achievement, payload);
            default:
                return {
                    achievement,
                    unlocked: false,
                    progressUpdated: false,
                    skipped: true,
                    skipReason: 'Unknown achievement type',
                };
        }
    }
    /**
     * Processes a trigger achievement (immediate unlock).
     */
    async processTriggerAchievement(achievement) {
        const { unlocked, record } = await this.config.unlock(achievement.id);
        return {
            achievement,
            unlocked,
            progressUpdated: false,
            unlockRecord: record,
            skipped: !unlocked,
            skipReason: unlocked ? undefined : 'Already unlocked',
        };
    }
    /**
     * Processes an incremental achievement (progress toward target).
     */
    async processIncrementalAchievement(achievement, payload) {
        const increment = payload.value ?? ('increment' in achievement ? achievement.increment : 1) ?? 1;
        const { previous, current } = await this.config.incrementProgress(achievement.id, increment);
        const target = this.config.getMaxTarget(achievement);
        const shouldUnlock = current >= target;
        let unlocked = false;
        let unlockRecord;
        if (shouldUnlock) {
            const result = await this.config.unlock(achievement.id);
            unlocked = result.unlocked;
            unlockRecord = result.record;
        }
        return {
            achievement,
            unlocked,
            progressUpdated: true,
            previousProgress: previous,
            currentProgress: current,
            unlockRecord,
            progressRecord: this.config.getProgressRecord(achievement.id),
            skipped: false,
        };
    }
    /**
     * Processes a timed achievement (time-limited progress).
     */
    async processTimedAchievement(achievement, trigger, payload) {
        const now = Date.now();
        const progressRecord = this.config.getProgressRecord(achievement.id);
        // Check if this is the start trigger
        if (achievement.startTrigger === trigger) {
            // Reset progress to start fresh timer
            await this.config.resetProgress(achievement.id);
            const { previous, current } = await this.config.incrementProgress(achievement.id, 0);
            return {
                achievement,
                unlocked: false,
                progressUpdated: true,
                previousProgress: previous,
                currentProgress: current,
                progressRecord: this.config.getProgressRecord(achievement.id),
                skipped: false,
            };
        }
        // Check if timer has expired
        if (progressRecord?.startedAt) {
            const elapsed = now - progressRecord.startedAt;
            if (elapsed > achievement.timeLimit) {
                // Timer expired, reset progress
                await this.config.resetProgress(achievement.id);
                return {
                    achievement,
                    unlocked: false,
                    progressUpdated: true,
                    previousProgress: progressRecord.current,
                    currentProgress: 0,
                    skipped: true,
                    skipReason: 'Timer expired',
                };
            }
        }
        // Process like incremental
        const increment = payload.value ?? achievement.increment ?? 1;
        const { previous, current } = await this.config.incrementProgress(achievement.id, increment);
        const target = achievement.target;
        const shouldUnlock = current >= target;
        let unlocked = false;
        let unlockRecord;
        if (shouldUnlock) {
            const result = await this.config.unlock(achievement.id);
            unlocked = result.unlocked;
            unlockRecord = result.record;
        }
        return {
            achievement,
            unlocked,
            progressUpdated: true,
            previousProgress: previous,
            currentProgress: current,
            unlockRecord,
            progressRecord: this.config.getProgressRecord(achievement.id),
            skipped: false,
        };
    }
    /**
     * Processes a streak achievement (consecutive actions).
     */
    async processStreakAchievement(achievement, trigger, payload) {
        const now = Date.now();
        const progressRecord = this.config.getProgressRecord(achievement.id);
        // Check if this is the reset trigger
        if (achievement.resetTrigger === trigger) {
            await this.config.resetProgress(achievement.id);
            return {
                achievement,
                unlocked: false,
                progressUpdated: true,
                previousProgress: progressRecord?.current ?? 0,
                currentProgress: 0,
                progressRecord: undefined,
                skipped: false,
            };
        }
        // Check if streak has expired due to maxInterval
        if (progressRecord?.lastUpdatedAt && achievement.maxInterval) {
            const elapsed = now - progressRecord.lastUpdatedAt;
            if (elapsed > achievement.maxInterval) {
                // Streak broken, reset and start fresh
                await this.config.resetProgress(achievement.id);
            }
        }
        // Increment streak
        const { previous, current } = await this.config.incrementProgress(achievement.id, 1);
        const target = achievement.target;
        const shouldUnlock = current >= target;
        let unlocked = false;
        let unlockRecord;
        if (shouldUnlock) {
            const result = await this.config.unlock(achievement.id);
            unlocked = result.unlocked;
            unlockRecord = result.record;
        }
        return {
            achievement,
            unlocked,
            progressUpdated: true,
            previousProgress: previous,
            currentProgress: current,
            unlockRecord,
            progressRecord: this.config.getProgressRecord(achievement.id),
            skipped: false,
        };
    }
    /**
     * Processes a tiered achievement (multiple levels).
     */
    async processTieredAchievement(achievement, payload) {
        const increment = payload.value ?? achievement.increment ?? 1;
        const { previous, current } = await this.config.incrementProgress(achievement.id, increment);
        // Check which tiers are newly unlocked
        const tiersUnlocked = [];
        for (const tier of achievement.tiers) {
            if (previous < tier.target && current >= tier.target) {
                tiersUnlocked.push(tier.id);
            }
        }
        // Unlock main achievement if highest tier reached
        const maxTarget = this.config.getMaxTarget(achievement);
        const shouldUnlock = current >= maxTarget && !this.config.isUnlocked(achievement.id);
        let unlocked = false;
        let unlockRecord;
        if (shouldUnlock) {
            const result = await this.config.unlock(achievement.id);
            unlocked = result.unlocked;
            unlockRecord = result.record;
        }
        return {
            achievement,
            unlocked,
            progressUpdated: true,
            previousProgress: previous,
            currentProgress: current,
            unlockRecord,
            progressRecord: this.config.getProgressRecord(achievement.id),
            tiersUnlocked: tiersUnlocked.length > 0 ? tiersUnlocked : undefined,
            skipped: false,
        };
    }
}
//# sourceMappingURL=TriggerProcessor.js.map