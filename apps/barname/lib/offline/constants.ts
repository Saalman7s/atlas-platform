// Card 16 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/16.md) — offline queue shared constants.
// Idempotency anchors these are built against (packages/core/database/prisma/barname/schema.prisma):
//   - Waybill.clientUuid String @unique      (line 146) — claimed by card 7's `claimClientUuid`
//   - Delivery.waybillId String @unique      (line 181) — upserted by card 9, `update: {}`
//   - Discrepancy.clientUuid String? @unique (line 211, added card 25, BRB-M3) — see
//                                              `app/api/discrepancies/route.ts` for the replay
//                                              claim
//
// Card 27 (BRB-M3) moved the actual queue logic to `@atlas/offline` (packages/core/offline) — no
// barname string lives there. This file is now the *only* place barname's own db name, store
// names, replay headers and queued-routes list exist, and it feeds them into
// `createOfflineQueue` below. `./queue-client.ts` and `./submit.ts` are thin re-exports off the
// single instance this file creates — their exported names are unchanged (5+ files import from
// `@/lib/offline/*` directly, none of them in this card's paths).
//
// `public/sw.js` is a plain classic worker and cannot `import` this module or `@atlas/offline` —
// its copy of DB_NAME/DB_VERSION/STORE_QUEUE/STORE_FAILED/QUEUED_ROUTES is a literal duplicate
// with a comment pointing back here. If any of these values change, update both files in the
// same commit.
//
// Replay header contract (manager addition, card 16): every request `sw.js` replays off the
// queue — never the first, synchronous attempt a page makes — carries two extra headers that are
// not present on a normal, online request:
//   - `x-barname-offline: 1`        — marks this arrival as a queued replay, not a live submit.
//   - `x-barname-queued-at: <ms>`   — the entry's `createdAt` (epoch ms, locally-clocked when the
//                                      page first queued it), so a later reader can show when the
//                                      record was actually captured, not when it finally landed.
// Card 17's wiring and whatever reads `logActivity` rows for the history page downstream are the
// consumers; this card only guarantees the headers are sent on replay.
import { createOfflineQueue } from '@atlas/offline'

export const DB_NAME = 'barname-offline'
export const DB_VERSION = 1
export const STORE_QUEUE = 'queue'
export const STORE_FAILED = 'failed'

/** Routes `sw.js` intercepts and queues on a network failure. Card 16 scoped this to waybills +
 * deliveries only, both backed by a DB-level unique idempotency anchor (see above); card 21
 * (BRB-M1) added discrepancies, at the time with no anchor — card 25 (BRB-M3) closed that gap
 * with `Discrepancy.clientUuid String? @unique`, so all three queued routes now replay
 * idempotently on a server-assigned unique key. */
export const QUEUED_ROUTES = ['/api/waybills', '/api/deliveries', '/api/discrepancies'] as const

export const OFFLINE_REPLAY_HEADER = 'x-barname-offline'
export const OFFLINE_QUEUED_AT_HEADER = 'x-barname-queued-at'

/** The single `@atlas/offline` instance every barname call site reads through — `./queue-client`
 * and `./submit` just re-export its methods. */
export const offlineQueue = createOfflineQueue({
  dbName: DB_NAME,
  dbVersion: DB_VERSION,
  storeQueue: STORE_QUEUE,
  storeFailed: STORE_FAILED,
  replayHeader: OFFLINE_REPLAY_HEADER,
  queuedAtHeader: OFFLINE_QUEUED_AT_HEADER,
  queuedRoutes: QUEUED_ROUTES,
  messages: {
    submitFailed: 'ارسال ناموفق بود',
  },
})
