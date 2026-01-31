/**
 * Trigger achievement type definition.
 */
import { AchievementType, type BaseAchievement } from './base.js';
/**
 * Achievement unlocked by a single event trigger.
 *
 * @remarks
 * The simplest achievement type - fires once when the specified
 * trigger event occurs.
 *
 * @example
 * ```typescript
 * const firstLogin: TriggerAchievement = {
 *   type: AchievementType.Trigger,
 *   id: 'first-login',
 *   name: 'Welcome!',
 *   description: 'Log in for the first time',
 *   trigger: 'user:login',
 * };
 * ```
 */
export interface TriggerAchievement extends BaseAchievement {
    type: AchievementType.Trigger;
    /** Event name that unlocks this achievement */
    trigger: string;
}
//# sourceMappingURL=trigger.d.ts.map