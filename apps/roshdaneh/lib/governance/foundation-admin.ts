import { db, type Prisma } from '@/bonyad/lib/db'
import { canAccessClub, canAccessOrganization, loadClubScope, organizationPrivilege, type ClubScope } from '@/bonyad/lib/clubs/access'
import { authorize, organizationScope, type Permission } from './policy'
import { GovernanceError } from './errors'
import { hasLevelTwo, levelTwoUserIds } from './level-two'
import { verifyCurrentPassword, type Reauthentication } from './reauth'

export async function requireFoundationPermission(userId: string, organizationId: string, permission: Permission = organizationPrivilege,
  client: Prisma.TransactionClient = db, context: { clubId?: string; subjectId?: string } = {}) {
  const scope = await loadClubScope(userId, organizationId, client, context.clubId)
  if (!scope) throw new GovernanceError('FORBIDDEN')
  if (!scope.levelTwoVerified) throw new GovernanceError('L2_REQUIRED')
  const allowed = context.clubId ? canAccessClub(scope, context.clubId, permission)
    : context.subjectId ? authorize(scope.actor, permission, organizationScope(organizationId), { subjectId: context.subjectId }).allowed
    : canAccessOrganization(scope, permission)
  if (!allowed) throw new GovernanceError('FORBIDDEN')
  return scope
}

export async function beginFoundationChange(userId: string, organizationId: string, password: unknown, permission: Permission = organizationPrivilege,
  context: { clubId?: string; subjectId?: string } = {}) {
  await requireFoundationPermission(userId, organizationId, permission, db, context)
  const proof = await verifyCurrentPassword(userId, 'foundation', password)
  return async (tx: Prisma.TransactionClient) => {
    await proof.assertCurrent({ foundation: tx })
    return requireFoundationPermission(userId, organizationId, permission, tx, context)
  }
}

export function auditFoundation(tx: Prisma.TransactionClient, actor: Pick<ClubScope, 'userId' | 'organizationId'>, targetId: string, action: string, details?: Prisma.InputJsonValue) {
  return tx.governanceAudit.create({ data: { actorId: actor.userId, scopeId: actor.organizationId, targetId, action, details } })
}

export async function requireVerifiedTarget(tx: Prisma.TransactionClient, subjectId: string) {
  if (!await hasLevelTwo(subjectId, tx)) throw new GovernanceError('TARGET_L2_REQUIRED')
}

export async function requireAlternateAdministrator(tx: Prisma.TransactionClient, organizationId: string, excludedId: string) {
  const alternatives = await tx.organizationMembership.findMany({
    where: { organizationId, active: true, role: { in: ['ADMIN', 'SUPER_ADMIN'] }, userId: { not: excludedId }, user: { isActive: true } },
    select: { userId: true },
  })
  if (!(await levelTwoUserIds(alternatives.map(({ userId }) => userId), tx)).size) throw new GovernanceError('LAST_ELIGIBLE_ADMIN')
}

export const isOrganizationAdministrator = (role: string) => role === 'ADMIN' || role === 'SUPER_ADMIN'

export async function assertVerifiedPlatformAdministrator(userId: string, tx: Prisma.TransactionClient = db, proof?: Reauthentication) {
  const user = await tx.user.findFirst({ where: { id: userId, isActive: true, role: 'SUPER_ADMIN' }, select: { id: true } })
  if (!user) throw new GovernanceError('FORBIDDEN')
  if (!await hasLevelTwo(userId, tx)) throw new GovernanceError('L2_REQUIRED')
  await proof?.assertCurrent({ foundation: tx })
}
