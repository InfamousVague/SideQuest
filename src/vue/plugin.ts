import { ref, provide, type App, type InjectionKey } from 'vue';
import { SideQuest } from '../index.js';
import type {
  Bounty,
  ProgressRecord,
  StorageAdapter,
  UnlockRecord,
} from '../index.js';

/**
 * Options for the SideQuest Vue plugin.
 */
export interface SideQuestPluginOptions {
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
 * SideQuest state provided via Vue's provide/inject.
 */
export interface SideQuestState {
  /** The underlying SideQuest instance */
  quest: SideQuest;
  /** Whether initialization is complete */
  isReady: import('vue').Ref<boolean>;
  /** All registered bounties */
  bounties: import('vue').Ref<Bounty[]>;
  /** Set of unlocked bounty IDs */
  unlockedIds: import('vue').Ref<Set<string>>;
  /** Map of bounty IDs to progress records */
  progressMap: import('vue').Ref<Map<string, ProgressRecord>>;
}

/**
 * Injection key for SideQuest state.
 */
export const SIDEQUEST_KEY: InjectionKey<SideQuestState> = Symbol('sidequest');

/**
 * Creates a Vue plugin for SideQuest.
 *
 * @example
 * ```typescript
 * import { createApp } from 'vue';
 * import { createSideQuestPlugin } from 'sidequest/vue';
 * import { localStorageAdapter } from 'sidequest';
 *
 * const app = createApp(App);
 * app.use(createSideQuestPlugin({
 *   storage: localStorageAdapter,
 *   bounties: myBounties,
 * }));
 * app.mount('#app');
 * ```
 */
export function createSideQuestPlugin(options: SideQuestPluginOptions) {
  return {
    install(app: App) {
      const state = createSideQuestState(options);
      app.provide(SIDEQUEST_KEY, state);
    },
  };
}

/**
 * Provides SideQuest state to child components.
 * Use this in a parent component instead of the plugin.
 *
 * @example
 * ```vue
 * <script setup>
 * import { provideSideQuest } from 'sidequest/vue';
 * import { localStorageAdapter } from 'sidequest';
 *
 * provideSideQuest({
 *   storage: localStorageAdapter,
 *   bounties: myBounties,
 * });
 * </script>
 * ```
 */
export function provideSideQuest(options: SideQuestPluginOptions): SideQuestState {
  const state = createSideQuestState(options);
  provide(SIDEQUEST_KEY, state);
  return state;
}

/**
 * Creates the reactive SideQuest state.
 * @internal
 */
function createSideQuestState(options: SideQuestPluginOptions): SideQuestState {
  const quest = new SideQuest({
    storage: options.storage,
    ...(options.storageKey && { storageKey: options.storageKey }),
  });

  const isReady = ref(false);
  const bounties = ref<Bounty[]>([]);
  const unlockedIds = ref<Set<string>>(new Set());
  const progressMap = ref<Map<string, ProgressRecord>>(new Map());

  // Initialize
  quest.ready.then(() => {
    if (options.bounties) {
      quest.registerAll(options.bounties);
    }

    bounties.value = quest.getAllBounties();
    unlockedIds.value = new Set(quest.getUnlockedBounties().map((a) => a.id));

    const progress = new Map<string, ProgressRecord>();
    for (const b of quest.getAllBounties()) {
      const record = quest.getProgressRecord(b.id);
      if (record) {
        progress.set(b.id, record);
      }
    }
    progressMap.value = progress;

    isReady.value = true;
  });

  // Subscribe to events
  quest.on('unlock', ({ bounty, record }) => {
    unlockedIds.value = new Set([...unlockedIds.value, bounty.id]);
    options.onUnlock?.(bounty, record);
  });

  quest.on('progress', ({ bounty, record, previous }) => {
    progressMap.value = new Map(progressMap.value).set(bounty.id, record);
    options.onProgress?.(bounty, record, previous);
  });

  return {
    quest,
    isReady,
    bounties,
    unlockedIds,
    progressMap,
  };
}
