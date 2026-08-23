import { sleep } from './retry';

/**
 * Per-domain minimum-delay limiter. Replaces the ad hoc `time.sleep(1.0)`
 * calls scattered through the Python fetchers with a single centralized
 * throttle keyed by domain.
 */
export class RateLimiter {
  private readonly lastRequestAt = new Map<string, number>();

  constructor(private readonly minDelayMs = 1000) {}

  /** Waits (if needed) so calls for the same `domain` are spaced at least `minDelayMs` apart. */
  async wait(domain: string): Promise<void> {
    const last = this.lastRequestAt.get(domain);
    const now = Date.now();
    if (last !== undefined) {
      const elapsed = now - last;
      if (elapsed < this.minDelayMs) {
        await sleep(this.minDelayMs - elapsed);
      }
    }
    this.lastRequestAt.set(domain, Date.now());
  }
}
