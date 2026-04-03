import Link from 'next/link'
import { Users, Building2, FileText, CreditCard, ReceiptText, TrendingUp, ArrowUpRight, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { DashboardAlerts } from '@/app/dashboard/_components/dashboard-alerts'
import { DashboardMonthlySummary } from '@/app/dashboard/_components/dashboard-monthly-summary'
import { formatNumber } from '@/lib/utils/format'
import { db } from '@/lib/db'

export default async function DashboardPage() {
  const user = await requireAuth()
  const data = await getDashboardData(user)

  const organizationId = user.role === 'SUPER_ADMIN' ? undefined : user.organizationId ?? undefined
  const where = organizationId ? { organizationId } : {}

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const [
    recentCredits,
    todayInstallments,
    overdueCount,
    overdueSumResult,
    expiringContracts,
    pendingExpenses,
    monthInstallments,
    monthExpenses,
  ] = await Promise.all([
    db.creditRequest.findMany({ where, include: { supplier: { select: { name: true } }, personnel: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
    db.installment.findMany({ where: { ...where, status: 'PENDING' }, include: { personnel: { select: { firstName: true, lastName: true } }, supplier: { select: { name: true } } }, orderBy: { invoiceDate: 'asc' }, take: 5 }),
    db.installment.count({ where: { ...where, status: 'OVERDUE' } }),
    db.installment.aggregate({ where: { ...where, status: 'OVERDUE' }, _sum: { installmentValue: true } }),
    db.contract.count({ where: { ...where, endDate: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) } } }),
    db.expense.count({ where: { ...where, status: 'PENDING' } }),
    db.installment.aggregate({ where: { ...where, invoiceDate: { gte: monthStart, lt: monthEnd } }, _sum: { installmentValue: true } }),
    db.expense.aggregate({ where: { ...where, expenseDate: { gte: monthStart, lt: monthEnd }, status: { not: 'REJECTED' } }, _sum: { amount: true } }),
  ])

  const monthIncome = Number(monthInstallments._sum.installmentValue ?? 0)
  const monthExpenseTotal = Number(monthExpenses._sum.amount ?? 0)

  const alerts = {
    overdueInstallments: { count: overdueCount, amount: Number(overdueSumResult._sum.installmentValue ?? 0) },
    expiringContracts,
    overBudgetPromotions: 0,
    pendingExpenses,
  }

  const kpiItems = [
    { title: 'پرسنل فعال', value: formatNumber(data.kpis.personnel), icon: Users, color: 'text-primary bg-primary/10', change: null, href: '/dashboard/personnel' },
    { title: 'تأمین‌کنندگان', value: formatNumber(data.kpis.suppliers), icon: Building2, color: 'text-success bg-success/10', change: null, href: '/dashboard/suppliers' },
    { title: 'قراردادها', value: formatNumber(data.kpis.contracts), icon: FileText, color: 'text-warning bg-warning/10', change: null, href: '/dashboard/contracts' },
    { title: 'درخواست‌های اعتبار', value: formatNumber(data.kpis.requests), icon: CreditCard, color: 'text-destructive bg-destructive/10', change: null, href: '/dashboard/credits' },
    { title: 'تعداد اقساط', value: formatNumber(data.kpis.installments.count), icon: ReceiptText, color: 'text-info bg-info/10', badge: overdueCount > 0 ? { text: overdueCount + ' معوق', variant: 'destructive' as const } : null, href: '/dashboard/installments' },
    { title: 'مانده اقساط', value: formatNumber(data.kpis.installments.remainingAmount) + ' ﷼', icon: TrendingUp, color: 'text-violet-500 bg-violet-500/10', change: null, href: '/dashboard/profit-loss' },
  ]

  const creditStatusLabel: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' | 'primary' | 'outline' }> = {
    PENDING: { label: 'در انتظار', variant: 'warning' },
    FINANCIAL_REVIEW: { label: 'بررسی مالی', variant: 'secondary' },
    APPROVED: { label: 'تأیید شده', variant: 'success' },
    REJECTED: { label: 'رد شده', variant: 'destructive' },
    CANCELLED: { label: 'لغو شده', variant: 'secondary' },
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>داشبورد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">خوش آمدید، {data.user.name}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/credits/new"><Button variant="primary" size="sm">درخواست اعتبار جدید</Button></Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 lg:gap-5">
            {kpiItems.map((item) => (
              <Link key={item.title} href={item.href}>
                <Card className="h-full hover:border-primary/40 transition-colors cursor-pointer">
                  <CardContent className="p-5 flex flex-col gap-3.5 h-full">
                    <div className="flex items-center justify-between">
                      <div className={`size-10 rounded-xl flex items-center justify-center ${item.color}`}>
                        <item.icon className="size-5" />
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground/40" />
                    </div>
                    <div className="mt-auto">
                      <p className="text-2xl font-bold text-mono leading-none mb-1.5">{item.value}</p>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs text-muted-foreground">{item.title}</p>
                        {'badge' in item && item.badge && (
                          <Badge variant={item.badge.variant} appearance="light" size="sm" className="text-[10px]">{item.badge.text}</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Alerts */}
          <DashboardAlerts alerts={alerts} />

          {/* Recent Credits + Today Installments */}
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">
            {/* آخرین اعتبارات */}
            <Card>
              <CardHeader>
                <CardTitle>آخرین درخواست‌های اعتبار</CardTitle>
                <Link href="/dashboard/credits" className="text-sm text-primary hover:underline ms-auto">مشاهده همه</Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentCredits.map((c) => {
                    const st = creditStatusLabel[c.status] ?? { label: c.status, variant: 'secondary' as const }
                    return (
                      <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">{c.personnel.firstName} {c.personnel.lastName}</span>
                          <span className="text-xs text-muted-foreground">{c.supplier.name}</span>
                        </div>
                        <Badge variant={st.variant} appearance="light" size="sm">{st.label}</Badge>
                      </div>
                    )
                  })}
                  {recentCredits.length === 0 && <p className="px-5 py-8 text-sm text-center text-muted-foreground">داده‌ای موجود نیست</p>}
                </div>
              </CardContent>
            </Card>

            {/* اقساط در انتظار */}
            <Card>
              <CardHeader>
                <CardTitle>اقساط در انتظار پرداخت</CardTitle>
                <Link href="/dashboard/installments" className="text-sm text-primary hover:underline ms-auto">مشاهده همه</Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {todayInstallments.map((i) => (
                    <div key={i.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-sm font-medium truncate">{i.personnel.firstName} {i.personnel.lastName}</span>
                        <span className="text-xs text-muted-foreground">{i.supplier.name}</span>
                      </div>
                      <span className="text-sm font-mono font-semibold shrink-0">{formatNumber(Number(i.installmentValue))} ﷼</span>
                    </div>
                  ))}
                  {todayInstallments.length === 0 && <p className="px-5 py-8 text-sm text-center text-muted-foreground">اقساط معوقی وجود ندارد ✅</p>}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Summary Chart */}
          <DashboardMonthlySummary income={monthIncome} expenses={monthExpenseTotal} net={monthIncome - monthExpenseTotal} />

        </div>
      </Container>
    </>
  )
}
