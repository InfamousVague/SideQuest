import type { Bounty, UnlockRecord } from '../../core/index.js';
import type { Quest, QuestStep } from '../types.js';

/**
 * Fired when a quest is started.
 */
export interface QuestStartedPayload {
  quest: Quest;
  timestamp: number;
}

/**
 * Fired when a quest step becomes active.
 */
export interface QuestStepActivatedPayload {
  quest: Quest;
  step: QuestStep;
  stepIndex: number;
  timestamp: number;
}

/**
 * Fired when a quest step bounty is completed.
 */
export interface QuestStepBountyCompletedPayload {
  quest: Quest;
  step: QuestStep;
  bounty: Bounty;
  unlockRecord: UnlockRecord;
  /** Bounties remaining in this step */
  remainingCount: number;
}

/**
 * Fired when a quest step is completed.
 */
export interface QuestStepCompletedPayload {
  quest: Quest;
  step: QuestStep;
  stepIndex: number;
  /** Whether this was the final step */
  isFinalStep: boolean;
  timestamp: number;
}

/**
 * Fired when an entire quest is completed.
 */
export interface QuestCompletedPayload {
  quest: Quest;
  /** Total time from start to completion */
  duration: number;
  /** Number of times quest has been completed */
  completionCount: number;
  timestamp: number;
}

/**
 * Fired when a quest is reset (for repeatable quests).
 */
export interface QuestResetPayload {
  quest: Quest;
  previousCompletionCount: number;
  timestamp: number;
}

/**
 * Fired when a quest is abandoned.
 */
export interface QuestAbandonedPayload {
  quest: Quest;
  stepsCompleted: number;
  timestamp: number;
}

/**
 * Quest event map.
 */
export interface QuestEventMap {
  'quest:started': QuestStartedPayload;
  'quest:step:activated': QuestStepActivatedPayload;
  'quest:step:bounty:completed': QuestStepBountyCompletedPayload;
  'quest:step:completed': QuestStepCompletedPayload;
  'quest:completed': QuestCompletedPayload;
  'quest:reset': QuestResetPayload;
  'quest:abandoned': QuestAbandonedPayload;
  [key: string]: unknown;
}

export type QuestEventName = keyof QuestEventMap;
