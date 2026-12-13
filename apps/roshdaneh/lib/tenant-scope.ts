import { requireAuth, type CurrentUser } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export type TenantScope = {
  user: CurrentUser
  tenantId: string | null
}

export async function getTenantScope(): Promise<TenantScope> {
  const user = await requireAuth()
  return { user, tenantId: user.tenantId ?? null }
}

export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const user = await requireAuth()
  if (!requestedTenantId && user.tenantId) return user.tenantId
  const tenant = requestedTenantId && await mizbanDb.tenant.findFirst({
    where: { id: requestedTenantId, active: true },
    select: { id: true },
  })
  if (!tenant) throw new Error('tenant not found')
  return tenant.id
}
