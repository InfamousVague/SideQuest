/**
 * Svelte integration for SideQuest.
 *
 * @remarks
 * This module provides Svelte stores for using SideQuest
 * in Svelte applications. Import from 'sidequest/svelte'.
 *
 * @example
 * ```svelte
 * <script>
 *   import { createSideQuestStore } from 'sidequest/svelte';
 *   import { localStorageAdapter } from 'sidequest';
 *
 *   const quest = createSideQuestStore({
 *     storage: localStorageAdapter,
 *     achievements: myAchievements,
 *   });
 *
 *   const { isReady, achievements, emit } = quest;
 * </script>
 *
 * {#if $isReady}
 *   <button on:click={() => emit('button:click')}>
 *     Click me! ({$achievements.length} achievements)
 *   </button>
 * {/if}
 * ```
 *
 * @packageDocumentation
 */

export {
  createSideQuestStore,
  type SideQuestStoreOptions,
  type SideQuestStore,
} from './store.js';

export {
  setContext as setSideQuestContext,
  getContext as getSideQuestContext,
  SIDEQUEST_CONTEXT_KEY,
} from './context.js';
