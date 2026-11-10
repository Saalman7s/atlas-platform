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
 *
 * Card 22, bug 6: the sequence is zero-padded to 6 digits (`-000005`), matching
 * `packages/core/database/prisma/barname/seed-demo.ts`'s `nextWaybillNumber` — before this fix
 * live-issued numbers looked like `021-1919` next to the seed's `034-000004` in the same list,
 * with no documented reason here for the difference. Existing rows are not renumbered: the
 * format only governs new numbers minted from this point on, and a live number is never reused
 * or edited once a waybill exists (printed A5 slips, SMS already sent).
 */
export async function nextWaybillNumber(
  tx: Prisma.TransactionClient,
  branch: BranchForNumbering,
): Promise<string> {
  const count = await tx.waybill.count({ where: { originBranchId: branch.id } })
  return `${branch.numberPrefix}-${String(count + 1).padStart(6, '0')}`
}

/**
 * Offline queue replay safety (card 16): if a waybill with this `clientUuid` already exists,
 * return it unchanged instead of issuing a second number — replaying the same queued submission
 * must be a no-op, not a duplicate waybill.
 */
export async function claimClientUuid(tx: Prisma.TransactionClient, clientUuid: string) {
  return tx.waybill.findUnique({ where: { clientUuid } })
}
