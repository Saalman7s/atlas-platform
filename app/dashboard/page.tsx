import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { Container } from '@/components/common/container'
import { Card } from '@/components/ui/card'
import { authOptions } from '@/lib/auth'
import { currentUser } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { formatDateTime, formatNumber } from '@/lib/utils/format'
import { DashboardKpiCards } from './_components/dashboard-kpi-cards'
import { DashboardRecentCredits } from './_components/dashboard-recent-credits'
import { DashboardRecentExpenses } from './_components/dashboard-recent-expenses'
import { DashboardTodayInstallments } from './_components/dashboard-today-installments'
import { DashboardAlerts } from './_components/dashboard-alerts'
import { DashboardMonthlySummary } from './_components/dashboard-monthly-summary'

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/login')

  const user = await currentUser()
  if (!user) redirect('/login')

  const data = await getDashboardData(user)

  const kpis = [
    {
      title: 'کل اعتبارات',
      value: formatNumber(data.kpis.totalCredits),
      icon: 'wallet',
      colorClass: 'bg-primary/10 text-primary',
      change: data.kpis.changes.totalCredits,
    },
    {
      title: 'اعتبارات فعال',
      value: formatNumber(data.kpis.activeCredits),
      icon: 'check-circle',
      colorClass: 'bg-success/10 text-success',
      change: data.kpis.changes.activeCredits,
    },
    {
      title: 'کل اقساط وصول‌شده',
      value: formatNumber(data.kpis.paidInstallments),
      icon: 'dollar',
      colorClass: 'bg-emerald-500/10 text-emerald-600',
      change: data.kpis.changes.paidInstallments,
    },
    {
      title: 'اقساط معوق',
      value: formatNumber(data.kpis.overdueInstallments.count),
      subtitle: `${formatNumber(data.kpis.overdueInstallments.amount)} ریال`,
      icon: 'notification-bing',
      colorClass: 'bg-destructive/10 text-destructive',
    },
    {
      title: 'قراردادهای فعال',
      value: formatNumber(data.kpis.activeContracts),
      icon: 'file-text',
      colorClass: 'bg-violet-500/10 text-violet-600',
      change: data.kpis.changes.activeContracts,
    },
    {
      title: 'پرسنل فعال',
      value: formatNumber(data.kpis.activePersonnel),
      icon: 'people',
      colorClass: 'bg-cyan-500/10 text-cyan-600',
      change: data.kpis.changes.activePersonnel,
    },
  ]

  return (
    <Container className="space-y-6">
      <Card className="p-6 bg-gradient-to-l from-primary/10 to-transparent border-primary/20">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">سلام، {data.user.name}! 👋</h1>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span>آخرین ورود: {formatDateTime(data.user.lastLogin)}</span>
            <span>نقش: <span className="text-primary font-medium">{roleLabels[data.user.role] ?? data.user.role}</span></span>
          </div>
        </div>
      </Card>

      <DashboardKpiCards items={kpis} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DashboardRecentCredits items={data.recentCredits} />
        <DashboardRecentExpenses items={data.recentExpenses} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DashboardTodayInstallments items={data.todayInstallments} />
        <DashboardAlerts alerts={data.alerts} />
      </div>

      <DashboardMonthlySummary
        income={data.currentMonth.installmentIncome}
        expenses={data.currentMonth.expenses}
        net={data.currentMonth.netProfitLoss}
      />
    </Container>
  )
}
