// Source: apps/etebar/lib/identity/apply-verification-db.ts:35 (`tx.activityLog.create({…})`
// shape), adapted to barname's `ActivityLog` model (adds the required `carrierId`).
import type { Prisma } from '@prisma/barname-client'

export interface LogActivityInput {
  userId: string
  userEmail: string
  action: string
  entity: string
  entityId?: string
  description?: string
  carrierId: string
}

/**
 * Writes one `ActivityLog` row inside the caller's transaction, so a log entry cannot survive a
 * write that itself gets rolled back — the log and the change it describes commit or fail
 * together (ت۱۰: nothing leaves the machine, including a stray audit row).
 */
export async function logActivity(tx: Prisma.TransactionClient, input: LogActivityInput) {
  return tx.activityLog.create({
    data: {
      userId: input.userId,
      userEmail: input.userEmail,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      description: input.description,
      carrierId: input.carrierId,
    },
  })
}
