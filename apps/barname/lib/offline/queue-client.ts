// Card 16 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/16.md) — page-side reader over the same
// `barname-offline` IndexedDB database `public/sw.js` writes to. No React, no component — card
// 17 is the only consumer (the registration + the queue indicator).
//
// Card 27 (BRB-M3) — the actual IndexedDB logic moved to
// `packages/core/offline/src/queue-client.ts`; this file is now a thin re-export off the single
// `offlineQueue` instance `./constants.ts` creates. Exported names are unchanged (card 17's
// consumers import from `@/lib/offline/queue-client` directly, and that file is not in this
// card's paths).
import { offlineQueue } from './constants'
import type { QueueCounts } from '@atlas/offline'

export type { QueueCounts }

export const pendingCount = offlineQueue.pendingCount
export const failedCount = offlineQueue.failedCount
export const subscribe = offlineQueue.subscribe
export const flushNow = offlineQueue.flushNow
export const enqueueRaw = offlineQueue.enqueueRaw
