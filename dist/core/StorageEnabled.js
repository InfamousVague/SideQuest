/**
 * Base class that provides persistent storage capabilities.
 *
 * @remarks
 * Extend this class to create classes that automatically persist
 * their data using a storage adapter. The class handles loading
 * data on construction and provides a `save()` method for persistence.
 *
 * @example
 * ```typescript
 * class MyClass extends StorageEnabled {
 *   async setValue(key: string, value: unknown) {
 *     this.data[key] = value;
 *     await this.save();
 *   }
 * }
 * ```
 */
export class StorageEnabled {
    /** The storage adapter used for persistence */
    storage;
    /** The key used to store data in the storage adapter */
    storageKey;
    /**
     * Internal data store. Subclasses can read and modify this object,
     * then call `save()` to persist changes.
     */
    data = {};
    /**
     * A promise that resolves when the initial data load is complete.
     *
     * @remarks
     * Always await this promise before interacting with the instance
     * to ensure previously persisted data has been loaded.
     */
    ready;
    /**
     * Creates a new StorageEnabled instance.
     *
     * @param options - Configuration options
     * @param options.storage - The storage adapter to use
     * @param options.storageKey - Optional custom storage key (defaults to 'sidequest')
     */
    constructor(options) {
        this.storage = options.storage;
        this.storageKey = options.storageKey ?? 'sidequest';
        this.ready = this.load();
    }
    /**
     * Loads persisted data from storage.
     * @internal
     */
    async load() {
        const raw = await this.storage.get(this.storageKey);
        if (raw) {
            this.data = JSON.parse(raw);
        }
    }
    /**
     * Persists current data to storage.
     *
     * @remarks
     * Call this method after modifying `this.data` to persist changes.
     */
    async save() {
        await this.storage.set(this.storageKey, JSON.stringify(this.data));
    }
}
//# sourceMappingURL=StorageEnabled.js.map