import { db } from '@/lib/db'
import { requireAuth, type CurrentUser } from '@/lib/hosting/current-user'
import { Role } from '@/lib/hosting/db'

export type TenantScope = { user: CurrentUser; tenantId: string | null }

export async function getTenantScope(): Promise<TenantScope> {
  const user = await requireAuth()
  // The host migration backfills one tenant per organization with identical IDs;
  // tenant creation keeps that invariant. The auth callback also revalidates the
  // active membership and organization for every session request.
  return { user, tenantId: user.tenantId ?? null }
}

export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const user = await requireAuth()
  const organizationId = user.role === Role.SUPERADMIN ? requestedTenantId ?? user.tenantId : user.tenantId
  if (!organizationId) throw new Error('مجموعهٔ جاری را انتخاب کنید')
  if (user.role !== Role.SUPERADMIN && requestedTenantId && requestedTenantId !== organizationId) {
    throw new Error('دسترسی به این مجموعه مجاز نیست')
  }
  if (user.role === Role.SUPERADMIN && requestedTenantId) {
    const organization = await db.organization.findFirst({
      where: { id: organizationId, active: true },
      select: { id: true },
    })
    if (!organization) throw new Error('مجموعهٔ جاری معتبر نیست')
  }
  return organizationId
}
