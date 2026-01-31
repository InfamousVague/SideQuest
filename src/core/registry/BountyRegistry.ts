/**
 * Bounty registry for storing and retrieving bounty definitions.
 */

import type { Bounty } from '../bounties/index.js';
import type { TriggerProcessor } from '../triggers/index.js';

/**
 * Configuration for the BountyRegistry.
 */
export interface BountyRegistryConfig {
  /** Optional trigger processor to notify when bounties are registered */
  triggerProcessor?: TriggerProcessor;
}

/**
 * Manages bounty definitions in memory.
 *
 * @remarks
 * Bounty definitions come from code, not storage.
 * Only progress/unlock state is persisted.
 */
export class BountyRegistry {
  private bounties: Map<string, Bounty> = new Map();
  private triggerProcessor?: TriggerProcessor;

  constructor(config: BountyRegistryConfig = {}) {
    this.triggerProcessor = config.triggerProcessor;
  }

  /**
   * Sets the trigger processor for index updates.
   * Called after construction when the processor is initialized.
   */
  setTriggerProcessor(processor: TriggerProcessor): void {
    this.triggerProcessor = processor;
  }

  /**
   * Registers a single bounty definition.
   * @throws Error if a bounty with the same ID is already registered
   */
  register(bounty: Bounty): void {
    if (this.bounties.has(bounty.id)) {
      throw new Error(
        `Bounty with id "${bounty.id}" is already registered`
      );
    }
    this.bounties.set(bounty.id, bounty);
    this.triggerProcessor?.indexBounty(bounty);
  }

  /**
   * Registers multiple bounty definitions.
   * @throws Error if any bounty ID is already registered
   */
  registerAll(bounties: Bounty[]): void {
    for (const bounty of bounties) {
      this.register(bounty);
    }
  }

  /**
   * Unregisters a bounty definition.
   * @returns True if unregistered, false if not found
   */
  unregister(id: string): boolean {
    if (!this.bounties.has(id)) {
      return false;
    }
    this.bounties.delete(id);
    this.triggerProcessor?.removeFromIndex(id);
    return true;
  }

  /**
   * Retrieves a bounty definition by ID.
   */
  get(id: string): Bounty | undefined {
    return this.bounties.get(id);
  }

  /**
   * Retrieves all registered bounty definitions.
   */
  getAll(): Bounty[] {
    return Array.from(this.bounties.values());
  }

  /**
   * Checks if a bounty is registered.
   */
  has(id: string): boolean {
    return this.bounties.has(id);
  }

  /**
   * Gets the count of registered bounties.
   */
  get count(): number {
    return this.bounties.size;
  }

  /**
   * Iterates over all bounties.
   */
  [Symbol.iterator](): IterableIterator<Bounty> {
    return this.bounties.values();
  }
}
