/**
 * Vue 3 integration for SideQuest.
 *
 * @remarks
 * This module provides Vue 3 composables and a plugin for using SideQuest
 * in Vue applications. Import from 'sidequest/vue'.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useSideQuest } from 'sidequest/vue';
 *
 * const { emit, achievements, isReady } = useSideQuest();
 * </script>
 * ```
 *
 * @packageDocumentation
 */

export {
  createSideQuestPlugin,
  provideSideQuest,
  type SideQuestPluginOptions,
} from './plugin.js';

export {
  useSideQuest,
  useBounty,
  useBountys,
  useUnlocked,
  useProgress,
} from './composables.js';
