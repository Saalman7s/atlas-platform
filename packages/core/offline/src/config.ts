// Card 27 (BRB-M3) — generic defaults for `OfflineQueueConfig` (./types.ts). A consuming app that
// wants its own actual values passes them explicitly; these only exist so a consumer that has no
// app-specific reason to differ (or a test for this package) doesn't have to.
import type { OfflineQueueConfig, OfflineQueueMessages } from './types'

export const DEFAULT_DB_NAME = 'atlas-offline'
export const DEFAULT_DB_VERSION = 1
export const DEFAULT_STORE_QUEUE = 'queue'
export const DEFAULT_STORE_FAILED = 'failed'
export const DEFAULT_REPLAY_HEADER = 'x-atlas-offline'
export const DEFAULT_QUEUED_AT_HEADER = 'x-atlas-offline-queued-at'
export const DEFAULT_SUBMIT_FAILED_MESSAGE = 'Submission failed'

export interface ResolvedOfflineQueueConfig {
  dbName: string
  dbVersion: number
  storeQueue: string
  storeFailed: string
  replayHeader: string
  queuedAtHeader: string
  queuedRoutes: readonly string[]
  messages: Required<OfflineQueueMessages>
}

export function resolveConfig(config: OfflineQueueConfig = {}): ResolvedOfflineQueueConfig {
  return {
    dbName: config.dbName ?? DEFAULT_DB_NAME,
    dbVersion: config.dbVersion ?? DEFAULT_DB_VERSION,
    storeQueue: config.storeQueue ?? DEFAULT_STORE_QUEUE,
    storeFailed: config.storeFailed ?? DEFAULT_STORE_FAILED,
    replayHeader: config.replayHeader ?? DEFAULT_REPLAY_HEADER,
    queuedAtHeader: config.queuedAtHeader ?? DEFAULT_QUEUED_AT_HEADER,
    queuedRoutes: config.queuedRoutes ?? [],
    messages: {
      submitFailed: config.messages?.submitFailed ?? DEFAULT_SUBMIT_FAILED_MESSAGE,
    },
  }
}
