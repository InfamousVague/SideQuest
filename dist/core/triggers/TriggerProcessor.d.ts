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
import { type Achievement } from '../achievements/index.js';
import type { TriggerPayload, TriggerResult, TriggerProcessorConfig } from './types.js';
/**
 * Processes triggers and updates achievements automatically.
 */
export declare class TriggerProcessor {
    private config;
    /** Index of trigger names to achievement IDs for fast lookup */
    private triggerIndex;
    constructor(config: TriggerProcessorConfig);
    /**
     * Rebuilds the trigger index from all registered achievements.
     * Call this after registering achievements.
     */
    rebuildIndex(): void;
    /**
     * Adds a single achievement to the trigger index.
     */
    indexAchievement(achievement: Achievement): void;
    /**
     * Removes an achievement from the trigger index.
     */
    removeFromIndex(achievementId: string): void;
    /**
     * Gets the trigger name from an achievement.
     */
    private getTriggerName;
    /**
     * Processes a trigger and updates all matching achievements.
     *
     * @param trigger - The trigger name to process
     * @param payload - Optional payload with value and metadata
     * @returns Result with details of what was processed
     */
    process(trigger: string, payload?: TriggerPayload): Promise<TriggerResult>;
    /**
     * Processes a single achievement for a trigger.
     */
    private processAchievement;
    /**
     * Processes a trigger achievement (immediate unlock).
     */
    private processTriggerAchievement;
    /**
     * Processes an incremental achievement (progress toward target).
     */
    private processIncrementalAchievement;
    /**
     * Processes a timed achievement (time-limited progress).
     */
    private processTimedAchievement;
    /**
     * Processes a streak achievement (consecutive actions).
     */
    private processStreakAchievement;
    /**
     * Processes a tiered achievement (multiple levels).
     */
    private processTieredAchievement;
}
//# sourceMappingURL=TriggerProcessor.d.ts.map