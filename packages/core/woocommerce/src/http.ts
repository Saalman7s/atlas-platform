/**
 * Shared retry helper — mirrors kalapix/wc_api.py's `_get`/`_put`/`_post`
 * retry pattern: retry only on timeout, sleep (attempt+1)*5s between tries,
 * HTTP error statuses raise immediately without retry.
 */
export async function withTimeoutRetry<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  opts: { attempts?: number; timeoutMs?: number; retryOnConnectionError?: boolean } = {},
): Promise<T> {
  const attempts = opts.attempts ?? 3;
  const timeoutMs = opts.timeoutMs ?? 60_000;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fn(controller.signal);
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const isConnectionError =
        opts.retryOnConnectionError && err instanceof TypeError; // fetch network failure
      if ((isTimeout || isConnectionError) && attempt < attempts - 1) {
        await sleep((attempt + 1) * 5000);
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('unreachable');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function basicAuthHeader(user: string, secret: string): string {
  return `Basic ${Buffer.from(`${user}:${secret}`).toString('base64')}`;
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}
