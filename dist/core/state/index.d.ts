/**
 * State management module for SideQuest.
 *
 * This module exports types and managers for persisted achievement state:
 * - UnlockManager: Handles achievement unlock state
 * - ProgressManager: Handles achievement progress state
 */
export * from './types.js';
export { UnlockManager, type UnlockResult, type UnlockManagerConfig } from './UnlockManager.js';
export { ProgressManager, type IncrementResult, type SetProgressOptions, type ProgressManagerConfig } from './ProgressManager.js';
//# sourceMappingURL=index.d.ts.map