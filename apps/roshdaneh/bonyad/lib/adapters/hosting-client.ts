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
): HostingAdapter {
  return {
    async listTenants() {
      return (await getContext()).tenants
    },
    async getCurrentTenant() {
      const { tenants, currentTenantId } = await getContext()
      return tenants.find((tenant) => tenant.id === currentTenantId) ?? null
    },
    async listMemberships(tenantId) {
      const response = await fetch(
        `/api/hosting/memberships?tenantId=${encodeURIComponent(tenantId)}`,
        { cache: 'no-store' },
      )
      if (!response.ok) throw new Error('دریافت عضویت‌های مجموعه ناموفق بود')
      return (await response.json()) as { memberships: Membership[]; canManage: boolean }
    },
    async selectTenant(tenantId) {
      await updateSession({ organizationId: tenantId })
      const { currentTenantId } = await getContext()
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
    },
    async updateMembershipRole(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role: input.role }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر نقش ناموفق بود')
    },
    async setMembershipActive(input) {
      const response = await fetch(`/api/hosting/memberships/${input.membershipId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ active: input.active }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'تغییر عضویت ناموفق بود')
    },
  }
}
