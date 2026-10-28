import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { FINANCIAL_REPORT_ROLES } from '@/lib/authz/roles'
import { redirect } from 'next/navigation'
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart } from 'lucide-react'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Card, CardHeader, CardContent } from '@atlas/ui'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

export const metadata = { title: 'گزارش مالی | اعتبار' }

/* ───────── StatCard ───────── */

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  color: string
}

function StatCard({ icon: Icon, label, value, sub, color }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="size-5" />
          </div>
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-2xl font-semibold text-mono">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

/* ───────── Data Fetching ───────── */

async function getProfitLossData(orgId: string) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const [revenueAgg, expenseAgg, purchasesAgg] = await Promise.all([
    db.revenue.aggregate({
      where: { organizationId: orgId },
      _sum: { amount: true },
    }),
    db.expense.aggregate({
      where: { organizationId: orgId },
      _sum: { amount: true },
    }),
    db.purchaseRequest.aggregate({
      where: { 
        organizationId: orgId,
        status: 'COMPLETED',
        completedAt: { gte: monthStart, lt: monthEnd }
      },
      _sum: { totalAmount: true },
    }),
  ])

  const revenue = Number(revenueAgg._sum.amount ?? 0)
  const expenses = Number(expenseAgg._sum.amount ?? 0)
  const purchases = Number(purchasesAgg._sum.totalAmount ?? 0)

  return { revenue, expenses, purchases, net: revenue - expenses }
}

/* ───────── Page ───────── */

export default async function FinancialReportPage() {
  const user = await requireRole(FINANCIAL_REPORT_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  const orgId = user.organizationId
  if (!orgId) redirect('/dashboard')

  const data = await getProfitLossData(orgId)
  const revenueRatio =
    data.revenue > 0 ? Math.min(100, Math.round((data.revenue / (data.revenue + data.expenses + 1)) * 100)) : 0
  const expenseRatio =
    data.revenue > 0 ? Math.min(100, Math.round((data.expenses / (data.revenue + data.expenses + 1)) * 100)) : 0
  const isProfit = data.net >= 0

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش مالی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">سود و زیان، تحلیل مالی و وضعیت درآمد سازمان</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
          <StatCard
            icon={TrendingUp}
            label="درآمد کل"
            value={`${formatNum(data.revenue)} ریال`}
            color="text-green-600 bg-green-500/10"
          />
          <StatCard
            icon={TrendingDown}
            label="هزینه‌ها"
            value={`${formatNum(data.expenses)} ریال`}
            color="text-destructive bg-destructive/10"
          />
          <StatCard
            icon={DollarSign}
            label={isProfit ? 'سود خالص' : 'زیان خالص'}
            value={`${isProfit ? '+' : '-'}${formatNum(Math.abs(data.net))} ریال`}
            color={isProfit ? 'text-green-600 bg-green-500/10' : 'text-destructive bg-destructive/10'}
          />
          <StatCard
            icon={ShoppingCart}
            label="خرید اعتباری ماه"
            value={`${formatNum(data.purchases)} ریال`}
            sub="درخواست‌های تکمیل‌شده"
            color="text-violet-600 bg-violet-500/10"
          />
        </div>

        {/* ── Detail Cards ── */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="font-semibold mb-4">نسبت درآمد به هزینه</CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>درآمد</span>
                  <span className="text-green-600 font-medium">{revenueRatio}٪</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600 rounded-full transition-all"
                    style={{ width: `${revenueRatio}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>هزینه</span>
                  <span className="text-destructive font-medium">{expenseRatio}٪</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-destructive rounded-full transition-all"
                    style={{ width: `${expenseRatio}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="font-semibold mb-4">خلاصه وضعیت مالی</CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between py-2 border-b border-border text-sm">
                <span className="text-muted-foreground">وضعیت</span>
                <span className={`font-semibold ${isProfit ? 'text-green-600' : 'text-destructive'}`}>
                  {isProfit ? '🟢 سودده' : '🔴 زیان‌ده'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-border text-sm">
                <span className="text-muted-foreground">درآمد کل</span>
                <span className="font-medium">{formatNum(data.revenue)} ریال</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border text-sm">
                <span className="text-muted-foreground">هزینه‌های ثبت‌شده</span>
                <span className="font-medium">{formatNum(data.expenses)} ریال</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border text-sm">
                <span className="text-muted-foreground">خرید اعتباری ماه جاری</span>
                <span className="font-medium">{formatNum(data.purchases)} ریال</span>
              </div>
              <div className="flex justify-between py-2 text-sm">
                <span className="text-muted-foreground">سود/زیان خالص</span>
                <span className={`font-bold text-base ${isProfit ? 'text-green-600' : 'text-destructive'}`}>
                  {isProfit ? '+' : '-'}{formatNum(Math.abs(data.net))} ریال
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
