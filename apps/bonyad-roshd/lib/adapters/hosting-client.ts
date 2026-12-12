import type { HostingAdapter, Membership, TenantId, TenantSummary } from '@atlas/hosting'

interface ContextResponse {
  tenants: TenantSummary[]
  currentTenantId: TenantId | null
}

async function getContext(): Promise<ContextResponse> {
  const response = await fetch('/api/hosting/context', { cache: 'no-store' })
  if (!response.ok) throw new Error('دریافت مجموعه‌های مجاز ناموفق بود')
  return response.json() as Promise<ContextResponse>
}

export function createHostingAdapter(
  updateSession: (data: { organizationId: TenantId }) => Promise<unknown>,
  options: { skipMemberships?: boolean } = {},
): HostingAdapter {
  let contextRequest: Promise<ContextResponse> | undefined
  const cachedContext = () => {
    contextRequest ??= getContext().catch((error) => {
      contextRequest = undefined
      throw error
    })
    return contextRequest
  }
  return {
    async listTenants() {
      return (await cachedContext()).tenants
    },
    async getCurrentTenant() {
      const { tenants, currentTenantId } = await cachedContext()
      return tenants.find((tenant) => tenant.id === currentTenantId) ?? null
    },
    async listMemberships(tenantId) {
      if (options.skipMemberships) return { memberships: [], canManage: false }
      const response = await fetch(
        `/api/hosting/memberships?tenantId=${encodeURIComponent(tenantId)}`,
        { cache: 'no-store' },
      )
      if (!response.ok) throw new Error('دریافت عضویت‌های مجموعه ناموفق بود')
      return (await response.json()) as { memberships: Membership[]; canManage: boolean }
    },
    async selectTenant(tenantId) {
      await updateSession({ organizationId: tenantId })
      contextRequest = undefined
      const { currentTenantId } = await cachedContext()
      if (currentTenantId !== tenantId) throw new Error('تعویض مجموعه تأیید نشد')
    },
    async upsertMembership(input) {
      const response = await fetch('/api/hosting/memberships', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'ذخیرهٔ عضویت ناموفق بود')
      contextRequest = undefined
    },
    async updateMembershipRole(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role: input.role }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر نقش ناموفق بود')
      contextRequest = undefined
    },
    async setMembershipActive(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ active: input.active }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر عضویت ناموفق بود')
      contextRequest = undefined
    },
  }
}
