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
  const user = await requireAuth()
  const isPlatformAdmin = user.role === Role.SUPERADMIN
  const organizationId = isPlatformAdmin ? requestedTenantId ?? user.tenantId : user.tenantId
  if (!organizationId) throw new Error('مجموعهٔ جاری را انتخاب کنید')
  if (!isPlatformAdmin && requestedTenantId && requestedTenantId !== organizationId) throw new Error('دسترسی به این مجموعه مجاز نیست')
  return ensureTenant(organizationId)
}
