import type { Quest } from '../types.js';

/**
 * Registry for quest definitions.
 * Manages in-memory storage of quest definitions (not persisted state).
 */
export class QuestRegistry {
  private quests: Map<string, Quest> = new Map();

  /**
   * Register a quest definition.
   * @throws Error if a quest with the same ID is already registered
   */
  register(quest: Quest): void {
    if (this.quests.has(quest.id)) {
      throw new Error(`Quest with ID "${quest.id}" is already registered`);
    }
    this.validateQuest(quest);
    this.quests.set(quest.id, quest);
  }

  /**
   * Register multiple quest definitions.
   */
  registerAll(quests: Quest[]): void {
    for (const quest of quests) {
      this.register(quest);
    }
  }

  /**
   * Unregister a quest definition.
   * @returns true if the quest was removed, false if it wasn't registered
   */
  unregister(id: string): boolean {
    return this.quests.delete(id);
  }

  /**
   * Get a quest definition by ID.
   */
  get(id: string): Quest | undefined {
    return this.quests.get(id);
  }

  /**
   * Get all registered quests.
   */
  getAll(): Quest[] {
    return Array.from(this.quests.values());
  }

  /**
   * Get quests by group.
   */
  getByGroup(group: string): Quest[] {
    return this.getAll().filter((quest) => quest.group === group);
  }

  /**
   * Check if a quest is registered.
   */
  has(id: string): boolean {
    return this.quests.has(id);
  }

  /**
   * Get the count of registered quests.
   */
  get size(): number {
    return this.quests.size;
  }

  /**
   * Clear all registered quests.
   */
  clear(): void {
    this.quests.clear();
  }

  /**
   * Validate a quest definition.
   */
  private validateQuest(quest: Quest): void {
    if (!quest.id) {
      throw new Error('Quest must have an id');
    }
    if (!quest.name) {
      throw new Error(`Quest "${quest.id}" must have a name`);
    }
    if (!quest.steps || quest.steps.length === 0) {
      throw new Error(`Quest "${quest.id}" must have at least one step`);
    }

    const stepIds = new Set<string>();
    for (const step of quest.steps) {
      if (!step.id) {
        throw new Error(`All steps in quest "${quest.id}" must have an id`);
      }
      if (stepIds.has(step.id)) {
        throw new Error(`Duplicate step ID "${step.id}" in quest "${quest.id}"`);
      }
      stepIds.add(step.id);

      if (!step.achievements || step.achievements.length === 0) {
        throw new Error(`Step "${step.id}" in quest "${quest.id}" must have at least one achievement`);
      }
    }
  }
}
