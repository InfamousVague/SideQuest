import { QuestStatus, QuestStepStatus } from '../types.js';

/**
 * Persisted state for a single quest step.
 */
export interface QuestStepState {
  /** Step status */
  status: QuestStepStatus;

  /** Timestamp when step became active */
  activatedAt?: number;

  /** Timestamp when step was completed */
  completedAt?: number;

  /**
   * Bounty completion state within this step.
   * Maps achievementId -> completion timestamp
   */
  completedAchievements: Record<string, number>;
}

/**
 * Persisted state for a single quest.
 */
export interface QuestInstanceState {
  /** Quest ID */
  questId: string;

  /** Overall quest status */
  status: QuestStatus;

  /** Index of the current active step (0-based) */
  currentStepIndex: number;

  /** Per-step state */
  steps: Record<string, QuestStepState>;

  /** Timestamp when quest was started */
  startedAt?: number;

  /** Timestamp when quest was completed */
  completedAt?: number;

  /** Number of times this quest has been completed (for repeatable quests) */
  completionCount: number;
}

/**
 * Complete persisted state for the quest system.
 */
export interface QuestSystemState {
  /** Map of questId -> quest instance state */
  quests: Record<string, QuestInstanceState>;

  /** Version for future migrations */
  version: number;
}

/**
 * Creates initial empty state.
 */
export function createInitialQuestState(): QuestSystemState {
  return {
    quests: {},
    version: 1,
  };
}

/**
 * Creates initial state for a quest instance.
 */
export function createInitialQuestInstanceState(questId: string): QuestInstanceState {
  return {
    questId,
    status: QuestStatus.NotStarted,
    currentStepIndex: 0,
    steps: {},
    completionCount: 0,
  };
}

/**
 * Creates initial state for a quest step.
 */
export function createInitialQuestStepState(status: QuestStepStatus = QuestStepStatus.Locked): QuestStepState {
  return {
    status,
    completedAchievements: {},
  };
}
