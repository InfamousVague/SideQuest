import React, {
  createContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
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
   * React children to render.
   */
  children: React.ReactNode;

  /**
   * Storage adapter for persistence.
   * @example localStorageAdapter or createMemoryAdapter()
   */
  storage: StorageAdapter;

  /**
   * Bounties to register on initialization.
   * Can also be registered later via the context.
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
 * @internal
 */
export const SideQuestContext = createContext<SideQuestContextValue | null>(null);

/**
 * Provider component for SideQuest.
 *
 * @remarks
 * Wrap your app with this provider to use SideQuest hooks.
 * The provider handles initialization, state synchronization,
 * and event subscriptions automatically.
 *
 * @example
 * ```tsx
 * import { SideQuestProvider } from 'sidequest/react';
 * import { localStorageAdapter } from 'sidequest';
 * import { bounties } from './bounties';
 *
 * function App() {
 *   return (
 *     <SideQuestProvider
 *       storage={localStorageAdapter}
 *       bounties={bounties}
 *       onUnlock={(b) => console.log(`Unlocked: ${b.name}`)}
 *     >
 *       <MyApp />
 *     </SideQuestProvider>
 *   );
 * }
 * ```
 */
export function SideQuestProvider({
  children,
  storage,
  bounties: initialBounties,
  storageKey,
  onUnlock,
  onProgress,
}: SideQuestProviderProps) {
  // Create SideQuest instance
  const questRef = useRef<SideQuest | null>(null);
  if (!questRef.current) {
    questRef.current = new SideQuest({
      storage,
      ...(storageKey && { storageKey }),
    });
  }
  const quest = questRef.current;

  // State
  const [isReady, setIsReady] = useState(false);
  const [allBounties, setAllBounties] = useState<Bounty[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [progressMap, setProgressMap] = useState<Map<string, ProgressRecord>>(new Map());

  // Store callbacks in refs to avoid effect re-runs
  const onUnlockRef = useRef(onUnlock);
  const onProgressRef = useRef(onProgress);
  onUnlockRef.current = onUnlock;
  onProgressRef.current = onProgress;

  // Initialize
  useEffect(() => {
    const init = async () => {
      await quest.ready;

      // Register initial bounties
      if (initialBounties) {
        quest.registerAll(initialBounties);
      }

      // Sync state from storage
      setAllBounties(quest.getAllBounties());
      setUnlockedIds(new Set(quest.getUnlockedBounties().map((a) => a.id)));

      // Sync progress
      const progress = new Map<string, ProgressRecord>();
      for (const bounty of quest.getAllBounties()) {
        const record = quest.getProgressRecord(bounty.id);
        if (record) {
          progress.set(bounty.id, record);
        }
      }
      setProgressMap(progress);

      setIsReady(true);
    };

    init();
  }, [quest, initialBounties]);

  // Subscribe to events
  useEffect(() => {
    if (!isReady) return;

    const unsubUnlock = quest.on('unlock', ({ bounty, record }) => {
      setUnlockedIds((prev) => new Set([...prev, bounty.id]));
      onUnlockRef.current?.(bounty, record);
    });

    const unsubProgress = quest.on('progress', ({ bounty, record, previous }) => {
      setProgressMap((prev) => new Map(prev).set(bounty.id, record));
      onProgressRef.current?.(bounty, record, previous);
    });

    return () => {
      unsubUnlock();
      unsubProgress();
    };
  }, [quest, isReady]);

  // Actions
  const emit = useCallback(
    (trigger: string, payload?: TriggerPayload): Promise<TriggerResult> => {
      return quest.emit(trigger, payload);
    },
    [quest]
  );

  const unlock = useCallback(
    (id: string): Promise<{ unlocked: boolean; record: UnlockRecord }> => {
      return quest.unlock(id);
    },
    [quest]
  );

  const lock = useCallback(
    async (id: string): Promise<boolean> => {
      const result = await quest.lock(id);
      if (result) {
        setUnlockedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
      return result;
    },
    [quest]
  );

  const setProgress = useCallback(
    (id: string, value: number): Promise<ProgressRecord> => {
      return quest.setProgress(id, value);
    },
    [quest]
  );

  const incrementProgress = useCallback(
    (id: string, amount?: number): Promise<{ previous: number; current: number; added: number }> => {
      return quest.incrementProgress(id, amount);
    },
    [quest]
  );

  const resetProgress = useCallback(
    (id: string): Promise<boolean> => {
      return quest.resetProgress(id);
    },
    [quest]
  );

  const resetAll = useCallback(async (): Promise<void> => {
    await quest.resetAll();
    setUnlockedIds(new Set());
    setProgressMap(new Map());
  }, [quest]);

  const register = useCallback(
    (bounty: Bounty): void => {
      quest.register(bounty);
      setAllBounties(quest.getAllBounties());
    },
    [quest]
  );

  const registerAll = useCallback(
    (bounties: Bounty[]): void => {
      quest.registerAll(bounties);
      setAllBounties(quest.getAllBounties());
    },
    [quest]
  );

  const unregister = useCallback(
    (id: string): boolean => {
      const result = quest.unregister(id);
      if (result) {
        setAllBounties(quest.getAllBounties());
      }
      return result;
    },
    [quest]
  );

  // Getters (memoized to avoid unnecessary re-renders)
  const getBounty = useCallback(
    (id: string): Bounty | undefined => quest.getBounty(id),
    [quest]
  );

  const isUnlocked = useCallback(
    (id: string): boolean => quest.isUnlocked(id),
    [quest]
  );

  const getProgress = useCallback(
    (id: string): number => quest.getProgress(id),
    [quest]
  );

  const getProgressRecord = useCallback(
    (id: string): ProgressRecord | undefined => quest.getProgressRecord(id),
    [quest]
  );

  const getUnlockedCount = useCallback(
    (): number => quest.getUnlockedCount(),
    [quest]
  );

  const isProgressComplete = useCallback(
    (id: string): boolean => quest.isProgressComplete(id),
    [quest]
  );

  // Context value
  const value = useMemo<SideQuestContextValue>(
    () => ({
      quest,
      bounties: allBounties,
      unlockedIds,
      progressMap,
      isReady,

      // Actions
      emit,
      unlock,
      lock,
      setProgress,
      incrementProgress,
      resetProgress,
      resetAll,
      register,
      registerAll,
      unregister,

      // Getters
      getBounty,
      isUnlocked,
      getProgress,
      getProgressRecord,
      getUnlockedCount,
      isProgressComplete,
    }),
    [
      quest,
      allBounties,
      unlockedIds,
      progressMap,
      isReady,
      emit,
      unlock,
      lock,
      setProgress,
      incrementProgress,
      resetProgress,
      resetAll,
      register,
      registerAll,
      unregister,
      getBounty,
      isUnlocked,
      getProgress,
      getProgressRecord,
      getUnlockedCount,
      isProgressComplete,
    ]
  );

  return (
    <SideQuestContext.Provider value={value}>
      {children}
    </SideQuestContext.Provider>
  );
}
