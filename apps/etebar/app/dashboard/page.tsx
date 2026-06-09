// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/demo1-light-sidebar-page.tsx
import { Fragment } from 'react'
import { Container } from '@/components/common/container'
import { Users, Building2, FileText, CreditCard } from 'lucide-react'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { db } from '@/lib/db'
import {
  ChannelStats,
  EarningsChart,
  EntryCallout,
  Highlights,
  TeamMeeting,
  Teams,
} from './_components'
import { formatNumber } from '@/lib/utils/format'

export default async function DashboardPage() {
  const user = await requireAuth()
  const data = await getDashboardData(user)

  const organizationId = user.role === 'SUPER_ADMIN' ? undefined : user.organizationId ?? undefined
  const where = organizationId ? { organizationId } : {}

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  // Get last 12 months data for chart
  const monthsData = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      // Start from 11 months ago to current month (last 12 months including current)
      const monthDate = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - 11 + i + 1, 1)
      
      const [revenues, expenses] = await Promise.all([
        db.revenue.aggregate({ where: { ...where, createdAt: { gte: monthDate, lt: nextMonth } }, _sum: { amount: true } }),
        db.expense.aggregate({ where: { ...where, expenseDate: { gte: monthDate, lt: nextMonth }, status: { not: 'REJECTED' } }, _sum: { amount: true } }),
      ])
      
      return {
        income: Number(revenues._sum.amount ?? 0),
        expenses: Number(expenses._sum.amount ?? 0),
      }
    })
  )

  // Fetch dashboard data
  const [
    recentCredits,
    todayInstallments,
    overdueCount,
    overdueSumResult,
    expiringContracts,
    pendingExpenses,
    monthRevenues,
    monthExpenses,
  ] = await Promise.all([
    db.creditRequest.findMany({ where, include: { personnel: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
    db.installment.findMany({ where: { ...where, status: 'PENDING' }, include: { personnel: { select: { firstName: true, lastName: true } }, supplier: { select: { name: true } } }, orderBy: { invoiceDate: 'asc' }, take: 5 }),
    db.installment.count({ where: { ...where, status: 'OVERDUE' } }),
    db.installment.aggregate({ where: { ...where, status: 'OVERDUE' }, _sum: { installmentValue: true } }),
    db.contract.count({ where: { ...where, endDate: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) } } }),
    db.expense.count({ where: { ...where, status: 'PENDING' } }),
    db.revenue.aggregate({ where: { ...where, createdAt: { gte: monthStart, lt: monthEnd } }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { ...where, expenseDate: { gte: monthStart, lt: monthEnd }, status: { not: 'REJECTED' } }, _sum: { amount: true } }),
  ])

  // Channel Stats Items (KPIs)
  const channelStatsItems = [
    { icon: Users, info: String(data.kpis.personnel), desc: 'پرسنل فعال', path: '/dashboard/personnel' },
    { icon: Building2, info: String(data.kpis.suppliers), desc: 'تأمین‌کنندگان', path: '/dashboard/suppliers' },
    { icon: FileText, info: String(data.kpis.contracts), desc: 'قراردادها', path: '/dashboard/contracts' },
    { icon: CreditCard, info: String(data.kpis.requests), desc: 'درخواست‌های اعتبار', path: '/dashboard/credits' },
  ]

  const monthIncome = Number(monthRevenues._sum.amount ?? 0)
  const monthExpenseTotal = Number(monthExpenses._sum.amount ?? 0)

  const alerts = {
    overdueInstallments: { count: overdueCount, amount: Number(overdueSumResult._sum.installmentValue ?? 0) },
    expiringContracts,
    overBudgetPromotions: 0,
    pendingExpenses,
  }

  const creditStatusLabel: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' }> = {
    PENDING: { label: 'در انتظار', variant: 'warning' },
    FINANCIAL_REVIEW: { label: 'بررسی مالی', variant: 'secondary' },
    APPROVED: { label: 'تأیید شده', variant: 'success' },
    REJECTED: { label: 'رد شده', variant: 'destructive' },
    CANCELLED: { label: 'لغو شده', variant: 'secondary' },
  }

  const teamsData = recentCredits.map((c) => {
    const st = creditStatusLabel[c.status] || { label: c.status, variant: 'secondary' as const }
    return { id: c.id, name: `${c.personnel.firstName} ${c.personnel.lastName}`, amount: Number(c.monthlyLimit), status: st.label, statusVariant: st.variant, date: c.createdAt }
  })

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>داشبورد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">خوش آمدید، {data.user.name}</p>
          </ToolbarHeading>
          <ToolbarActions>
            {/* TODO: Add date picker or action buttons */}
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid gap-5 lg:gap-7.5">
          <div className="grid lg:grid-cols-3 gap-y-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <div className="grid grid-cols-2 gap-5 lg:gap-7.5 h-full items-stretch">
                <ChannelStats items={channelStatsItems} />
              </div>
            </div>
            <div className="lg:col-span-2">
              <EntryCallout 
                className="h-full"
                income={monthIncome}
                expenses={monthExpenseTotal}
                net={monthIncome - monthExpenseTotal}
              />
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <Highlights alerts={alerts} />
            </div>
            <div className="lg:col-span-2">
              <EarningsChart monthsData={monthsData} />
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <TeamMeeting 
                installmentsCount={data.kpis.installments.count}
                remainingAmount={data.kpis.installments.remainingAmount}
              />
            </div>
            <div className="lg:col-span-2">
              <Teams data={teamsData} />
            </div>
          </div>
        </div>
      </Container>
    </Fragment>
  )
}
