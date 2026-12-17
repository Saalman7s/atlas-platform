import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { canAccessOrganization, loadClubScope, paymentManage, type ClubScope } from '@/bonyad/lib/clubs/access'
import type { Permission } from '@/lib/governance/policy'
export async function getItekafManagerScope(permission: Permission = paymentManage): Promise<Pick<ClubScope, 'userId' | 'organizationId'> | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  const organizationId = session.user.organizationId
  if (!organizationId) return null
  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: session.user.id, organizationId } },
    select: { active: true, organization: { select: { active: true } } },
  })
  if (!membership?.active || !membership.organization.active) return null
  const scope = await loadClubScope(session.user.id, organizationId)
  if (!scope?.levelTwoVerified || !canAccessOrganization(scope, permission)) return null
  return { userId: session.user.id, organizationId: scope.organizationId }
}

export async function getRegistrationReviewerScope() {
  return getItekafManagerScope()
}
