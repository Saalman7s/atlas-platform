'use strict';

const {
  rateLimitPerMinute,
  rateLimitWindowMs,
  writeLimitPerMinute,
  writeLimitWindowMs,
  messageLimitPerDay,
  successorLimitPerDay,
  wakeLimitPerMinute,
  wakeLimitPerDay,
  dayWindowMs,
} = require('../config');

/**
 * Generic sliding-window token bucket, keyed by caller-chosen string. A
 * sliding log per key, pruned on every check — cheap at this volume and
 * exact, unlike a fixed-window counter that can let through 2× the limit
 * across a window boundary. Card 27 built this once for reads; card 30
 * reuses the SAME mechanism for the write buckets instead of inventing a
 * second rate-limit shape.
 */
class SlidingWindowLimiter {
  constructor(limit, windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.hits = new Map(); // key -> timestamps (ms), ascending
  }

  /** Returns true and records the hit if under the limit; false otherwise. */
  tryConsume(key) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    let timestamps = this.hits.get(key);
    if (!timestamps) {
      timestamps = [];
      this.hits.set(key, timestamps);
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

/**
 * Card: "سطل توکن: ۶۰ خواندن/دقیقه به‌ازای توکن. بی هم‌زمانی ۱ (برعکس
 * runner): خواندن‌ها نباید همدیگر را ۴۰۹ کنند." — this is the OPPOSITE
 * constraint from claude-runner's single in-memory `busy` boolean:
 * concurrent reads must all succeed; only the RATE (requests per rolling
 * minute, keyed by the caller's own Bearer token) is capped.
 */
class ReadRateLimiter extends SlidingWindowLimiter {
  constructor(limit = rateLimitPerMinute, windowMs = rateLimitWindowMs) {
    super(limit, windowMs);
  }
}

/**
 * Card 30's write-verb quotas, PER USER (keyed by the unlock token's own
 * `userId`, never by the shared Bearer token — see `lib/unlock-token.js`'s
 * own comment on why `userId` is this service's only trustworthy per-human
 * key). Three independent buckets: a tight per-minute throttle on every
 * write verb, plus two daily ceilings (message/successor) the card calls
 * out by name. `successorsPerDay` reuses the same minute bucket too — a
 * successor is also a write — so `tryWrite` must be checked for every verb
 * and the daily bucket checked ADDITIONALLY for message/successor.
 */
class WriteRateLimiter {
  constructor() {
    this.perMinute = new SlidingWindowLimiter(writeLimitPerMinute, writeLimitWindowMs);
    this.messagesPerDay = new SlidingWindowLimiter(messageLimitPerDay, dayWindowMs);
    this.successorsPerDay = new SlidingWindowLimiter(successorLimitPerDay, dayWindowMs);
    // Card 47's own bucket, INDEPENDENT of the three above (card's 🔴 rule:
    // "سطل مستقل کنار سطل‌های موجود"). `wake` spends Saeed's own account
    // quota exactly like `successor` does — the 1405/07/18 incident (three
    // workers hammering spawn-shaped calls at once, all dying on 429) is
    // the same failure shape a wake storm would be. `tryWrite` (the
    // generic per-minute bucket above) is still checked for `wake` too,
    // same as every other verb — these two are ADDITIONAL, not a
    // replacement.
    this.wakesPerMinute = new SlidingWindowLimiter(wakeLimitPerMinute, writeLimitWindowMs);
    this.wakesPerDay = new SlidingWindowLimiter(wakeLimitPerDay, dayWindowMs);
  }

  tryWrite(userId) {
    return this.perMinute.tryConsume(userId);
  }

  tryMessageDay(userId) {
    return this.messagesPerDay.tryConsume(userId);
  }

  trySuccessorDay(userId) {
    return this.successorsPerDay.tryConsume(userId);
  }

  tryWakeMinute(userId) {
    return this.wakesPerMinute.tryConsume(userId);
  }

  tryWakeDay(userId) {
    return this.wakesPerDay.tryConsume(userId);
  }
}

module.exports = { SlidingWindowLimiter, ReadRateLimiter, WriteRateLimiter };
