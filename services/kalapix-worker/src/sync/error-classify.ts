export type SyncFailureClass = 'timeout' | 'failed';

// Broader than Python's reset_timeout_failures() text match (which only
// scanned already-failed rows for 'Read timed out'/'Connect timed out'/'Max
// retries' after the fact) — here we classify at write time so status
// itself carries the distinction, matching the 'timeout' status value.
const TIMEOUT_PATTERN =
  /timed?\s*out|timeout|ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND|network|fetch failed|AbortError/i;

export function classifySyncError(err: unknown): SyncFailureClass {
  const message = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return TIMEOUT_PATTERN.test(message) ? 'timeout' : 'failed';
}
