/**
 * Base achievement properties shared by all achievement types.
 */
/**
 * Discriminator values for achievement types.
 */
export declare enum AchievementType {
    Trigger = "trigger",
    Incremental = "incremental",
    Timed = "timed",
    Streak = "streak",
    Tiered = "tiered"
}
/**
 * Common properties shared by all achievement types.
 */
export interface BaseAchievement {
    /** Unique identifier for the achievement */
    id: string;
    /** Display name shown to users */
    name: string;
    /** Description of how to earn the achievement */
    description: string;
    /** Optional icon identifier or URL */
    icon?: string;
    /** Points awarded when unlocked */
    points?: number;
    /**
     * Whether this achievement is hidden until unlocked.
     * Secret achievements show `secretName` and `secretDescription` before unlock.
     */
    secret?: boolean;
    /** Name shown for secret achievements before unlock */
    secretName?: string;
    /** Description shown for secret achievements before unlock */
    secretDescription?: string;
    /** Custom metadata for application-specific data */
    metadata?: Record<string, unknown>;
}
//# sourceMappingURL=base.d.ts.map