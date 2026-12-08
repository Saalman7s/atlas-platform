import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'

export async function getItekafManagerScope() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId) return null

  if (session.user.actualRole === 'SUPER_ADMIN' || session.user.role === 'SUPER_ADMIN') {
    const organization = await db.organization.findFirst({ where: { id: session.user.organizationId, active: true }, select: { id: true } })
    return organization ? { userId: session.user.id, organizationId: organization.id } : null
  }

  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: session.user.id, organizationId: session.user.organizationId } },
    select: { organizationId: true, role: true, active: true, organization: { select: { active: true } } },
  })
  if (!membership?.active || !membership.organization.active || membership.role !== 'ADMIN') return null
  return { userId: session.user.id, organizationId: membership.organizationId }
}
