import { allow, authorize, memberScope } from '@/lib/governance/policy'
import type { Prisma } from '@/lib/db'

const view = { action: 'view', resource: 'personal-activity' } as const
const create = { action: 'create', resource: 'personal-activity' } as const

export function canRecordActivity(userId: string) {
  const scope = memberScope(userId)
  return authorize({ id: userId, grants: allow(scope, [create]) }, create, scope).allowed
}

export function canReadOwnActivity(viewerId: string, ownerId: string) {
  const owner = memberScope(ownerId)
  return authorize({ id: viewerId, grants: allow(memberScope(viewerId), [view]) }, view, owner).allowed
}

export const publicActivityOwner = (viewerId: string): Prisma.UserWhereInput => ({
  isActive: true, accountStatus: 'active', activityDiscoveryEnabled: true,
  blocksInitiated: { none: { blockedId: viewerId } },
  blocksReceived: { none: { blockerId: viewerId } },
})

export function publicActivityWhere(viewerId: string): Prisma.PersonalActivityWhereInput {
  return { visibility: 'PUBLIC', user: publicActivityOwner(viewerId) }
}
