/**
 * React integration for SideQuest.
 *
 * @remarks
 * This module provides React Context and hooks for using SideQuest
 * in React applications. Import from 'sidequest/react'.
 *
 * @example
 * ```tsx
 * import { SideQuestProvider, useSideQuest } from 'sidequest/react';
 * import { localStorageAdapter } from 'sidequest';
 *
 * function App() {
 *   return (
 *     <SideQuestProvider storage={localStorageAdapter}>
 *       <MyComponent />
 *     </SideQuestProvider>
 *   );
 * }
 * ```
 *
 * @packageDocumentation
 */

export {
  SideQuestProvider,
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
