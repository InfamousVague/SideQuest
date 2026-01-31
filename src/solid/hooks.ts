import { useContext, createMemo, type Accessor } from 'solid-js';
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

  /** Whether initialization is complete (signal) */
  isReady: Accessor<boolean>;

  /** All registered bounties (signal) */
  bounties: Accessor<Bounty[]>;

  /** Set of unlocked bounty IDs (signal) */
  unlockedIds: Accessor<Set<string>>;

  /** Map of bounty IDs to progress records (signal) */
  progressMap: Accessor<Map<string, ProgressRecord>>;

  // Actions
  emit: (trigger: string, payload?: TriggerPayload) => Promise<TriggerResult>;
  unlock: (id: string) => Promise<{ unlocked: boolean; record: UnlockRecord }>;
  lock: (id: string) => Promise<boolean>;
  setProgress: (id: string, value: number) => Promise<ProgressRecord>;
  incrementProgress: (id: string, amount?: number) => Promise<{ previous: number; current: number; added: number }>;
  resetProgress: (id: string) => Promise<boolean>;
  resetAll: () => Promise<void>;
  register: (bounty: Bounty) => void;
  registerAll: (bounties: Bounty[]) => void;
  unregister: (id: string) => boolean;

  // Getters
  getBounty: (id: string) => Bounty | undefined;
  isUnlocked: (id: string) => boolean;
  getProgress: (id: string) => number;
  getProgressRecord: (id: string) => ProgressRecord | undefined;
  getUnlockedCount: () => number;
  isProgressComplete: (id: string) => boolean;
}

/**
 * Hook to access the full SideQuest context.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { emit, isReady, achievements } = useSideQuest();
 *
 *   return (
 *     <Show when={isReady()}>
 *       <button onClick={() => emit('button:click')}>
 *         Click me! ({achievements().length} achievements)
 *       </button>
 *     </Show>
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
 * Hook to get a single bounty with its reactive state.
 *
 * @example
 * ```tsx
 * function BountyCard(props: { id: string }) {
 *   const data = useBounty(() => props.id);
 *
 *   return (
 *     <Show when={data.bounty()}>
 *       <div classList={{ unlocked: data.isUnlocked() }}>
 *         <h3>{data.bounty()!.name}</h3>
 *         <Show when={data.target()}>
 *           <progress value={data.progress()} max={data.target()} />
 *         </Show>
 *       </div>
 *     </Show>
 *   );
 * }
 * ```
 */
export function useBounty(id: Accessor<string>): {
  bounty: Accessor<Bounty | undefined>;
  isUnlocked: Accessor<boolean>;
  progress: Accessor<number>;
  progressRecord: Accessor<ProgressRecord | undefined>;
  target: Accessor<number | undefined>;
  isComplete: Accessor<boolean>;
} {
  const { quest, unlockedIds, progressMap } = useSideQuest();

  const bounty = createMemo(() => quest.getBounty(id()));

  const isUnlocked = createMemo(() => unlockedIds().has(id()));

  const progress = createMemo(() => quest.getProgress(id()));

  const progressRecord = createMemo(() => progressMap().get(id()));

  const target = createMemo(() => {
    const b = bounty();
    if (!b) return undefined;
    if ('target' in b) return b.target;
    if ('tiers' in b) return Math.max(...b.tiers.map((t: { target: number }) => t.target));
    return undefined;
  });

  const isComplete = createMemo(() => quest.isProgressComplete(id()));

  return {
    bounty,
    isUnlocked,
    progress,
    progressRecord,
    target,
    isComplete,
  };
}

/**
 * Hook to get filtered bounties with reactive state.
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
 *   // By group
 *   const onboarding = useBountys({ group: 'onboarding' });
 *
 *   return (
 *     <For each={all()}>
 *       {(item) => (
 *         <div classList={{ unlocked: item.isUnlocked }}>
 *           {item.bounty.name}
 *         </div>
 *       )}
 *     </For>
 *   );
 * }
 * ```
 */
export function useBountys(options?: {
  unlocked?: boolean;
  group?: string;
  hideSecrets?: boolean;
}): Accessor<Array<{
  bounty: Bounty;
  isUnlocked: boolean;
  progress: number;
  progressRecord: ProgressRecord | undefined;
}>> {
  const { quest, bounties, unlockedIds, progressMap } = useSideQuest();

  return createMemo(() => {
    let filtered = bounties();

    if (options?.unlocked !== undefined) {
      filtered = filtered.filter((a) =>
        options.unlocked ? unlockedIds().has(a.id) : !unlockedIds().has(a.id)
      );
    }

    if (options?.group !== undefined) {
      filtered = filtered.filter((a) => a.group === options.group);
    }

    if (options?.hideSecrets) {
      filtered = filtered.filter((a) => !a.secret || unlockedIds().has(a.id));
    }

    return filtered.map((bounty) => ({
      bounty,
      isUnlocked: unlockedIds().has(bounty.id),
      progress: quest.getProgress(bounty.id),
      progressRecord: progressMap().get(bounty.id),
    }));
  });
}

/**
 * Hook to get unlocked achievement IDs.
 *
 * @example
 * ```tsx
 * function UnlockCounter() {
 *   const unlockedIds = useUnlocked();
 *   return <span>{unlockedIds().size} unlocked</span>;
 * }
 * ```
 */
export function useUnlocked(): Accessor<Set<string>> {
  const { unlockedIds } = useSideQuest();
  return unlockedIds;
}

/**
 * Hook to get progress for an achievement.
 *
 * @example
 * ```tsx
 * function ProgressBar(props: { id: string; target: number }) {
 *   const { current, record } = useProgress(() => props.id);
 *
 *   return (
 *     <div>
 *       <progress value={current()} max={props.target} />
 *       <span>{current()} / {props.target}</span>
 *     </div>
 *   );
 * }
 * ```
 */
export function useProgress(id: Accessor<string>): {
  current: Accessor<number>;
  record: Accessor<ProgressRecord | undefined>;
} {
  const { quest, progressMap } = useSideQuest();

  return {
    current: createMemo(() => quest.getProgress(id())),
    record: createMemo(() => progressMap().get(id())),
  };
}
