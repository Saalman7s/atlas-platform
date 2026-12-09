import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { requireAuth, type CurrentUser } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'

export type TenantScope = { user: CurrentUser; tenantId: string | null }

async function ensureTenant(organizationId: string) {
  const organization = await db.organization.findFirst({ where: { id: organizationId, active: true } })
  if (!organization) throw new Error('مجموعهٔ جاری معتبر نیست')
  await db.tenant.upsert({
    where: { organizationId },
    update: { name: organization.name, slug: organization.slug, active: organization.active },
    create: { id: organization.id, organizationId, name: organization.name, slug: organization.slug, active: organization.active },
  })
  await db.tenantSettings.upsert({
    where: { tenantId: organizationId },
    update: {},
    create: { tenantId: organizationId, venueName: organization.name },
  })
  return organization.id
}

export async function getTenantScope(): Promise<TenantScope> {
  const user = await requireAuth()
  if (!user.tenantId) return { user, tenantId: null }
  return { user, tenantId: await ensureTenant(user.tenantId) }
}

export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const session = await getServerSession(authOptions)
  const sessionUser = session?.user as (NonNullable<typeof session>['user'] & { id: string; organizationId?: string; actualRole?: string }) | undefined
  if (!sessionUser?.id) throw new Error('UNAUTHENTICATED')

  const selectedOrganizationId = sessionUser.organizationId
  const isPlatformAdmin = sessionUser.actualRole === 'SUPER_ADMIN' || sessionUser.role === 'SUPER_ADMIN'
  let organizationId = isPlatformAdmin ? requestedTenantId ?? selectedOrganizationId : selectedOrganizationId
  if (!organizationId && isPlatformAdmin) {
    const organizations = await db.organization.findMany({
      where: { active: true },
      select: { id: true },
      take: 2,
      orderBy: { name: 'asc' },
    })
    if (organizations.length === 1) organizationId = organizations[0].id
  } else if (!organizationId) {
    const memberships = await db.organizationMembership.findMany({
      where: { userId: sessionUser.id, active: true, organization: { active: true } },
      select: { organizationId: true },
      take: 2,
      orderBy: { createdAt: 'asc' },
    })
    if (memberships.length === 1) organizationId = memberships[0].organizationId
  }
  if (!organizationId) throw new Error('مجموعهٔ جاری را انتخاب کنید')
  if (!isPlatformAdmin && requestedTenantId && requestedTenantId !== organizationId) throw new Error('دسترسی به این مجموعه مجاز نیست')
  if (!isPlatformAdmin) {
    const membership = await db.organizationMembership.findUnique({
      where: { userId_organizationId: { userId: sessionUser.id, organizationId } },
      select: { active: true, organization: { select: { active: true } } },
    })
    if (!membership?.active || !membership.organization.active) throw new Error('عضویت فعال برای این مجموعه پیدا نشد')
  }
  return ensureTenant(organizationId)
}
