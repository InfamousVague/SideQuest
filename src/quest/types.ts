/**
 * Status of a quest.
 */
export enum QuestStatus {
  /** Quest has not been started */
  NotStarted = 'not_started',
  /** Quest is in progress (at least one step active) */
  InProgress = 'in_progress',
  /** All steps completed */
  Completed = 'completed',
  /** Quest was abandoned/cancelled */
  Abandoned = 'abandoned',
}

/**
 * Status of a quest step.
 */
export enum QuestStepStatus {
  /** Step is not yet reachable (previous steps incomplete) */
  Locked = 'locked',
  /** Step is currently active and achievements are visible */
  Active = 'active',
  /** All achievements in this step are complete */
  Completed = 'completed',
}

/**
 * Reference to an achievement within a quest step.
 */
export interface QuestStepBounty {
  /**
   * Bounty ID. Must be registered in SideQuest.
   */
  achievementId: string;

  /**
   * Whether this achievement is required to complete the step.
   * @default true
   */
  required?: boolean;
}

/**
 * A single step within a quest.
 */
export interface QuestStep {
  /** Unique identifier for this step */
  id: string;

  /** Display name for this step */
  name: string;

  /** Description of what needs to be done */
  description: string;

  /** Achievements that must be completed to finish this step */
  achievements: QuestStepBounty[];

  /**
   * Number of achievements required to complete the step.
   * Defaults to all required achievements.
   * Set to a number for "complete X of Y" style steps.
   */
  requiredCount?: number;

  /** Optional icon for this step */
  icon?: string;

  /** Points awarded for completing this step */
  points?: number;

  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Quest definition.
 */
export interface Quest {
  /** Unique identifier for this quest */
  id: string;

  /** Display name */
  name: string;

  /** Quest description */
  description: string;

  /** Ordered array of steps (executed sequentially) */
  steps: QuestStep[];

  /** Optional icon for the quest */
  icon?: string;

  /** Points awarded for completing the entire quest */
  points?: number;

  /**
   * Whether this quest is repeatable.
   * If true, quest can be reset and completed again.
   */
  repeatable?: boolean;

  /**
   * Prerequisites: quest IDs that must be completed first.
   */
  requires?: string[];

  /** Category/group for organizing quests */
  group?: string;

  /**
   * Whether this quest is secret (hidden until prerequisites met).
   */
  secret?: boolean;

  /** Custom metadata */
  metadata?: Record<string, unknown>;
}
