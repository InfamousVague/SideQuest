import type {
  EventEmitter,
  SideQuestEventMap,
  SideQuestEventName,
  EventListener,
  Unsubscribe,
} from '../../core/index.js';

export class SideQuestEventsService {
  constructor(private readonly emitter: EventEmitter<SideQuestEventMap>) {}

  on<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe {
    return this.emitter.on(event, listener);
  }

  once<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): Unsubscribe {
    return this.emitter.once(event, listener);
  }

  off<K extends SideQuestEventName>(event: K, listener: EventListener<SideQuestEventMap[K]>): boolean {
    return this.emitter.off(event, listener);
  }

  removeAll(event?: SideQuestEventName): void {
    this.emitter.removeAllListeners(event);
  }
}
