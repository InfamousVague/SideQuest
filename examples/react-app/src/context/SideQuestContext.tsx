import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import {
  SideQuest,
  createMemoryAdapter,
  localStorageAdapter,
  type Achievement,
  type ProgressRecord,
  type TriggerResult,
  type TriggerPayload,
} from 'sidequest';
import { achievements } from '../achievements/definitions';

interface Toast {
  id: string;
  achievement: Achievement;
  type: 'unlock' | 'progress';
  message: string;
}

export type AdapterType = 'memory' | 'localStorage';

function createAdapter(type: AdapterType) {
  return type === 'localStorage' ? localStorageAdapter : createMemoryAdapter();
}

interface SideQuestContextValue {
  quest: SideQuest;
  achievements: Achievement[];
  unlockedIds: Set<string>;
  progress: Map<string, number>;
  toasts: Toast[];
  isReady: boolean;
  adapterType: AdapterType;

  // Actions
  emit: (trigger: string, payload?: TriggerPayload) => Promise<TriggerResult>;
  unlock: (id: string) => Promise<void>;
  setProgress: (id: string, value: number) => Promise<void>;
  incrementProgress: (id: string, amount?: number) => Promise<void>;
  resetAll: () => Promise<void>;
  dismissToast: (id: string) => void;
  switchAdapter: (type: AdapterType) => Promise<void>;

  // Getters
  getAchievement: (id: string) => Achievement | undefined;
  isUnlocked: (id: string) => boolean;
  getProgress: (id: string) => number;
  getProgressRecord: (id: string) => ProgressRecord | undefined;
  getUnlockedCount: () => number;
}

const SideQuestContext = createContext<SideQuestContextValue | null>(null);

export function SideQuestProvider({ children }: { children: React.ReactNode }) {
  const [adapterType, setAdapterType] = useState<AdapterType>('memory');
  const [quest, setQuest] = useState(() => new SideQuest({ storage: createAdapter('memory') }));
  const [isReady, setIsReady] = useState(false);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<Map<string, number>>(new Map());
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Initialize or reinitialize when quest changes
  useEffect(() => {
    const init = async () => {
      setIsReady(false);
      await quest.ready;
      quest.registerAll(achievements);
      setAllAchievements(quest.getAllAchievements());

      // Sync unlocked state from storage
      const unlocked = quest.getUnlockedAchievements();
      setUnlockedIds(new Set(unlocked.map(a => a.id)));

      // Sync progress state from storage
      const progressMap = new Map<string, number>();
      for (const achievement of quest.getAllAchievements()) {
        const p = quest.getProgress(achievement.id);
        if (p > 0) progressMap.set(achievement.id, p);
      }
      setProgress(progressMap);

      setIsReady(true);
    };
    init();
  }, [quest]);

  // Listen for events
  useEffect(() => {
    if (!isReady) return;

    const unsubUnlock = quest.on('unlock', ({ achievement }) => {
      setUnlockedIds((prev) => new Set([...prev, achievement.id]));

      // Show toast
      const toast: Toast = {
        id: `${achievement.id}-${Date.now()}`,
        achievement,
        type: 'unlock',
        message: `Achievement Unlocked: ${achievement.name}`,
      };
      setToasts((prev) => [...prev, toast]);

      // Auto-dismiss after 5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 5000);
    });

    const unsubProgress = quest.on('progress', ({ achievement, record }) => {
      setProgress((prev) => new Map(prev).set(achievement.id, record.current));
    });

    return () => {
      unsubUnlock();
      unsubProgress();
    };
  }, [quest, isReady]);

  // Actions
  const emit = useCallback(
    async (trigger: string, payload?: TriggerPayload) => {
      return quest.emit(trigger, payload);
    },
    [quest]
  );

  const unlock = useCallback(
    async (id: string) => {
      await quest.unlock(id);
    },
    [quest]
  );

  const setProgressAction = useCallback(
    async (id: string, value: number) => {
      await quest.setProgress(id, value);
    },
    [quest]
  );

  const incrementProgress = useCallback(
    async (id: string, amount?: number) => {
      await quest.incrementProgress(id, amount);
    },
    [quest]
  );

  const resetAll = useCallback(async () => {
    await quest.resetAll();
    setUnlockedIds(new Set());
    setProgress(new Map());
  }, [quest]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const switchAdapter = useCallback(async (type: AdapterType) => {
    if (type === adapterType) return;
    setAdapterType(type);
    setQuest(new SideQuest({ storage: createAdapter(type) }));
  }, [adapterType]);

  // Getters
  const getAchievement = useCallback(
    (id: string) => quest.getAchievement(id),
    [quest]
  );

  const isUnlocked = useCallback(
    (id: string) => quest.isUnlocked(id),
    [quest]
  );

  const getProgress = useCallback(
    (id: string) => quest.getProgress(id),
    [quest]
  );

  const getProgressRecord = useCallback(
    (id: string) => quest.getProgressRecord(id),
    [quest]
  );

  const getUnlockedCount = useCallback(
    () => quest.getUnlockedCount(),
    [quest]
  );

  const value = useMemo<SideQuestContextValue>(
    () => ({
      quest,
      achievements: allAchievements,
      unlockedIds,
      progress,
      toasts,
      isReady,
      adapterType,
      emit,
      unlock,
      setProgress: setProgressAction,
      incrementProgress,
      resetAll,
      dismissToast,
      switchAdapter,
      getAchievement,
      isUnlocked,
      getProgress,
      getProgressRecord,
      getUnlockedCount,
    }),
    [
      quest,
      allAchievements,
      unlockedIds,
      progress,
      toasts,
      isReady,
      adapterType,
      emit,
      unlock,
      setProgressAction,
      incrementProgress,
      resetAll,
      dismissToast,
      switchAdapter,
      getAchievement,
      isUnlocked,
      getProgress,
      getProgressRecord,
      getUnlockedCount,
    ]
  );

  return (
    <SideQuestContext.Provider value={value}>
      {children}
    </SideQuestContext.Provider>
  );
}

export function useSideQuest() {
  const context = useContext(SideQuestContext);
  if (!context) {
    throw new Error('useSideQuest must be used within a SideQuestProvider');
  }
  return context;
}
