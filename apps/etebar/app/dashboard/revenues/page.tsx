import { Suspense } from 'react'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { RevenuesStats } from './_components/revenues-stats'
import { RevenuesTable } from './_components/revenues-table'
import { Skeleton } from '@atlas/ui'

export const metadata = { title: 'درآمدها | اعتبار' }

async function getRevenueData(orgId: string) {
  const [total, serviceFee, supplierCommission, advertisingFee, promotionRevenue] = await Promise.all([
    db.revenue.aggregate({ where: { organizationId: orgId }, _sum: { amount: true } }),
    db.revenue.aggregate({ where: { organizationId: orgId, source: 'SERVICE_FEE' }, _sum: { amount: true } }),
    db.revenue.aggregate({ where: { organizationId: orgId, source: 'SUPPLIER_COMMISSION' }, _sum: { amount: true } }),
    db.revenue.aggregate({ where: { organizationId: orgId, source: 'ADVERTISING_FEE' }, _sum: { amount: true } }),
    db.revenue.aggregate({ where: { organizationId: orgId, source: 'PROMOTION_REVENUE' }, _sum: { amount: true } }),
  ])
  return {
    total: Number(total._sum.amount ?? 0),
    serviceFee: Number(serviceFee._sum.amount ?? 0),
    supplierCommission: Number(supplierCommission._sum.amount ?? 0),
    advertisingFee: Number(advertisingFee._sum.amount ?? 0),
    promotionRevenue: Number(promotionRevenue._sum.amount ?? 0),
  }
}

export default async function RevenuesPage() {
  const user = await requireRole(FINANCE_ADMIN_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  if (!user.organizationId) redirect('/dashboard')
  const stats = await getRevenueData(user.organizationId)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>درآمدها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مشاهده و تحلیل منابع درآمد سازمان</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:5}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <RevenuesStats stats={stats} />
          </Suspense>
          <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
            <RevenuesTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
