import { writable, derived, readonly, type Readable } from 'svelte/store';
import { SideQuest } from '../index.js';
import type {
  Bounty,
  ProgressRecord,
  TriggerResult,
  TriggerPayload,
  StorageAdapter,
  UnlockRecord,
} from '../index.js';

/**
 * Options for creating a SideQuest store.
 */
export interface SideQuestStoreOptions {
  /**
   * Storage adapter for persistence.
   */
  storage: StorageAdapter;

  /**
   * Bounties to register on initialization.
   */
  bounties?: Bounty[];

  /**
   * Storage key for persisting state.
   * @default 'sidequest_state'
   */
  storageKey?: string;

  /**
   * Callback when a bounty is unlocked.
   */
  onUnlock?: (bounty: Bounty, record: UnlockRecord) => void;

  /**
   * Callback when progress is updated.
   */
  onProgress?: (bounty: Bounty, record: ProgressRecord, previous: number) => void;
}

/**
 * SideQuest store with reactive state and actions.
 */
export interface SideQuestStore {
  /** The underlying SideQuest instance */
  quest: SideQuest;

  /** Whether initialization is complete */
  isReady: Readable<boolean>;

  /** All registered bounties */
  bounties: Readable<Bounty[]>;

  /** Set of unlocked bounty IDs */
  unlockedIds: Readable<Set<string>>;

  /** Map of bounty IDs to progress records */
  progressMap: Readable<Map<string, ProgressRecord>>;

  // Actions
  /** Emit a trigger to process bounties */
  emit: (trigger: string, payload?: TriggerPayload) => Promise<TriggerResult>;

  /** Manually unlock a bounty */
  unlock: (id: string) => Promise<{ unlocked: boolean; record: UnlockRecord }>;

  /** Lock a previously unlocked bounty */
  lock: (id: string) => Promise<boolean>;

  /** Set progress for a bounty */
  setProgress: (id: string, value: number) => Promise<ProgressRecord>;

  /** Increment progress for a bounty */
  incrementProgress: (id: string, amount?: number) => Promise<{ previous: number; current: number; added: number }>;

  /** Reset progress for a bounty */
  resetProgress: (id: string) => Promise<boolean>;

  /** Reset all progress and unlocks */
  resetAll: () => Promise<void>;

  /** Register a new bounty */
  register: (bounty: Bounty) => void;

  /** Register multiple bounties */
  registerAll: (bounties: Bounty[]) => void;

  /** Unregister a bounty */
  unregister: (id: string) => boolean;

  // Getters
  /** Get a bounty by ID */
  getBounty: (id: string) => Bounty | undefined;

  /** Check if a bounty is unlocked */
  isUnlocked: (id: string) => boolean;

  /** Get current progress value for a bounty */
  getProgress: (id: string) => number;

  /** Get full progress record for a bounty */
  getProgressRecord: (id: string) => ProgressRecord | undefined;

  /** Get count of unlocked bounties */
  getUnlockedCount: () => number;

  /** Check if progress has reached target */
  isProgressComplete: (id: string) => boolean;

  // Derived stores
  /** Create a derived store for a single bounty */
  bounty: (id: string) => Readable<{
    bounty: Bounty | undefined;
    isUnlocked: boolean;
    progress: number;
    progressRecord: ProgressRecord | undefined;
    target: number | undefined;
    isComplete: boolean;
  }>;

  /** Create a derived store for filtered bounties */
  filteredBounties: (options?: {
    unlocked?: boolean;
    group?: string;
    hideSecrets?: boolean;
  }) => Readable<Array<{
    bounty: Bounty;
    isUnlocked: boolean;
    progress: number;
    progressRecord: ProgressRecord | undefined;
  }>>;
}

/**
 * Creates a SideQuest store with reactive state.
 *
 * @example
 * ```svelte
 * <script>
 *   import { createSideQuestStore } from 'sidequest/svelte';
 *   import { localStorageAdapter } from 'sidequest';
 *
 *   const store = createSideQuestStore({
 *     storage: localStorageAdapter,
 *     bounties: myBounties,
 *     onUnlock: (b) => console.log(`Unlocked: ${b.name}`),
 *   });
 *
 *   const { isReady, bounties, unlockedIds, emit } = store;
 * </script>
 *
 * {#if $isReady}
 *   <p>{$unlockedIds.size} / {$bounties.length} unlocked</p>
 *   <button on:click={() => emit('action')}>Do action</button>
 * {/if}
 * ```
 */
export function createSideQuestStore(options: SideQuestStoreOptions): SideQuestStore {
  const quest = new SideQuest({
    storage: options.storage,
    ...(options.storageKey && { storageKey: options.storageKey }),
  });

  // Writable stores
  const _isReady = writable(false);
  const _bounties = writable<Bounty[]>([]);
  const _unlockedIds = writable<Set<string>>(new Set());
  const _progressMap = writable<Map<string, ProgressRecord>>(new Map());

  // Initialize
  quest.ready.then(() => {
    if (options.bounties) {
      quest.registerAll(options.bounties);
    }

    _bounties.set(quest.getAllBounties());
    _unlockedIds.set(new Set(quest.getUnlockedBounties().map((a) => a.id)));

    const progress = new Map<string, ProgressRecord>();
    for (const b of quest.getAllBounties()) {
      const record = quest.getProgressRecord(b.id);
      if (record) {
        progress.set(b.id, record);
      }
    }
    _progressMap.set(progress);

    _isReady.set(true);
  });

  // Subscribe to events
  quest.on('unlock', ({ bounty, record }) => {
    _unlockedIds.update((ids) => new Set([...ids, bounty.id]));
    options.onUnlock?.(bounty, record);
  });

  quest.on('progress', ({ bounty, record, previous }) => {
    _progressMap.update((map) => new Map(map).set(bounty.id, record));
    options.onProgress?.(bounty, record, previous);
  });

  // Create derived store for single bounty
  function bountyStore(id: string) {
    return derived(
      [_unlockedIds, _progressMap],
      ([$unlockedIds, $progressMap]) => {
        const b = quest.getBounty(id);
        const target = b
          ? 'target' in b
            ? b.target
            : 'tiers' in b
              ? Math.max(...b.tiers.map((t: { target: number }) => t.target))
              : undefined
          : undefined;

        return {
          bounty: b,
          isUnlocked: $unlockedIds.has(id),
          progress: quest.getProgress(id),
          progressRecord: $progressMap.get(id),
          target,
          isComplete: quest.isProgressComplete(id),
        };
      }
    );
  }

  // Create derived store for filtered bounties
  function filteredBounties(filterOptions?: {
    unlocked?: boolean;
    group?: string;
    hideSecrets?: boolean;
  }) {
    return derived(
      [_bounties, _unlockedIds, _progressMap],
      ([$bounties, $unlockedIds, $progressMap]) => {
        let filtered = $bounties;

        if (filterOptions?.unlocked !== undefined) {
          filtered = filtered.filter((a) =>
            filterOptions.unlocked ? $unlockedIds.has(a.id) : !$unlockedIds.has(a.id)
          );
        }

        if (filterOptions?.group !== undefined) {
          filtered = filtered.filter((a) => a.group === filterOptions.group);
        }

        if (filterOptions?.hideSecrets) {
          filtered = filtered.filter((a) => !a.secret || $unlockedIds.has(a.id));
        }

        return filtered.map((b) => ({
          bounty: b,
          isUnlocked: $unlockedIds.has(b.id),
          progress: quest.getProgress(b.id),
          progressRecord: $progressMap.get(b.id),
        }));
      }
    );
  }

  return {
    quest,
    isReady: readonly(_isReady),
    bounties: readonly(_bounties),
    unlockedIds: readonly(_unlockedIds),
    progressMap: readonly(_progressMap),

    // Actions
    emit: (trigger, payload) => quest.emit(trigger, payload),
    unlock: (id) => quest.unlock(id),
    lock: (id) => quest.lock(id),
    setProgress: (id, value) => quest.setProgress(id, value),
    incrementProgress: (id, amount) => quest.incrementProgress(id, amount),
    resetProgress: (id) => quest.resetProgress(id),
    resetAll: async () => {
      await quest.resetAll();
      _unlockedIds.set(new Set());
      _progressMap.set(new Map());
    },
    register: (b) => {
      quest.register(b);
      _bounties.set(quest.getAllBounties());
    },
    registerAll: (bs) => {
      quest.registerAll(bs);
      _bounties.set(quest.getAllBounties());
    },
    unregister: (id) => {
      const result = quest.unregister(id);
      if (result) {
        _bounties.set(quest.getAllBounties());
      }
      return result;
    },

    // Getters
    getBounty: (id) => quest.getBounty(id),
    isUnlocked: (id) => quest.isUnlocked(id),
    getProgress: (id) => quest.getProgress(id),
    getProgressRecord: (id) => quest.getProgressRecord(id),
    getUnlockedCount: () => quest.getUnlockedCount(),
    isProgressComplete: (id) => quest.isProgressComplete(id),

    // Derived stores
    bounty: bountyStore,
    filteredBounties,
  };
}
