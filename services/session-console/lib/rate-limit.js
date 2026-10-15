'use strict';

const { rateLimitPerMinute, rateLimitWindowMs } = require('../config');

/**
 * Card: "سطل توکن: ۶۰ خواندن/دقیقه به‌ازای توکن. بی هم‌زمانی ۱ (برعکس
 * runner): خواندن‌ها نباید همدیگر را ۴۰۹ کنند." — this is the OPPOSITE
 * constraint from claude-runner's single in-memory `busy` boolean:
 * concurrent reads must all succeed; only the RATE (requests per rolling
 * minute, keyed by the caller's own token) is capped. A sliding log per
 * token, pruned on every check — cheap at this volume (≤60 entries/token)
 * and exact, unlike a fixed-window counter that can let through 2× the
 * limit across a window boundary.
 */
class ReadRateLimiter {
  constructor(limit = rateLimitPerMinute, windowMs = rateLimitWindowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.hits = new Map(); // token -> timestamps (ms), ascending
  }

  /** Returns true and records the hit if under the limit; false otherwise. */
  tryConsume(token) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    let timestamps = this.hits.get(token);
    if (!timestamps) {
      timestamps = [];
      this.hits.set(token, timestamps);
    }
    while (timestamps.length > 0 && timestamps[0] < cutoff) {
      timestamps.shift();
    }
    if (timestamps.length >= this.limit) {
      return false;
    }
    timestamps.push(now);
    return true;
  }
}

module.exports = { ReadRateLimiter };
