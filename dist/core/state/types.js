/**
 * State type definitions for persisted achievement data.
 *
 * These types define the shape of data stored via StorageAdapter.
 * Achievement definitions live in memory; only state is persisted.
 */
/**
 * Creates an empty initial state.
 */
export function createInitialState() {
    return {
        unlocks: {},
        progress: {},
    };
}
/**
 * Type guard to check if a value is a valid SideQuestState.
 */
export function isSideQuestState(value) {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const obj = value;
    return (typeof obj.unlocks === 'object' &&
        obj.unlocks !== null &&
        typeof obj.progress === 'object' &&
        obj.progress !== null);
}
/**
 * Ensures the state object has all required properties.
 * Migrates older state formats if necessary.
 */
export function normalizeState(data) {
    return {
        unlocks: typeof data.unlocks === 'object' && data.unlocks !== null
            ? data.unlocks
            : {},
        progress: typeof data.progress === 'object' && data.progress !== null
            ? data.progress
            : {},
    };
}
//# sourceMappingURL=types.js.map