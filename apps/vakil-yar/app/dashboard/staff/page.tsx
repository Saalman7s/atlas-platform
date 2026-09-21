import { PageShell } from '@atlas/ui'
import { requireAuth, requireTenantPage, requireCapability } from '@/lib/current-user'
import { listStaff } from '@/lib/staff/staff-service'
import { planModel } from '@/lib/auth/capabilities'
import { StaffPanel } from './components/staff-panel'

export const metadata = { title: 'کارکنان و دسترسی‌ها' }

export default async function StaffPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()
  await requireCapability('staff.manage')

  const staff = await listStaff(user, tenantId)

  return (
    <PageShell
      title="کارکنان و دسترسی‌ها"
      description="تعریف منشی و کارمند دفتر با انتخاب دستی قابلیت‌ها — فهرست قابلیت‌ها از موتور دسترسی خوانده می‌شود"
    >
      <StaffPanel
        // فهرست قابلیت‌های قابل‌واگذاری مستقیماً از موتور دسترسی (planModel.capabilities)
        // می‌آید، نه فهرست دستی — طبق بند ۲ دستورالعمل نشست C
        allCapabilities={planModel.capabilities.map((c) => ({ key: c.key, label: c.label }))}
        initialStaff={staff.map((s) => ({
          membershipId: s.id,
          fullName: s.user.fullName,
          mobile: s.user.mobile,
          active: s.user.active,
          capabilities: s.permissionGrants.map((g) => g.capability),
        }))}
      />
    </PageShell>
  )
}
