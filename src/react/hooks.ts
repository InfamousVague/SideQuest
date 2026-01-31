import { useContext, useMemo } from 'react';
import { SideQuestContext } from './SideQuestProvider.js';
import type { SideQuest } from '../index.js';
import type {
  Bounty,
  ProgressRecord,
  TriggerResult,
  TriggerPayload,
  UnlockRecord,
} from '../index.js';

/**
 * Context value provided by SideQuestProvider.
 */
export interface SideQuestContextValue {
  /** The underlying SideQuest instance */
  quest: SideQuest;

  /** All registered bounties */
  bounties: Bounty[];

  /** Set of unlocked bounty IDs (reactive) */
  unlockedIds: Set<string>;

  /** Map of bounty IDs to progress records (reactive) */
  progressMap: Map<string, ProgressRecord>;

  /** Whether the provider has finished initializing */
  isReady: boolean;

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
}

/**
 * Hook to access the full SideQuest context.
 *
 * @remarks
 * Must be used within a SideQuestProvider.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { emit, isReady, achievements } = useSideQuest();
 *
 *   if (!isReady) return <Loading />;
 *
 *   return (
 *     <button onClick={() => emit('button:click')}>
 *       Click me! ({achievements.length} achievements available)
 *     </button>
 *   );
 * }
 * ```
 */
export function useSideQuest(): SideQuestContextValue {
  const context = useContext(SideQuestContext);
  if (!context) {
    throw new Error('useSideQuest must be used within a SideQuestProvider');
  }
  return context;
}

/**
 * Hook to get a single bounty with its unlock and progress state.
 *
 * @param id - Bounty ID
 * @returns Bounty data with reactive state, or undefined if not found
 *
 * @example
 * ```tsx
 * function BountyCard({ id }: { id: string }) {
 *   const data = useBounty(id);
 *
 *   if (!data) return null;
 *
 *   return (
 *     <div className={data.isUnlocked ? 'unlocked' : 'locked'}>
 *       <h3>{data.bounty.name}</h3>
 *       {data.target && (
 *         <progress value={data.progress} max={data.target} />
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function useBounty(id: string): {
  /** The bounty definition */
  bounty: Bounty;
  /** Whether the bounty is unlocked */
  isUnlocked: boolean;
  /** Current progress value */
  progress: number;
  /** Full progress record with timestamps */
  progressRecord: ProgressRecord | undefined;
  /** Target value (if applicable) */
  target: number | undefined;
  /** Whether progress has reached the target */
  isComplete: boolean;
} | undefined {
  const { getBounty, unlockedIds, progressMap, isProgressComplete, getProgress } = useSideQuest();

  return useMemo(() => {
    const bounty = getBounty(id);
    if (!bounty) return undefined;

    const target = 'target' in bounty ? bounty.target :
                   'tiers' in bounty ? Math.max(...bounty.tiers.map((t: { target: number }) => t.target)) :
                   undefined;

    return {
      bounty,
      isUnlocked: unlockedIds.has(id),
      progress: getProgress(id),
      progressRecord: progressMap.get(id),
      target,
      isComplete: isProgressComplete(id),
    };
  }, [id, getBounty, unlockedIds, progressMap, isProgressComplete, getProgress]);
}

/**
 * Hook to get all bounties with their state.
 *
 * @param options - Filter options
 * @returns Array of bounties with their state
 *
 * @example
 * ```tsx
 * function BountyList() {
 *   // All bounties
 *   const all = useBountys();
 *
 *   // Only unlocked
 *   const unlocked = useBountys({ unlocked: true });
 *
 *   // Only locked (not yet unlocked)
 *   const locked = useBountys({ unlocked: false });
 *
 *   // By group
 *   const onboarding = useBountys({ group: 'onboarding' });
 *
 *   return (
 *     <div>
 *       {all.map(({ bounty, isUnlocked }) => (
 *         <div key={bounty.id}>
 *           {bounty.name} - {isUnlocked ? 'Unlocked' : 'Locked'}
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useBountys(options?: {
  /** Filter by unlock status */
  unlocked?: boolean;
  /** Filter by group */
  group?: string;
  /** Exclude secret bounties that are not unlocked */
  hideSecrets?: boolean;
}): Array<{
  bounty: Bounty;
  isUnlocked: boolean;
  progress: number;
  progressRecord: ProgressRecord | undefined;
}> {
  const { bounties, unlockedIds, progressMap, getProgress } = useSideQuest();

  return useMemo(() => {
    let filtered = bounties;

    if (options?.unlocked !== undefined) {
      filtered = filtered.filter((a) =>
        options.unlocked ? unlockedIds.has(a.id) : !unlockedIds.has(a.id)
      );
    }

    if (options?.group !== undefined) {
      filtered = filtered.filter((a) => a.group === options.group);
    }

    if (options?.hideSecrets) {
      filtered = filtered.filter((a) => !a.secret || unlockedIds.has(a.id));
    }

    return filtered.map((bounty) => ({
      bounty,
      isUnlocked: unlockedIds.has(bounty.id),
      progress: getProgress(bounty.id),
      progressRecord: progressMap.get(bounty.id),
    }));
  }, [bounties, unlockedIds, progressMap, getProgress, options?.unlocked, options?.group, options?.hideSecrets]);
}

/**
 * Hook to get unlocked achievement IDs.
 *
 * @returns Set of unlocked achievement IDs (reactive)
 *
 * @example
 * ```tsx
 * function UnlockCounter() {
 *   const unlockedIds = useUnlocked();
 *   return <span>{unlockedIds.size} unlocked</span>;
 * }
 * ```
 */
export function useUnlocked(): Set<string> {
  const { unlockedIds } = useSideQuest();
  return unlockedIds;
}

/**
 * Hook to get progress for an achievement.
 *
 * @param id - Bounty ID
 * @returns Current progress value and record
 *
 * @example
 * ```tsx
 * function ProgressBar({ id, target }: { id: string; target: number }) {
 *   const { current, record } = useProgress(id);
 *   return (
 *     <div>
 *       <progress value={current} max={target} />
 *       <span>{current} / {target}</span>
 *     </div>
 *   );
 * }
 * ```
 */
export function useProgress(id: string): {
  /** Current progress value */
  current: number;
  /** Full progress record with timestamps */
  record: ProgressRecord | undefined;
} {
  const { progressMap, getProgress } = useSideQuest();

  return useMemo(
    () => ({
      current: getProgress(id),
      record: progressMap.get(id),
    }),
    [id, progressMap, getProgress]
  );
}
