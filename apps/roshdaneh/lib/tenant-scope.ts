import { requireAuth, type CurrentUser } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export type TenantScope = {
  user: CurrentUser
  tenantId: string | null
}

export async function getTenantScope(): Promise<TenantScope> {
  const user = await requireAuth()
  const tenant = await mizbanDb.tenant.findFirst({ select: { id: true } })
  return { user, tenantId: tenant?.id ?? null }
}

export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const tenant = await mizbanDb.tenant.findFirst({ select: { id: true } })
  if (!tenant) throw new Error('tenant not found')
  return requestedTenantId ?? tenant.id
}