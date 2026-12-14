import { db } from '@/lib/db'

export async function activeSocialAccountIds(ids: readonly string[]) {
  if (!ids.length) return new Set<string>()
  const accounts = await db.user.findMany({
    where: { id: { in: [...ids] }, isActive: true, accountStatus: 'active' }, select: { id: true },
  })
  return new Set(accounts.map(({ id }) => id))
}
