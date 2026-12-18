import { type APIRequestContext } from "@playwright/test";

const MAX_RETRIES = 5;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 16_000;
const RETRYABLE_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const isRetryableStatus = (status: number | undefined) =>
  status !== undefined && RETRYABLE_STATUSES.has(status);

const retryDelay = (attempt: number) =>
  Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS) +
  Math.floor(Math.random() * 250);

/**
 * Retries an operation while its HTTP status is transient (5xx/429).
 * Workers talk to public Shadownet endpoints that occasionally answer 503.
 */
export const retryOnTransientStatus = async <T>(
  operation: () => Promise<T>,
  getStatus: (result: T) => number | undefined
): Promise<T> => {
  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const result = await operation();
      if (!isRetryableStatus(getStatus(result)) || attempt === MAX_RETRIES) {
        return result;
      }
    } catch (error) {
      lastError = error;
      if (attempt === MAX_RETRIES) {
        throw error;
      }
    }
    await delay(retryDelay(attempt));
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
};

export const fetchWithRetry = (input: string, init?: RequestInit) =>
  retryOnTransientStatus(
    () => fetch(input, init),
    response => response.status
  );

export const requestGetWithRetry = (request: APIRequestContext, url: string) =>
  retryOnTransientStatus(
    () => request.get(url),
    response => response.status()
  );
