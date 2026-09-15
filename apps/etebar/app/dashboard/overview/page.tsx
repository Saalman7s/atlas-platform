// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/demo1-light-sidebar-page.tsx
import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Users, Building2, FileText, CreditCard, Lock } from 'lucide-react'
import { RiBankLine, RiFacebookCircleLine, RiStore2Line } from '@remixicon/react'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { getPersonnelDashboardData } from '@/lib/dashboard/get-personnel-dashboard-data'
import { db } from '@/lib/db'
import {
  ChannelStats,
  EarningsChart,
  EntryCallout,
  Highlights,
  TeamMeeting,
  Teams,
  type IHighlightsRows,
  type IHighlightsItems,
} from './_components'
import { formatNumber } from '@/lib/utils/format'
import { IdentityProblemsBanner, type IdentityProblem } from '@/components/shared/identity-problems-banner'

export default async function DashboardPage() {
  const user = await requireAuth()
  const data = await getDashboardData(user)

  const isPersonnelView = user.role === 'PERSONNEL'

  // در «پنل شخصی» (پرسنل واقعی یا مدیری که سوییچ کرده)، تمام دیتای این
  // صفحه scoped به خودِ همین پرسنل می‌شه — layout/کامپوننت‌ها بدون تغییر
  // می‌مونن، فقط منبع داده عوض می‌شه.
  const personnelRecord = isPersonnelView
    ? await db.personnel.findFirst({ where: { mobile: user.phone ?? undefined, deletedAt: null } })
    : null

  let channelStatsItems: Array<{ icon: typeof Users; info: ReactNode; desc: string; path: string }>
  let monthIncome: number
  let monthExpenseTotal: number
  let highlightsRows: IHighlightsRows
  let highlightsItems: IHighlightsItems
  let monthsData: Array<{ income: number; expenses: number }>
  let teamsData: Array<{ id: string; name: string; amount: number; status: string; statusVariant: 'success' | 'warning' | 'destructive' | 'secondary'; date: Date }>
  let installmentsCount: number
  let remainingAmount: number
  // نمودار «تراز مالی ماهانه» برای پرسنل فقط برای سهامداران تعاونی نشون داده
  // می‌شه؛ بقیه یک کاور با پیام «مخصوص سهامداران» می‌بینن. برای مدیر (دید
  // سازمانی) همیشه باز است.
  let showEarningsCover = false
  let identityProblems: IdentityProblem[] = []

  if (personnelRecord) {
    const personnelData = await getPersonnelDashboardData(personnelRecord)
    const channelStatsIcons = [CreditCard, FileText, Building2, Users]
    channelStatsItems = personnelData.channelStatsItems.map((item, i) => ({
      ...item,
      icon: channelStatsIcons[i],
      info: i === 0 ? (
        <>
          {item.info}
          <span className="text-sm font-normal text-muted-foreground ms-1">میلیون ریال</span>
        </>
      ) : item.info,
    }))
    monthIncome = personnelData.monthIncome
    monthExpenseTotal = personnelData.monthExpenseTotal
    highlightsRows = personnelData.highlightsRows
    highlightsItems = personnelData.highlightsItems
    monthsData = personnelData.monthsData
    teamsData = personnelData.teamsData
    installmentsCount = personnelData.installmentsCount
    remainingAmount = personnelData.remainingAmount
    showEarningsCover = !personnelData.isShareholder
    identityProblems = personnelData.identityProblems
  } else {
    const organizationId = user.role === 'SUPER_ADMIN' ? undefined : user.organizationId ?? undefined
    const where = organizationId ? { organizationId } : {}

    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    // Get last 12 months data for chart
    monthsData = await Promise.all(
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
      overdueCount,
      expiringContracts,
      pendingExpenses,
      monthRevenues,
      monthExpenses,
      installmentsAgg,
    ] = await Promise.all([
      db.creditRequest.findMany({ where, include: { personnel: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
      db.installment.count({ where: { ...where, status: 'OVERDUE' } }),
      db.contract.count({ where: { ...where, endDate: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) } } }),
      db.expense.count({ where: { ...where, status: 'PENDING' } }),
      db.revenue.aggregate({ where: { ...where, createdAt: { gte: monthStart, lt: monthEnd } }, _sum: { amount: true } }),
      db.expense.aggregate({ where: { ...where, expenseDate: { gte: monthStart, lt: monthEnd }, status: { not: 'REJECTED' } }, _sum: { amount: true } }),
      db.installment.aggregate({ where, _sum: { remainingAmount: true }, _count: true }),
    ])

    // Channel Stats Items (KPIs)
    channelStatsItems = [
      { icon: Users, info: String(data.kpis.personnel), desc: 'پرسنل فعال', path: '/dashboard/personnel' },
      { icon: Building2, info: String(data.kpis.suppliers), desc: 'تأمین‌کنندگان', path: '/dashboard/suppliers' },
      { icon: FileText, info: String(data.kpis.contracts), desc: 'قراردادها', path: '/dashboard/contracts' },
      { icon: CreditCard, info: String(data.kpis.requests), desc: 'درخواست‌های اعتبار', path: '/dashboard/credits' },
    ]

    monthIncome = Number(monthRevenues._sum.amount ?? 0)
    monthExpenseTotal = Number(monthExpenses._sum.amount ?? 0)

    highlightsRows = [
      { icon: RiStore2Line, text: 'اقساط معوق', total: overdueCount, href: '/dashboard/installments/overdue' },
      { icon: RiBankLine, text: 'قراردادهای در حال انقضا', total: expiringContracts, href: '/dashboard/contracts' },
      { icon: RiFacebookCircleLine, text: 'هزینه‌های در انتظار', total: pendingExpenses, href: '/dashboard/expenses' },
    ]
    highlightsItems = [
      { badgeColor: 'bg-destructive', label: 'اقساط معوق' },
      { badgeColor: 'bg-amber-500', label: 'قراردادها' },
      { badgeColor: 'bg-primary', label: 'هزینه‌ها' },
    ]

    const creditStatusLabel: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' }> = {
      PENDING: { label: 'در انتظار', variant: 'warning' },
      FINANCIAL_REVIEW: { label: 'بررسی مالی', variant: 'secondary' },
      APPROVED: { label: 'تأیید شده', variant: 'success' },
      REJECTED: { label: 'رد شده', variant: 'destructive' },
      CANCELLED: { label: 'لغو شده', variant: 'secondary' },
    }

    teamsData = recentCredits.map((c) => {
      const st = creditStatusLabel[c.status] || { label: c.status, variant: 'secondary' as const }
      return { id: c.id, name: `${c.personnel.firstName} ${c.personnel.lastName}`, amount: Number(c.monthlyLimit), status: st.label, statusVariant: st.variant, date: c.createdAt }
    })

    installmentsCount = data.kpis.installments.count
    remainingAmount = data.kpis.installments.remainingAmount
  }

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
          {identityProblems.length > 0 && <IdentityProblemsBanner problems={identityProblems} />}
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
                {...(personnelRecord
                  ? {
                      description: (
                        <>
                          از همین‌جا اعتبار ماهانه، خریدهای اعتباری و اقساط خودتون رو پیگیری کنید. <br />
                          اگه عضو تعاونی هستید، می‌تونید سهام خودتون رو مدیریت کنید یا سهم جدید بخرید.
                        </>
                      ),
                      footerLabel: 'مدیریت و خرید سهام',
                      footerHref: '/dashboard/my-shares',
                    }
                  : {})}
              />
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <Highlights rows={highlightsRows} items={highlightsItems} />
            </div>
            <div className="lg:col-span-2 relative">
              <EarningsChart monthsData={monthsData} />
              {showEarningsCover && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-2 text-center px-6">
                    <Lock className="size-6 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">این بخش مخصوص سهامداران تعاونی می‌باشد</p>
                    <Button mode="link" underlined="dashed" asChild>
                      <Link href="/dashboard/my-shares">عضویت در سهام تعاونی</Link>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <TeamMeeting
                installmentsCount={installmentsCount}
                remainingAmount={remainingAmount}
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
