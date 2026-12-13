import { type ClubScope } from '@/bonyad/lib/clubs/access'
import { type Prisma } from '@/bonyad/lib/db'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function resolveAttendanceClubManager(tx: Prisma.TransactionClient, scope: ClubScope, id: string) {
  const club = await tx.growthClub.findFirst({
    where: { id, organizationId: scope.organizationId, organization: { active: true } },
    select: { id: true, capacity: true },
  })
  if (!club) return { error: 'باشگاه در مجموعهٔ جاری پیدا نشد.', status: 404 } as const

  if (scope.role === 'SUPER_ADMIN' && await tx.user.findFirst({
    where: { id: scope.userId, isActive: true, role: 'SUPER_ADMIN' }, select: { id: true },
  })) return { club, canAssignRoles: true, canAssignOwner: true }

  const membership = await tx.organizationMembership.findFirst({
    where: { userId: scope.userId, organizationId: scope.organizationId, active: true, user: { isActive: true } },
    select: { role: true },
  })
  if (membership) {
    if (isOrgAdmin(membership.role)) return { club, canAssignRoles: true, canAssignOwner: true }
    const actor = await tx.growthClubMember.findFirst({
      where: { clubId: club.id, userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } },
      select: { role: true },
    })
    if (actor) return { club, canAssignRoles: actor.role === 'OWNER', canAssignOwner: false }
  }
  return { error: 'اختیار مدیریت اعضای این باشگاه لازم است.', status: 403 } as const
}

export function isClubMembershipWriteConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === 'P2034') return true
  const cause = 'cause' in error ? error.cause : undefined
  return Boolean(cause && typeof cause === 'object' && 'kind' in cause && cause.kind === 'TransactionWriteConflict')
}
