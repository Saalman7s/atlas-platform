import { db } from '@/bonyad/lib/db'
import { requireAuth, type CurrentUser } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'

export type TenantScope = { user: CurrentUser; tenantId: string | null }

async function ensureTenant(organizationId: string) {
  const organization = await db.organization.findFirst({
    where: { id: organizationId, active: true },
    select: {
      id: true, name: true, slug: true, active: true,
      hostingTenant: { select: { id: true, name: true, slug: true, active: true, settings: { select: { id: true } } } },
    },
  })
  if (!organization) throw new Error('مجموعهٔ جاری معتبر نیست')
  const existing = organization.hostingTenant
  const fields = { name: organization.name, slug: organization.slug, active: organization.active }
  const tenant = existing?.name === fields.name && existing.slug === fields.slug && existing.active === fields.active ? existing
    : await db.tenant.upsert({
      where: { organizationId }, update: fields, create: { id: organization.id, organizationId, ...fields },
      select: { id: true, settings: { select: { id: true } } },
    })
  if (!tenant.settings) await db.tenantSettings.upsert({
    where: { tenantId: tenant.id }, update: {}, create: { tenantId: tenant.id, venueName: organization.name },
  })
  return tenant.id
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
