// Card 27 (BRB-M3) — public entrypoint. `createOfflineQueue(config)` is the only thing most
// consumers need: it resolves `OfflineQueueConfig` against generic defaults (./config.ts) and
// wires the IndexedDB-backed queue client (./queue-client.ts) together with the submit path
// (./submit.ts). Named exports from the original app module are preserved
// (`pendingCount`, `failedCount`, `subscribe`, `flushNow`, `enqueueRaw`, `submitQueueable`,
// `QueueCounts`, `QueueableResult`) so a consumer's own thin re-export module can keep its
// existing call sites unchanged.
import { resolveConfig } from './config'
import { createQueueClient } from './queue-client'
import { createSubmit } from './submit'
import type { OfflineQueueConfig, QueueCounts, QueueableResult } from './types'

export type { OfflineQueueConfig, OfflineQueueMessages, QueueCounts, QueueableResult } from './types'

export interface OfflineQueue {
  pendingCount(): Promise<number>
  failedCount(): Promise<number>
  subscribe(cb: (counts: QueueCounts) => void): () => void
  flushNow(): Promise<void>
  enqueueRaw(url: string, init: RequestInit): Promise<void>
  submitQueueable<T>(url: string, init: RequestInit): Promise<QueueableResult<T>>
}

export function createOfflineQueue(config: OfflineQueueConfig = {}): OfflineQueue {
  const resolved = resolveConfig(config)
  const queueClient = createQueueClient(resolved)
  const submitQueueable = createSubmit(resolved.messages, queueClient.enqueueRaw)
  return { ...queueClient, submitQueueable }
}
