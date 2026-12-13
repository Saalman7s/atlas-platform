import { db } from '@/lib/db'
import { visibleChildren } from '@/lib/governance/guardian'

export async function parentsOfAbsentMembers(absentBonyadUserIds: string[]) {
  if (!absentBonyadUserIds.length) return []
  const links = await db.userIdentityMap.findMany({
    where: { bonyadUserId: { in: absentBonyadUserIds } }, select: { roshdanehUserId: true },
  })
  const children = await db.user.findMany({
    where: { id: { in: links.map(({ roshdanehUserId }) => roshdanehUserId) }, parentId: { not: null }, isActive: true, accountStatus: 'active' },
    select: { id: true, parentId: true },
  })
  const byParent = new Map<string, string[]>()
  for (const { id, parentId } of children) {
    if (!parentId) continue
    const group = byParent.get(parentId)
    if (group) group.push(id)
    else byParent.set(parentId, [id])
  }
  const recipients = []
  for (const [parentId, ids] of byParent) {
    const childIds = (await visibleChildren(parentId, ids)).map(({ id }) => id)
    if (childIds.length) recipients.push({ parentId, childIds })
  }
  return recipients
}
