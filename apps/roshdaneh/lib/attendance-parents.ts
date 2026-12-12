// Derive the roshdaneh user ids of parents whose children were marked absent.
export async function parentsOfAbsentMembers(
  absentBonyadUserIds: string[],
): Promise<string[]> {
  if (!absentBonyadUserIds.length) return []
  const bonyadDb = (await import('@/bonyad/lib/db')).db
  const roshdanehDb = (await import('@/lib/db')).db

  const bonyadUsers = await bonyadDb.user.findMany({
    where: { id: { in: absentBonyadUserIds } },
    select: { id: true, email: true, phone: true },
  })

  const parentIds = new Set<string>()
  for (const u of bonyadUsers) {
    try {
      const { findRoshdanehUser } = await import('./attendance-bot')
      const roshdanehUser = await findRoshdanehUser(u.id, { email: u.email, phone: u.phone })
      if (!roshdanehUser) continue
      const full = await roshdanehDb.user.findUnique({ where: { id: roshdanehUser.id }, select: { parentId: true } })
      if (full?.parentId) parentIds.add(full.parentId)
    } catch (e) {
      console.warn('[attendance] parent lookup failed', e instanceof Error ? e.message : e)
    }
  }
  return [...parentIds]
}
