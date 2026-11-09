// Source: apps/etebar/lib/identity/apply-verification-db.ts:35 (`tx.activityLog.create({…})`
// shape), adapted to barname's `ActivityLog` model (adds the required `carrierId`).
// card 19: added `offline` + `queuedAt` fields — service worker (card 16) sends
// `x-barname-offline: 1` and `x-barname-queued-at: <ISO>` on replayed requests.
// `ActivityLog` has no metadata/JSON column so the offline marker is appended to `description`.
import type { Prisma } from '@prisma/barname-client'
import { toJalaliDateTime } from '@atlas/persian-date'

export interface LogActivityInput {
  userId: string
  userEmail: string
  action: string
  entity: string
  entityId?: string
  description?: string
  carrierId: string
  /** Set to true when the request was replayed by card 16's offline service worker. */
  offline?: boolean
  /** ISO timestamp the action was queued by the client (from `x-barname-queued-at` header). */
  queuedAt?: string
}

/**
 * Writes one `ActivityLog` row inside the caller's transaction, so a log entry cannot survive a
 * write that itself gets rolled back — the log and the change it describes commit or fail
 * together (ت۱۰: nothing leaves the machine, including a stray audit row).
 *
 * When `offline` is true, appends «(ثبت آفلاین — <jalali>)» to the description so the logs
 * page can display a badge without a schema migration.
 */
export async function logActivity(tx: Prisma.TransactionClient, input: LogActivityInput) {
  let description = input.description

  if (input.offline) {
    let jalali = ''
    if (input.queuedAt) {
      const d = new Date(input.queuedAt)
      if (!isNaN(d.getTime())) {
        jalali = toJalaliDateTime(d)
      }
    }
    const suffix = jalali ? ` (ثبت آفلاین — ${jalali})` : ' (ثبت آفلاین)'
    description = description ? `${description}${suffix}` : suffix.trimStart()
  }

  return tx.activityLog.create({
    data: {
      userId: input.userId,
      userEmail: input.userEmail,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      description,
      carrierId: input.carrierId,
    },
  })
}
