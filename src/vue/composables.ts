import { inject, computed, type ComputedRef } from 'vue';
import { SIDEQUEST_KEY, type SideQuestState } from './plugin.js';
import type {
  Bounty,
  ProgressRecord,
  TriggerResult,
  TriggerPayload,
  UnlockRecord,
} from '../index.js';

/**
 * Composable to access the full SideQuest context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useSideQuest } from 'sidequest/vue';
 *
 * const { emit, isReady, bounties } = useSideQuest();
 *
 * async function handleClick() {
 *   await emit('button:click');
 * }
 * </script>
 * ```
 */
export function useSideQuest() {
  const state = inject(SIDEQUEST_KEY);
  if (!state) {
    throw new Error('useSideQuest must be used within a SideQuestProvider or after app.use(createSideQuestPlugin)');
  }

  const { quest, isReady, bounties, unlockedIds, progressMap } = state;

  return {
    // State (reactive refs)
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
      return result;
    },

    setProgress: (id: string, value: number): Promise<ProgressRecord> => {
      return quest.setProgress(id, value);
    },

    incrementProgress: (id: string, amount?: number): Promise<{ previous: number; current: number; added: number }> => {
      return quest.incrementProgress(id, amount);
    },

    resetProgress: (id: string): Promise<boolean> => {
      return quest.resetProgress(id);
    },

    resetAll: (): Promise<void> => {
      return quest.resetAll();
    },

    register: (bounty: Bounty): void => {
      quest.register(bounty);
    },

    registerAll: (bounties: Bounty[]): void => {
      quest.registerAll(bounties);
    },

    unregister: (id: string): boolean => {
      return quest.unregister(id);
    },

    // Getters
    getBounty: (id: string): Bounty | undefined => {
      return quest.getBounty(id);
    },

    isUnlocked: (id: string): boolean => {
      return quest.isUnlocked(id);
    },

    getProgress: (id: string): number => {
      return quest.getProgress(id);
    },

    getProgressRecord: (id: string): ProgressRecord | undefined => {
      return quest.getProgressRecord(id);
    },

    getUnlockedCount: (): number => {
      return quest.getUnlockedCount();
    },

    isProgressComplete: (id: string): boolean => {
      return quest.isProgressComplete(id);
    },
  };
}

/**
 * Composable to get a single bounty with reactive state.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useBounty } from 'sidequest/vue';
 *
 * const { bounty, isUnlocked, progress, target } = useBounty('my-bounty');
 * </script>
 *
 * <template>
 *   <div v-if="bounty" :class="{ unlocked: isUnlocked }">
 *     <h3>{{ bounty.name }}</h3>
 *     <progress v-if="target" :value="progress" :max="target" />
 *   </div>
 * </template>
 * ```
 */
export function useBounty(id: string): {
  bounty: ComputedRef<Bounty | undefined>;
  isUnlocked: ComputedRef<boolean>;
  progress: ComputedRef<number>;
  progressRecord: ComputedRef<ProgressRecord | undefined>;
  target: ComputedRef<number | undefined>;
  isComplete: ComputedRef<boolean>;
} {
  const { quest, unlockedIds, progressMap } = useSideQuest();

  const bounty = computed(() => quest.getBounty(id));

  const isUnlocked = computed(() => unlockedIds.value.has(id));

  const progress = computed(() => quest.getProgress(id));

  const progressRecord = computed(() => progressMap.value.get(id));

  const target = computed(() => {
    const b = bounty.value;
    if (!b) return undefined;
    if ('target' in b) return b.target;
    if ('tiers' in b) return Math.max(...b.tiers.map((t: { target: number }) => t.target));
    return undefined;
  });

  const isComplete = computed(() => quest.isProgressComplete(id));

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
 * Composable to get filtered bounties with reactive state.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useBountys } from 'sidequest/vue';
 *
 * // All bounties
 * const all = useBountys();
 *
 * // Only unlocked
 * const unlocked = useBountys({ unlocked: true });
 *
 * // By group
 * const onboarding = useBountys({ group: 'onboarding' });
 * </script>
 * ```
 */
export function useBountys(options?: {
  unlocked?: boolean;
  group?: string;
  hideSecrets?: boolean;
}): ComputedRef<Array<{
  bounty: Bounty;
  isUnlocked: boolean;
  progress: number;
  progressRecord: ProgressRecord | undefined;
}>> {
  const { quest, bounties, unlockedIds, progressMap } = useSideQuest();

  return computed(() => {
    let filtered = bounties.value;

    if (options?.unlocked !== undefined) {
      filtered = filtered.filter((a) =>
        options.unlocked ? unlockedIds.value.has(a.id) : !unlockedIds.value.has(a.id)
      );
    }

    if (options?.group !== undefined) {
      filtered = filtered.filter((a) => a.group === options.group);
    }

    if (options?.hideSecrets) {
      filtered = filtered.filter((a) => !a.secret || unlockedIds.value.has(a.id));
    }

    return filtered.map((bounty) => ({
      bounty,
      isUnlocked: unlockedIds.value.has(bounty.id),
      progress: quest.getProgress(bounty.id),
      progressRecord: progressMap.value.get(bounty.id),
    }));
  });
}

/**
 * Composable to get unlocked achievement IDs.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useUnlocked } from 'sidequest/vue';
 *
 * const unlockedIds = useUnlocked();
 * </script>
 *
 * <template>
 *   <span>{{ unlockedIds.size }} unlocked</span>
 * </template>
 * ```
 */
export function useUnlocked() {
  const { unlockedIds } = useSideQuest();
  return unlockedIds;
}

/**
 * Composable to get progress for an achievement.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useProgress } from 'sidequest/vue';
 *
 * const { current, record } = useProgress('my-achievement');
 * </script>
 * ```
 */
export function useProgress(id: string): {
  current: ComputedRef<number>;
  record: ComputedRef<ProgressRecord | undefined>;
} {
  const { quest, progressMap } = useSideQuest();

  return {
    current: computed(() => quest.getProgress(id)),
    record: computed(() => progressMap.value.get(id)),
  };
}
