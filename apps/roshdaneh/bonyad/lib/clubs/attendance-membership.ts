import { canAccessClub, loadClubScope, membershipManage, memberRoleAssign, ownerRoleAssign, type ClubScope } from '@/bonyad/lib/clubs/access'
import { type Prisma } from '@/bonyad/lib/db'

export async function resolveAttendanceClubManager(tx: Prisma.TransactionClient, scope: ClubScope, id: string) {
  const club = await tx.growthClub.findFirst({
    where: { id, organizationId: scope.organizationId, organization: { active: true } },
    select: { id: true, capacity: true },
  })
  if (!club) return { error: 'باشگاه در مجموعهٔ جاری پیدا نشد.', status: 404 } as const

  const current = await loadClubScope(scope.userId, scope.organizationId, tx, club.id)
  if (current && canAccessClub(current, club.id, membershipManage)) return {
    club,
    canAssignRoles: canAccessClub(current, club.id, memberRoleAssign),
    canAssignOwner: canAccessClub(current, club.id, ownerRoleAssign),
  }
  return { error: 'اختیار مدیریت اعضای این باشگاه لازم است.', status: 403 } as const
}

export function isClubMembershipWriteConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === 'P2034') return true
  const cause = 'cause' in error ? error.cause : undefined
  return Boolean(cause && typeof cause === 'object' && 'kind' in cause && cause.kind === 'TransactionWriteConflict')
}
