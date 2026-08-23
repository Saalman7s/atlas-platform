export type RetryOptions = {
  attempts?: number;
  delayMs?: number;
  backoffFactor?: number;
  onRetry?: (error: unknown, attempt: number) => void;
};

/** Retries `fn` with exponential backoff. Resolves with the first success, or throws the last error. */
export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const attempts = opts.attempts ?? 3;
  const baseDelay = opts.delayMs ?? 1000;
  const factor = opts.backoffFactor ?? 2;

  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      opts.onRetry?.(err, attempt);
      if (attempt < attempts) {
        await sleep(baseDelay * factor ** (attempt - 1));
      }
    }
  }
  throw lastError;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
