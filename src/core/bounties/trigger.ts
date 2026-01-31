/**
 * Trigger bounty type definition.
 */

import { BountyType, type BaseBounty } from './base.js';

/**
 * Bounty unlocked by a single event trigger.
 *
 * @remarks
 * The simplest bounty type - fires once when the specified
 * trigger event occurs.
 *
 * @example
 * ```typescript
 * const firstLogin: TriggerBounty = {
 *   type: BountyType.Trigger,
 *   id: 'first-login',
 *   name: 'Welcome!',
 *   description: 'Log in for the first time',
 *   trigger: 'user:login',
 * };
 * ```
 */
export interface TriggerBounty extends BaseBounty {
  type: BountyType.Trigger;

  /** Event name that unlocks this bounty */
  trigger: string;
}
