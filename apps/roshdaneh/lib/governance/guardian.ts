import { db } from '@/lib/db'
import { allow, authorize, memberScope } from './policy'

const guardianView = { action: 'view', resource: 'guardian-attendance' } as const

export async function visibleChildren(parentId: string, childIds?: readonly string[]) {
  const parent = await db.user.findFirst({
    where: { id: parentId, isActive: true, accountStatus: 'active' },
    select: {
      children: {
        where: { isActive: true, accountStatus: 'active', ...(childIds ? { id: { in: [...childIds] } } : {}) },
        select: { id: true, displayName: true, username: true },
      },
    },
  })
  if (!parent) return []
  const actor = { id: parentId, grants: parent.children.flatMap(({ id }) => allow(memberScope(id), [guardianView])) }
  return parent.children.filter(({ id }) => authorize(actor, guardianView, memberScope(id)).allowed)
}
