import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db, type Prisma } from '@/lib/db'
import { allow, authorize, platformScope } from './policy'
import { GovernanceError } from './errors'
import { hasLevelTwo, levelTwoUserIds } from './level-two'

const manage = { action: 'manage', resource: 'social-administration' } as const
const assign = { action: 'assign', resource: 'social-administration' } as const
const auditPush = { action: 'audit', resource: 'notification-delivery' } as const
const manageActivityCatalog = { action: 'manage', resource: 'activity-catalog' } as const
const managePush = { action: 'manage', resource: 'notification-delivery' } as const

export async function assertSocialAdministrator(id: string, tx: Prisma.TransactionClient = db) {
  const account = await tx.user.findFirst({ where: { id, isActive: true, accountStatus: 'active' }, select: { role: true, isSuperuser: true } })
  const grants = account?.isSuperuser ? allow(platformScope, [manage, assign, auditPush, managePush, manageActivityCatalog]) : account?.role === 'admin' ? allow(platformScope, [manage]) : []
  const actor = { id, grants }
  if (!authorize(actor, manage, platformScope).allowed) throw new GovernanceError('FORBIDDEN')
  if (!await hasLevelTwo(id)) throw new GovernanceError('L2_REQUIRED')
  return {
    id, canAssignAdmin: authorize(actor, assign, platformScope).allowed,
    canAuditPush: authorize(actor, auditPush, platformScope).allowed,
    canManagePush: authorize(actor, managePush, platformScope).allowed,
    canManageActivityCatalog: authorize(actor, manageActivityCatalog, platformScope).allowed,
  }
}

export async function getSocialAdministrator() {
  const session = await getServerSession(authOptions)
  return session?.user?.id ? assertSocialAdministrator(session.user.id) : null
}

export async function requireAlternateSocialAdmin(tx: Prisma.TransactionClient, excludedId: string) {
  const users = await tx.user.findMany({
    where: { id: { not: excludedId }, isActive: true, accountStatus: 'active', OR: [{ isSuperuser: true }, { role: 'admin' }] },
    select: { id: true },
  })
  if (!(await levelTwoUserIds(users.map(({ id }) => id))).size) throw new GovernanceError('LAST_ELIGIBLE_ADMIN')
}

export const isPrivilegedSocialRole = (role: string) => ['admin', 'coach', 'guide'].includes(role)
