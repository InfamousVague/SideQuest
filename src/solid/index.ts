/**
 * Solid.js integration for SideQuest.
 *
 * @remarks
 * This module provides Solid.js context and hooks for using SideQuest
 * in Solid applications. Import from 'sidequest/solid'.
 *
 * @example
 * ```tsx
 * import { SideQuestContext, createSideQuestContext, useSideQuest } from 'sidequest/solid';
 * import { localStorageAdapter } from 'sidequest';
 *
 * function App(props) {
 *   const context = createSideQuestContext({
 *     storage: localStorageAdapter,
 *     achievements: myAchievements,
 *   });
 *
 *   return (
 *     <SideQuestContext.Provider value={context}>
 *       {props.children}
 *     </SideQuestContext.Provider>
 *   );
 * }
 * ```
 *
 * @packageDocumentation
 */

export {
  SideQuestContext,
  createSideQuestContext,
  type SideQuestProviderProps,
} from './SideQuestProvider.js';

export {
  useSideQuest,
  useBounty,
  useBountys,
  useUnlocked,
  useProgress,
  type SideQuestContextValue,
} from './hooks.js';
