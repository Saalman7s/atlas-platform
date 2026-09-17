import { db } from '@/lib/db'
import { DEFAULT_TENANT_NAME } from './tenant-name-constants'

export async function getTenantName(organizationId: string | null | undefined): Promise<string> {
  if (!organizationId) return DEFAULT_TENANT_NAME
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  })
  return org?.name?.trim() || DEFAULT_TENANT_NAME
}
