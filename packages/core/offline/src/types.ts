// Card 27 (BRB-M3) — the generic config surface `createOfflineQueue` resolves against. Every
// value an app's own IndexedDB-backed offline queue needs that is NOT shared across apps lives
// here as a field, not as a hardcoded string in this package (rule 14,
// docs/core/AGENT_TEMPLATE.md) — see `./config.ts` for the defaults.

export interface OfflineQueueMessages {
  /** Shown to a `submitQueueable` caller when a submission genuinely failed (a real 4xx/5xx the
   * user must fix or retry by hand) and the response carried no `error` field of its own.
   * Defaults to an English string (rule 13) — an app's own Persian toast copy is a caller
   * concern, passed in here. */
  submitFailed?: string
}

export interface OfflineQueueConfig {
  /** IndexedDB database name this queue reads/writes. A classic service worker cannot `import`
   * this package, so whatever app uses one must keep its own literal copy of this value in sync
   * by hand — see this package's README. */
  dbName?: string
  /** IndexedDB database version; bump together with any object-store shape change. */
  dbVersion?: number
  /** Object store holding entries waiting to be sent. */
  storeQueue?: string
  /** Object store holding entries the server rejected with a non-retryable 4xx. */
  storeFailed?: string
  /** Header name a service worker sets on a replayed request so the server can tell a queued
   * replay from a live submission apart. Not read by this package itself (neither `queue-client`
   * nor `submit` sets it — only a worker's own replay does) — kept here so an app has one place
   * for every offline-queue value instead of a second, easy-to-drift constants file. */
  replayHeader?: string
  /** Header name carrying the entry's original queue time (epoch ms) on replay. Same situation as
   * `replayHeader`. */
  queuedAtHeader?: string
  /** Routes a service worker queues on a network failure. Same situation as `replayHeader` — a
   * classic worker can't import this package either, so this is documentation/single-source-of-
   * truth for the app, not something this package's own logic consults. */
  queuedRoutes?: readonly string[]
  messages?: OfflineQueueMessages
}

export interface QueueCounts {
  pending: number
  failed: number
}

export interface QueueableResult<T> {
  queued: boolean
  data?: T
}
