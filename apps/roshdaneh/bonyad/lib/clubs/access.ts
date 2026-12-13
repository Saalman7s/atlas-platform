import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db, type Prisma } from '@/bonyad/lib/db'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function getClubScope() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId) return null
  if (session.user.actualRole === 'SUPER_ADMIN' || session.user.role === 'SUPER_ADMIN') {
    const organization = await db.organization.findFirst({ where: { id: session.user.organizationId, active: true }, select: { id: true } })
    return organization ? { userId: session.user.id, organizationId: organization.id, role: 'SUPER_ADMIN' as const } : null
  }
  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: session.user.id, organizationId: session.user.organizationId } },
    select: { organizationId: true, role: true, active: true, organization: { select: { active: true } } },
  })
  if (!membership?.active || !membership.organization.active) return null
  return { userId: session.user.id, organizationId: membership.organizationId, role: membership.role }
}

export async function hasApprovedOrganizationAccess(userId: string, organizationId: string) {
  const application = await db.registrationApplication.findUnique({
    where: { userId }, select: { organizationId: true, status: true },
  })
  return application?.organizationId === organizationId && application.status === 'APPROVED'
}

export type ClubScope = NonNullable<Awaited<ReturnType<typeof getClubScope>>>

export function clubAccessWhere(scope: ClubScope, managersOnly = false): Prisma.GrowthClubWhereInput {
  return {
    organizationId: scope.organizationId,
    ...(isOrgAdmin(scope.role) ? {} : {
      members: { some: {
        userId: scope.userId,
        status: 'ACTIVE',
        ...(managersOnly ? { role: { in: ['OWNER', 'MANAGER'] } } : {}),
      } },
    }),
  }
}

export async function canManageClub(userId: string, organizationId: string, clubId: string, organizationRole: string) {
  if (organizationRole === 'ADMIN' || organizationRole === 'SUPER_ADMIN') return true
  const manager = await db.growthClubMember.findFirst({
    where: { clubId, userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] }, club: { organizationId } },
    select: { id: true },
  })
  return Boolean(manager)
}
