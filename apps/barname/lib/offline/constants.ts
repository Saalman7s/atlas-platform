// Card 16 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/16.md) — offline queue shared constants.
// Idempotency anchors these are built against (packages/core/database/prisma/barname/schema.prisma):
//   - Waybill.clientUuid String @unique   (line 146) — claimed by card 7's `claimClientUuid`
//   - Delivery.waybillId String @unique   (line 181) — upserted by card 9, `update: {}`
//
// `public/sw.js` is a plain classic worker and cannot `import` this module — its copy of
// DB_NAME/DB_VERSION/STORE_QUEUE/STORE_FAILED/QUEUED_ROUTES is a literal duplicate with a comment
// pointing back here. If any of these values change, update both files in the same commit.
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
export const DB_NAME = 'barname-offline'
export const DB_VERSION = 1
export const STORE_QUEUE = 'queue'
export const STORE_FAILED = 'failed'

/** Routes `sw.js` intercepts and queues on a network failure. Card 16 scoped this to waybills +
 * deliveries only, both backed by a DB-level unique idempotency anchor (see above); card 21
 * (BRB-M1) adds discrepancies — no anchor exists for `Discrepancy` (no `clientUuid`, no unique
 * `waybillId`, `packages/core/database/prisma/barname/schema.prisma:199`), so a replay after a
 * response genuinely lost in transit (server wrote the row, client never saw the reply) could in
 * theory double-report — the same residual risk every at-least-once queue has absent a key, just
 * undefended here. The dominant real case (device had no signal at all when first submitted) is
 * safe regardless: the request never reached the server, so replay is the only delivery.
 * `app/api/discrepancies/route.ts`'s own header comment ("not queued, card 16's scope") is now
 * stale — out of this card's paths to fix, flagged in its report instead. */
export const QUEUED_ROUTES = ['/api/waybills', '/api/deliveries', '/api/discrepancies'] as const

export const OFFLINE_REPLAY_HEADER = 'x-barname-offline'
export const OFFLINE_QUEUED_AT_HEADER = 'x-barname-queued-at'
