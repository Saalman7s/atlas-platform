import type { HostingAdapter, Membership, TenantId, TenantSummary } from '@atlas/hosting'

interface ContextResponse {
  tenants: TenantSummary[]
  currentTenantId: TenantId | null
  memberships: Membership[]
  canManage: boolean
}

async function getContext(): Promise<ContextResponse> {
  const response = await fetch('/api/hosting/context', { cache: 'no-store' })
  if (!response.ok) throw new Error('دریافت مجموعه‌های مجاز ناموفق بود')
  return response.json() as Promise<ContextResponse>
}

export function createHostingAdapter(
  updateSession: (data: { organizationId: TenantId }) => Promise<unknown>,
): HostingAdapter {
  // The provider asks for tenant list and current tenant at the same time. Share
  // that response so dashboard startup needs one request instead of two.
  let contextRequest: Promise<ContextResponse> | null = null
  const readContext = () => {
    contextRequest ??= getContext().catch((error) => {
      contextRequest = null
      throw error
    })
    return contextRequest
  }
  const invalidateContext = () => {
    contextRequest = null
  }

  return {
    async listTenants() {
      return (await readContext()).tenants
    },
    async getCurrentTenant() {
      const { tenants, currentTenantId } = await readContext()
      return tenants.find((tenant) => tenant.id === currentTenantId) ?? null
    },
    async listMemberships(tenantId) {
      const context = await readContext()
      if (context.currentTenantId === tenantId) {
        return { memberships: context.memberships, canManage: context.canManage }
      }
      const response = await fetch(
        `/api/hosting/memberships?tenantId=${encodeURIComponent(tenantId)}`,
        { cache: 'no-store' },
      )
      if (!response.ok) throw new Error('دریافت عضویت‌های مجموعه ناموفق بود')
      return (await response.json()) as { memberships: Membership[]; canManage: boolean }
    },
    async selectTenant(tenantId) {
      await updateSession({ organizationId: tenantId })
      invalidateContext()
      const { currentTenantId } = await readContext()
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
      invalidateContext()
    },
    async updateMembershipRole(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role: input.role }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر نقش ناموفق بود')
      invalidateContext()
    },
    async setMembershipActive(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ active: input.active }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر عضویت ناموفق بود')
      invalidateContext()
    },
  }
}
