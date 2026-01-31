/**
 * Trigger processing type definitions.
 */
import type { Achievement } from '../achievements/index.js';
import type { UnlockRecord, ProgressRecord } from '../state/index.js';
/**
 * Payload passed when emitting a trigger.
 */
export interface TriggerPayload {
    /** Custom value/amount for incremental progress (default: uses achievement.increment or 1) */
    value?: number;
    /** Additional metadata */
    [key: string]: unknown;
}
/**
 * Result of processing a single achievement.
 */
export interface AchievementProcessResult {
    /** The achievement that was processed */
    achievement: Achievement;
    /** Whether the achievement was newly unlocked */
    unlocked: boolean;
    /** Whether progress was updated */
    progressUpdated: boolean;
    /** Previous progress value (if applicable) */
    previousProgress?: number;
    /** Current progress value (if applicable) */
    currentProgress?: number;
    /** Unlock record if unlocked */
    unlockRecord?: UnlockRecord;
    /** Progress record if updated */
    progressRecord?: ProgressRecord;
    /** For tiered achievements: which tiers were newly unlocked */
    tiersUnlocked?: string[];
    /** Whether the achievement was skipped (already unlocked, etc.) */
    skipped: boolean;
    /** Reason for skipping, if applicable */
    skipReason?: string;
}
/**
 * Result of processing a trigger.
 */
export interface TriggerResult {
    /** The trigger that was processed */
    trigger: string;
    /** Number of achievements processed */
    processed: number;
    /** Number of achievements unlocked */
    unlocked: number;
    /** Number of achievements with progress updates */
    progressUpdated: number;
    /** Detailed results for each achievement */
    achievements: AchievementProcessResult[];
}
/**
 * Configuration for the trigger processor.
 */
export interface TriggerProcessorConfig {
    /** Function to get achievement by ID */
    getAchievement: (id: string) => Achievement | undefined;
    /** Function to get all achievements */
    getAllAchievements: () => Achievement[];
    /** Function to check if achievement is unlocked */
    isUnlocked: (id: string) => boolean;
    /** Function to unlock an achievement */
    unlock: (id: string) => Promise<{
        unlocked: boolean;
        record: UnlockRecord;
    }>;
    /** Function to get progress */
    getProgress: (id: string) => number;
    /** Function to get progress record */
    getProgressRecord: (id: string) => ProgressRecord | undefined;
    /** Function to increment progress */
    incrementProgress: (id: string, amount: number) => Promise<{
        previous: number;
        current: number;
    }>;
    /** Function to reset progress */
    resetProgress: (id: string) => Promise<boolean>;
    /** Function to get max target for progress achievements */
    getMaxTarget: (achievement: Achievement) => number;
    /** Function to check if achievement has progress */
    hasProgress: (achievement: Achievement) => boolean;
}
//# sourceMappingURL=types.d.ts.map