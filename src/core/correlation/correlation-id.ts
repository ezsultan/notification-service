import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

const asyncLocalStorage = new AsyncLocalStorage<Map<string, string>>();

export class CorrelationId {
  private static readonly CORRELATION_ID_KEY = 'correlationId';

  static generate(): string {
    return randomUUID();
  }

  static get(): string | undefined {
    const store = asyncLocalStorage.getStore();
    return store?.get(this.CORRELATION_ID_KEY);
  }

  static set(id: string): void {
    const store = asyncLocalStorage.getStore();
    if (store) {
      store.set(this.CORRELATION_ID_KEY, id);
    }
  }

  static run<T>(id: string, fn: () => T): T {
    const store = new Map<string, string>();
    store.set(this.CORRELATION_ID_KEY, id);
    return asyncLocalStorage.run(store, fn);
  }

  static getStore(): AsyncLocalStorage<Map<string, string>> {
    return asyncLocalStorage;
  }
}
