import { CustomError } from "@amami/utils";

class Semaphore {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly limit: number) { }

  async acquire() {
    if (this.active < this.limit) {
      this.active += 1;
      return;
    }

    await new Promise<void>((resolve) => this.queue.push(resolve));
    this.active += 1;
  }

  release() {
    this.active -= 1;
    this.queue.shift()?.();
  }
}

const retry = async <T>(
  fn: () => Promise<T>,
  retries: number,
  minTimeout: number,
): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= retries) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, minTimeout * 2 ** attempt),
      );
    }
  }
};

const tzktRateLimiter = new Semaphore(10);

export const withRateLimit = <T>(fn: () => Promise<T>) =>
  tzktRateLimiter
    .acquire()
    .then(() => retry(fn, 3, 100))
    .catch((error: any) => {
      // tzkt throws HttpError, but doesn't export it
      // default behaviour just shows Error: 504 which isn't very helpful for the user
      if ("status" in error && "data" in error) {
        throw new CustomError(
          `Fetching data from tzkt failed with: ${error.status}, ${error.data}`,
        );
      }
      throw error;
    })
    .finally(() => tzktRateLimiter.release());
