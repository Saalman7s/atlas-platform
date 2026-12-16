import { db, type Prisma } from '@/bonyad/lib/db'
import { identityDocumentMimes } from '@/bonyad/lib/registration-review'

/** Existing reviewed evidence belongs to the identity, independent of role and tenant assignment. */
export async function levelTwoUserIds(userIds: readonly string[], client: Prisma.TransactionClient = db) {
  if (!userIds.length) return new Set<string>()
  const evidence = await client.registrationApplication.findMany({
    where: {
      userId: { in: [...userIds] }, user: { isActive: true }, status: 'APPROVED',
      reviewedById: { not: null }, reviewedAt: { lte: new Date() },
      identityDocumentMime: { in: [...identityDocumentMimes] },
      OR: [{ identityDocumentFileId: { not: null } }, { identityDocument: { not: new Uint8Array() } }],
    },
    select: { userId: true, reviewedById: true },
  })
  return new Set(evidence.filter(({ userId, reviewedById }) => reviewedById && reviewedById !== userId).map(({ userId }) => userId))
}

export async function hasLevelTwo(userId: string, client: Prisma.TransactionClient = db) {
  return (await levelTwoUserIds([userId], client)).has(userId)
}
