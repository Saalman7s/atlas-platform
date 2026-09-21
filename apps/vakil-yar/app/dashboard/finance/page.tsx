import { notFound } from 'next/navigation'
import { PageShell } from '@atlas/ui'
import { requireAuth, requireTenantPage } from '@/lib/current-user'
import { getFinanceScope, listOfficeMembers, listTransactions } from '@/lib/finance/finance-service'
import { listClientsForTenant } from '@/lib/case/client-service'
import { FinancePanel } from './components/finance-panel'

export const metadata = { title: 'حساب مالی' }

export default async function FinancePage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()

  // بدون finance.simple.manage و بدون accounting.integrated.manage (مثلاً کارآموز پایه)
  // این صفحه اصلاً معنا ندارد — نه شرط دستی روی roleKey، از can() داخل سرویس.
  const scope = await getFinanceScope(user)
  if (!scope) notFound()

  const [transactions, members, clients] = await Promise.all([
    listTransactions(user, tenantId),
    scope === 'office' ? listOfficeMembers(user, tenantId) : Promise.resolve([]),
    listClientsForTenant(tenantId),
  ])

  return (
    <PageShell
      title="حساب مالی"
      description={
        scope === 'office'
          ? 'درآمد و هزینه‌ی دفتر و همه‌ی اعضا با تاریخ جلالی'
          : 'درآمد و هزینه‌ی حساب شخصی شما با تاریخ جلالی'
      }
    >
      <FinancePanel
        scope={scope}
        initialTransactions={JSON.parse(JSON.stringify(transactions))}
        members={members.map((m) => ({ membershipId: m.id, fullName: m.user.fullName, roleKey: m.roleKey }))}
        clients={clients.map((c) => ({ id: c.id, fullName: c.fullName }))}
        currentMembershipId={user.membershipId ?? ''}
      />
    </PageShell>
  )
}
