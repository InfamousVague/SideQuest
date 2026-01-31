import type {
  BountyRegistry,
  EventEmitter,
  ExportedState,
  ImportOptions,
  ImportResult,
  SideQuestEventMap,
  SideQuestState,
} from '../../core/index.js';

interface ImportExportDependencies {
  registry: BountyRegistry;
  events: EventEmitter<SideQuestEventMap>;
  ensureState(): SideQuestState;
  saveState(): Promise<void>;
  exportVersion: number;
}

export class SideQuestImportExportService {
  constructor(private readonly deps: ImportExportDependencies) {}

  exportState(): ExportedState {
    const state = this.deps.ensureState();

    return {
      version: this.deps.exportVersion,
      exportedAt: Date.now(),
      unlocks: { ...state.unlocks },
      progress: { ...state.progress },
    };
  }

  exportStateJSON(): string {
    return JSON.stringify(this.exportState());
  }

  async importState(exportedState: ExportedState, options: ImportOptions = {}): Promise<ImportResult> {
    const { merge = false, skipValidation = false } = options;
    const errors: string[] = [];

    if (typeof exportedState.version !== 'number') {
      return {
        imported: false,
        unlocksImported: 0,
        progressImported: 0,
        errors: ['Invalid export: missing version'],
      };
    }

    if (!exportedState.unlocks || typeof exportedState.unlocks !== 'object') {
      return {
        imported: false,
        unlocksImported: 0,
        progressImported: 0,
        errors: ['Invalid export: missing or invalid unlocks'],
      };
    }

    if (!exportedState.progress || typeof exportedState.progress !== 'object') {
      return {
        imported: false,
        unlocksImported: 0,
        progressImported: 0,
        errors: ['Invalid export: missing or invalid progress'],
      };
    }

    const state = this.deps.ensureState();
    let unlocksImported = 0;
    let progressImported = 0;

    for (const [id, record] of Object.entries(exportedState.unlocks)) {
      if (!skipValidation && !this.deps.registry.has(id)) {
        errors.push(`Unknown bounty ID in unlocks: ${id}`);
        continue;
      }

      if (merge && state.unlocks[id]) {
        continue;
      }

      state.unlocks[id] = record;
      unlocksImported++;
    }

    for (const [id, record] of Object.entries(exportedState.progress)) {
      if (!skipValidation && !this.deps.registry.has(id)) {
        errors.push(`Unknown bounty ID in progress: ${id}`);
        continue;
      }

      if (merge && state.progress[id]) {
        continue;
      }

      state.progress[id] = record;
      progressImported++;
    }

    if (!merge) {
      for (const id of Object.keys(state.unlocks)) {
        if (!(id in exportedState.unlocks)) {
          delete state.unlocks[id];
        }
      }
      for (const id of Object.keys(state.progress)) {
        if (!(id in exportedState.progress)) {
          delete state.progress[id];
        }
      }
    }

    await this.deps.saveState();

    const result: ImportResult = {
      imported: true,
      unlocksImported,
      progressImported,
      errors: errors.length > 0 ? errors : undefined,
    };

    this.deps.events.emit('stateImported', { result });

    return result;
  }

  async importStateJSON(json: string, options: ImportOptions = {}): Promise<ImportResult> {
    try {
      const exportedState = JSON.parse(json) as ExportedState;
      return this.importState(exportedState, options);
    } catch (error) {
      return {
        imported: false,
        unlocksImported: 0,
        progressImported: 0,
        errors: [`Failed to parse JSON: ${error instanceof Error ? error.message : String(error)}`],
      };
    }
  }
}
