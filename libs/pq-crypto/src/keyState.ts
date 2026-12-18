import { CustomError } from "@amami/utils";

import { KEY_STATE_LIMIT_ERROR } from "./errors";

/** Persists `nextUsed` after an index was burned and before it is returned. */
export type PersistKeyState = (nextUsed: number) => void | Promise<void>;

export interface KeyStateStore {
  /**
   * Reserves the next one-time index and persists it before resolving.
   * Rejects when `limit` is reached so a stateful key is never reused.
   */
  reserve(limit: number): Promise<number>;
  /** Next index that would be handed out, without consuming it. */
  peek(): Promise<number>;
}

export type InMemoryKeyStateStoreOptions = {
  initialUsed?: number;
  persist?: PersistKeyState;
};

export class InMemoryKeyStateStore implements KeyStateStore {
  private used: number;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly persist?: PersistKeyState;

  constructor({ initialUsed = 0, persist }: InMemoryKeyStateStoreOptions = {}) {
    if (!Number.isInteger(initialUsed) || initialUsed < 0) {
      throw new CustomError("Invalid initial used index for a stateful post-quantum key.");
    }
    this.used = initialUsed;
    this.persist = persist;
  }

  peek(): Promise<number> {
    return Promise.resolve(this.used);
  }

  reserve(limit: number): Promise<number> {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new CustomError("Invalid slot limit for a stateful post-quantum key.");
    }

    const run = this.queue.then(async () => {
      const index = this.used;
      if (index >= limit) {
        throw new CustomError(`${KEY_STATE_LIMIT_ERROR} ${limit}`);
      }
      // Burn the slot before handing it out so a failed sign never reuses it.
      this.used = index + 1;
      await this.persist?.(this.used);
      return index;
    });

    this.queue = run.catch(() => undefined);
    return run;
  }
}
