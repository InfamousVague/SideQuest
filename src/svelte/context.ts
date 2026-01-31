import { getContext as svelteGetContext, setContext as svelteSetContext } from 'svelte';
import type { SideQuestStore, SideQuestStoreOptions } from './store.js';
import { createSideQuestStore } from './store.js';

/**
 * Context key for SideQuest store.
 */
export const SIDEQUEST_CONTEXT_KEY = Symbol('sidequest');

/**
 * Sets up SideQuest in Svelte context.
 * Call this in a parent component to make the store available to children.
 *
 * @example
 * ```svelte
 * <!-- App.svelte -->
 * <script>
 *   import { setSideQuestContext } from 'sidequest/svelte';
 *   import { localStorageAdapter } from 'sidequest';
 *
 *   setSideQuestContext({
 *     storage: localStorageAdapter,
 *     achievements: myAchievements,
 *   });
 * </script>
 *
 * <slot />
 * ```
 */
export function setContext(options: SideQuestStoreOptions): SideQuestStore {
  const store = createSideQuestStore(options);
  svelteSetContext(SIDEQUEST_CONTEXT_KEY, store);
  return store;
}

/**
 * Gets the SideQuest store from Svelte context.
 * Must be called in a component that is a descendant of a component that called setContext.
 *
 * @example
 * ```svelte
 * <!-- ChildComponent.svelte -->
 * <script>
 *   import { getSideQuestContext } from 'sidequest/svelte';
 *
 *   const { isReady, achievements, emit } = getSideQuestContext();
 * </script>
 *
 * {#if $isReady}
 *   <button on:click={() => emit('action')}>Click</button>
 * {/if}
 * ```
 */
export function getContext(): SideQuestStore {
  const store = svelteGetContext<SideQuestStore>(SIDEQUEST_CONTEXT_KEY);
  if (!store) {
    throw new Error('getSideQuestContext must be used within a component that has called setSideQuestContext');
  }
  return store;
}
