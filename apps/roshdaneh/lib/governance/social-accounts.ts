import { db, type Prisma } from '@/lib/db'

export async function activeSocialAccountIds(ids: readonly string[], client: Prisma.TransactionClient = db) {
  if (!ids.length) return new Set<string>()
  const accounts = await client.user.findMany({
    where: { id: { in: [...ids] }, isActive: true, accountStatus: 'active' }, select: { id: true },
  })
  return new Set(accounts.map(({ id }) => id))
}
