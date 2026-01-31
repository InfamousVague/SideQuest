import {
  createContext,
  createSignal,
  createEffect,
  onCleanup,
  type Accessor,
  type FlowComponent,
} from 'solid-js';
import { SideQuest } from '../index.js';
import type {
  Bounty,
  ProgressRecord,
  TriggerResult,
  TriggerPayload,
  StorageAdapter,
  UnlockRecord,
} from '../index.js';
import type { SideQuestContextValue } from './hooks.js';

/**
 * Props for SideQuestProvider.
 */
export interface SideQuestProviderProps {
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
 * Context for SideQuest.
 */
export const SideQuestContext = createContext<SideQuestContextValue>();

/**
 * Creates a SideQuest context value.
 * Use this with SideQuestContext.Provider in your JSX.
 *
 * @example
 * ```tsx
 * import { SideQuestContext, createSideQuestContext } from 'sidequest/solid';
 * import { localStorageAdapter } from 'sidequest';
 *
 * function App(props) {
 *   const context = createSideQuestContext({
 *     storage: localStorageAdapter,
 *     bounties: myBounties,
 *   });
 *
 *   return (
 *     <SideQuestContext.Provider value={context}>
 *       {props.children}
 *     </SideQuestContext.Provider>
 *   );
 * }
 * ```
 */
export function createSideQuestContext(options: SideQuestProviderProps): SideQuestContextValue {
  const quest = new SideQuest({
    storage: options.storage,
    ...(options.storageKey && { storageKey: options.storageKey }),
  });

  const [isReady, setIsReady] = createSignal(false);
  const [bounties, setBounties] = createSignal<Bounty[]>([]);
  const [unlockedIds, setUnlockedIds] = createSignal<Set<string>>(new Set());
  const [progressMap, setProgressMap] = createSignal<Map<string, ProgressRecord>>(new Map());

  // Initialize
  createEffect(() => {
    quest.ready.then(() => {
      if (options.bounties) {
        quest.registerAll(options.bounties);
      }

      setBounties(quest.getAllBounties());
      setUnlockedIds(new Set(quest.getUnlockedBounties().map((a) => a.id)));

      const progress = new Map<string, ProgressRecord>();
      for (const bounty of quest.getAllBounties()) {
        const record = quest.getProgressRecord(bounty.id);
        if (record) {
          progress.set(bounty.id, record);
        }
      }
      setProgressMap(progress);

      setIsReady(true);
    });
  });

  // Subscribe to events
  createEffect(() => {
    const unsubUnlock = quest.on('unlock', ({ bounty, record }) => {
      setUnlockedIds((ids) => new Set([...ids, bounty.id]));
      options.onUnlock?.(bounty, record);
    });

    const unsubProgress = quest.on('progress', ({ bounty, record, previous }) => {
      setProgressMap((map) => new Map(map).set(bounty.id, record));
      options.onProgress?.(bounty, record, previous);
    });

    onCleanup(() => {
      unsubUnlock();
      unsubProgress();
    });
  });

  return {
    quest,
    isReady,
    bounties,
    unlockedIds,
    progressMap,

    // Actions
    emit: (trigger: string, payload?: TriggerPayload): Promise<TriggerResult> => {
      return quest.emit(trigger, payload);
    },

    unlock: (id: string): Promise<{ unlocked: boolean; record: UnlockRecord }> => {
      return quest.unlock(id);
    },

    lock: async (id: string): Promise<boolean> => {
      const result = await quest.lock(id);
      if (result) {
        setUnlockedIds((ids) => {
          const next = new Set(ids);
          next.delete(id);
          return next;
        });
      }
      return result;
    },

    setProgress: (id: string, val: number): Promise<ProgressRecord> => {
      return quest.setProgress(id, val);
    },

    incrementProgress: (id: string, amount?: number): Promise<{ previous: number; current: number; added: number }> => {
      return quest.incrementProgress(id, amount);
    },

    resetProgress: (id: string): Promise<boolean> => {
      return quest.resetProgress(id);
    },

    resetAll: async (): Promise<void> => {
      await quest.resetAll();
      setUnlockedIds(new Set<string>());
      setProgressMap(new Map<string, ProgressRecord>());
    },

    register: (bounty: Bounty): void => {
      quest.register(bounty);
      setBounties(quest.getAllBounties());
    },

    registerAll: (newBounties: Bounty[]): void => {
      quest.registerAll(newBounties);
      setBounties(quest.getAllBounties());
    },

    unregister: (id: string): boolean => {
      const result = quest.unregister(id);
      if (result) {
        setBounties(quest.getAllBounties());
      }
      return result;
    },

    // Getters
    getBounty: (id: string): Bounty | undefined => quest.getBounty(id),
    isUnlocked: (id: string): boolean => quest.isUnlocked(id),
    getProgress: (id: string): number => quest.getProgress(id),
    getProgressRecord: (id: string): ProgressRecord | undefined => quest.getProgressRecord(id),
    getUnlockedCount: (): number => quest.getUnlockedCount(),
    isProgressComplete: (id: string): boolean => quest.isProgressComplete(id),
  };
}
