import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { redirect } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { KeenIcon } from '@/components/ui/keenicons'
import { Card, CardHeader, CardContent } from '@/components/ui/card'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

/* ───────── StatCard ───────── */

interface StatCardProps {
  icon: string
  label: string
  value: string
  sub?: string
  color: 'primary' | 'success' | 'warning' | 'destructive'
}

function StatCard({ icon, label, value, sub, color }: StatCardProps) {
  const colorMap: Record<StatCardProps['color'], string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
  }

  return (
    <Card className="p-5 flex items-start gap-4">
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${colorMap[color]}`}>
        <KeenIcon icon={icon} className="text-xl" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold text-mono">{value}</p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </div>
    </Card>
  )
}

/* ───────── Data Fetching ───────── */

async function getProfitLossData(orgId: string) {
  const [contracts, installAgg, expenseAgg] = await Promise.all([
    db.contract.findMany({ where: { organizationId: orgId, status: 'ACTIVE' } }),
    db.installment.aggregate({
      where: { organizationId: orgId, status: { in: ['PAID', 'PARTIAL'] } },
      _sum: { paidAmount: true, totalAmount: true },
    }),
    db.expense.aggregate({ where: { organizationId: orgId }, _sum: { amount: true } }),
  ])

  const paidTotal = Number(installAgg._sum.totalAmount ?? 0)
  const revenue = contracts.reduce((s, c) => {
    return s + Number(c.fixedFee ?? 0) + Number(c.advertisingFee ?? 0) + (paidTotal * Number(c.variableRate ?? 0)) / 100
  }, 0)
  const expenses = Number(expenseAgg._sum.amount ?? 0)

  return {
    revenue,
    expenses,
    net: revenue - expenses,
    paidInstallments: Number(installAgg._sum.paidAmount ?? 0),
  }
}

/* ───────── Page ───────── */

export default async function ProfitLossPage() {
  const user = await requireAuth().catch(() => null)
  if (!user) redirect('/login')
  const orgId = user.organizationId
  if (!orgId) redirect('/login')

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
            <ToolbarTitle>گزارش سود و زیان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تحلیل مالی و وضعیت درآمد سازمان</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          <StatCard
            icon="arrow-up"
            label="درآمد کل"
            value={`${formatNum(data.revenue)} ریال`}
            color="success"
          />
          <StatCard
            icon="arrow-down"
            label="هزینه‌ها"
            value={`${formatNum(data.expenses)} ریال`}
            color="destructive"
          />
          <StatCard
            icon={isProfit ? 'finance-calc' : 'minus'}
            label="سود/زیان خالص"
            value={`${isProfit ? '+' : '-'}${formatNum(Math.abs(data.net))} ریال`}
            color={isProfit ? 'success' : 'destructive'}
          />
          <StatCard
            icon="verify"
            label="اقساط وصول‌شده"
            value={`${formatNum(data.paidInstallments)} ریال`}
            color="primary"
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
                  <span className="text-success font-medium">{revenueRatio}٪</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-success rounded-full transition-all"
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
                <span className={`font-semibold ${isProfit ? 'text-success' : 'text-destructive'}`}>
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
              <div className="flex justify-between py-2 text-sm">
                <span className="text-muted-foreground">سود/زیان خالص</span>
                <span className={`font-bold text-base ${isProfit ? 'text-success' : 'text-destructive'}`}>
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
