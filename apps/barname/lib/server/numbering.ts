// New (ت۱/ت۸ — number prefix per branch, offline-queue-safe).
import type { Prisma } from '@prisma/barname-client'

type BranchForNumbering = { id: string; numberPrefix: string }

/**
 * `${branch.numberPrefix}-${seq}`, `seq` one past the branch's current waybill count. Allocated
 * by reading inside the caller's own transaction and letting the caller's own `create` (under
 * `@@unique([carrierId, number])`) be the backstop: two issuers in the same city racing this call
 * can compute the same `seq`, but Postgres serializes the two transactions and the unique
 * constraint rejects the loser's insert. That rejection must surface to the caller as an error —
 * this function never retries or picks a second number, which is exactly what would let a
 * collision silently renumber an already-committed waybill.
 */
export async function nextWaybillNumber(
  tx: Prisma.TransactionClient,
  branch: BranchForNumbering,
): Promise<string> {
  const count = await tx.waybill.count({ where: { originBranchId: branch.id } })
  return `${branch.numberPrefix}-${count + 1}`
}

/**
 * Offline queue replay safety (card 16): if a waybill with this `clientUuid` already exists,
 * return it unchanged instead of issuing a second number — replaying the same queued submission
 * must be a no-op, not a duplicate waybill.
 */
export async function claimClientUuid(tx: Prisma.TransactionClient, clientUuid: string) {
  return tx.waybill.findUnique({ where: { clientUuid } })
}
