import type { Bounty, BountyRegistry } from '../../core/index.js';

export class SideQuestRegistrationService {
  constructor(private readonly registry: BountyRegistry) {}

  register(bounty: Bounty): void {
    this.registry.register(bounty);
  }

  registerAll(bounties: Bounty[]): void {
    this.registry.registerAll(bounties);
  }

  get(id: string): Bounty | undefined {
    return this.registry.get(id);
  }

  getAll(): Bounty[] {
    return this.registry.getAll();
  }

  unregister(id: string): boolean {
    return this.registry.unregister(id);
  }
}
