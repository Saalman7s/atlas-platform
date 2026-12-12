import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'

async function firstActiveOrganizationId() {
  const organization = await db.organization.findFirst({
    where: { active: true },
    select: { id: true },
    orderBy: { name: 'asc' },
  })
  return organization?.id ?? null
}

/**
 * مدیر مجموعه یا راهبر اپ. راهبر پلتفرم ممکن است مجموعهٔ انتخاب‌شده نداشته باشد؛
 * در این حالت اولین مجموعهٔ فعال را می‌گیرد تا پنل راهبر خالی یا ۴۰۳ نشود.
 */
export async function getItekafManagerScope() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null

  const isPlatformAdmin = session.user.actualRole === 'SUPER_ADMIN' || session.user.role === 'SUPER_ADMIN'

  if (isPlatformAdmin) {
    const organizationId = session.user.organizationId ?? await firstActiveOrganizationId()
    if (!organizationId) return null
    const organization = await db.organization.findFirst({
      where: { id: organizationId, active: true },
      select: { id: true },
    })
    if (organization) return { userId: session.user.id, organizationId: organization.id }
    const fallback = await firstActiveOrganizationId()
    return fallback ? { userId: session.user.id, organizationId: fallback } : null
  }

  const membership = session.user.organizationId
    ? await db.organizationMembership.findUnique({
        where: { userId_organizationId: { userId: session.user.id, organizationId: session.user.organizationId } },
        select: { organizationId: true, role: true, active: true, organization: { select: { active: true } } },
      })
    : await db.organizationMembership.findFirst({
        where: { userId: session.user.id, active: true, role: 'ADMIN', organization: { active: true } },
        select: { organizationId: true, role: true, active: true, organization: { select: { active: true } } },
        orderBy: { createdAt: 'asc' },
      })

  if (!membership?.active || !membership.organization.active || membership.role !== 'ADMIN') return null
  return { userId: session.user.id, organizationId: membership.organizationId }
}

export async function getRegistrationReviewerScope() {
  return getItekafManagerScope()
}
