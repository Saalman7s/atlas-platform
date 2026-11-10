// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/demo1-light-sidebar-page.tsx
import { Fragment, type ReactNode } from 'react'
import { Container } from '@atlas/ui'
import { Users, Building2, FileText, CreditCard } from 'lucide-react'
import { RiBankLine, RiFacebookCircleLine, RiStore2Line } from '@remixicon/react'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { getPersonnelDashboardData } from '@/lib/dashboard/get-personnel-dashboard-data'
import { db } from '@/lib/db'
import { isCreditLocked } from '@/lib/credit-module'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { getBalanceSheetGrowth, type BalanceSheetGrowthDataset } from '@/lib/finance/balance-sheet-growth'
import type { AtlasRole } from '@atlas/auth'
import {
  ChannelStats,
  EarningsChart,
  EntryCallout,
  Highlights,
  TeamMeeting,
  Teams,
  ComingSoonCover,
  ShareSummaryCard,
  BalanceSheetGrowthCard,
  type IHighlightsRows,
  type IHighlightsItems,
} from './_components'
import { formatNumber } from '@/lib/utils/format'
import { IdentityProblemsBanner, type IdentityProblem } from '@/components/shared/identity-problems-banner'

export default async function DashboardPage() {
  const user = await requireAuth()
  const data = await getDashboardData(user)

  const isPersonnelView = user.role === 'PERSONNEL'
  const creditLocked = await isCreditLocked(user)
  let shareQuantity = 0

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
  let identityProblems: IdentityProblem[] = []
  // ETB-M20 card 1 — فقط مدیریت مالی تعاونی (SUPER_ADMIN/ADMIN)، نه پرسنل/سهام‌دار و نه
  // OPERATOR/ORGANIZATION_ADMIN؛ کارت اصلاً رندر نمی‌شود، نه صرفاً پیام ۴۰۳.
  const canSeeBalanceSheetGrowth = !personnelRecord && FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)
  let balanceSheetGrowth: BalanceSheetGrowthDataset | null = null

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
    shareQuantity = Math.round(personnelData.shareValue / SHARE_UNIT_PRICE_RIAL)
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

    shareQuantity = Number((await db.share.aggregate({ where, _sum: { quantity: true } }))._sum.quantity ?? 0)
    installmentsCount = data.kpis.installments.count
    remainingAmount = data.kpis.installments.remainingAmount

    if (canSeeBalanceSheetGrowth) {
      balanceSheetGrowth = await getBalanceSheetGrowth()
    }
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
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <ShareSummaryCard
                title={personnelRecord ? 'سهام شما در تعاونی' : 'کل سهام تعاونی'}
                quantity={shareQuantity}
                valueRial={personnelRecord ? shareQuantity * SHARE_UNIT_PRICE_RIAL : undefined}
                href={personnelRecord ? '/dashboard/my-shares' : '/dashboard/shares'}
                footerLabel={personnelRecord ? 'مدیریت سهام' : 'مشاهده سهامداران'}
              />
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
                          از همین‌جا سهام خودتون رو مدیریت کنید یا سهم جدید بخرید. <br />
                          اعتبار ماهانه، خریدهای اعتباری و اقساط هم با راه‌اندازی سامانه اعتبار اینجا در دسترس خواهد بود.
                        </>
                      ),
                      primaryAction: { label: 'خرید سهام', href: '/dashboard/my-shares' },
                    }
                  : {})}
              />
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <ComingSoonCover active={creditLocked} title="آمار سامانه اعتبار">
                <div className="grid grid-cols-2 gap-5 lg:gap-7.5 h-full items-stretch">
                  <ChannelStats items={channelStatsItems} />
                </div>
              </ComingSoonCover>
            </div>
            <div className="lg:col-span-2">
              {canSeeBalanceSheetGrowth ? (
                // ETB-M20 — جای «نمودار تراز مالی — به‌زودی» برای مدیریت مالی تعاونی.
                <BalanceSheetGrowthCard data={balanceSheetGrowth} />
              ) : (
                <ComingSoonCover title="نمودار تراز مالی — ترازنامه">
                  <EarningsChart monthsData={monthsData} />
                </ComingSoonCover>
              )}
            </div>
          </div>
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5 items-stretch">
            <ComingSoonCover active={creditLocked} title="خلاصه‌ی سامانه اعتبار">
              <Highlights rows={highlightsRows} items={highlightsItems} />
            </ComingSoonCover>
            <ComingSoonCover active={creditLocked} title="اقساط">
              <TeamMeeting installmentsCount={installmentsCount} remainingAmount={remainingAmount} />
            </ComingSoonCover>
          </div>
          <ComingSoonCover active={creditLocked} title="آخرین اعتبارها">
            <Teams data={teamsData} />
          </ComingSoonCover>
        </div>
      </Container>
    </Fragment>
  )
}
