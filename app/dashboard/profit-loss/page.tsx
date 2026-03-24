import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { redirect } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { KeenIcon } from '@/components/ui/keenicons'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

async function getProfitLossData(orgId: string) {
  const [contracts, installAgg, expenseAgg] = await Promise.all([
    db.contract.findMany({ where: { organizationId: orgId, status: 'ACTIVE' } }),
    db.installment.aggregate({ where: { organizationId: orgId, status: { in: ['PAID', 'PARTIAL'] } }, _sum: { paidAmount: true, totalAmount: true } }),
    db.expense.aggregate({ where: { organizationId: orgId }, _sum: { amount: true } }),
  ])
  const paidTotal = Number(installAgg._sum.totalAmount ?? 0)
  const revenue = contracts.reduce((s, c) => {
    return s + Number(c.fixedFee ?? 0) + Number(c.advertisingFee ?? 0) + (paidTotal * Number(c.variableRate ?? 0)) / 100
  }, 0)
  const expenses = Number(expenseAgg._sum.amount ?? 0)
  return { revenue, expenses, net: revenue - expenses, paidInstallments: Number(installAgg._sum.paidAmount ?? 0) }
}

export default async function ProfitLossPage() {
  const user = await requireAuth().catch(() => null)
  if (!user) redirect('/login')
  const orgId = user.organizationId
  if (!orgId) redirect('/login')

  const data = await getProfitLossData(orgId)
  const revenueRatio = data.revenue > 0 ? Math.min(100, Math.round((data.revenue / (data.revenue + data.expenses + 1)) * 100)) : 0
  const expenseRatio = data.revenue > 0 ? Math.min(100, Math.round((data.expenses / (data.revenue + data.expenses + 1)) * 100)) : 0
  const isProfit = data.net >= 0

  const kpis = [
    { label: 'درآمد کل', value: formatNum(data.revenue), unit: 'ریال', icon: 'arrow-up', color: 'text-success', bg: 'bg-success/10' },
    { label: 'هزینه‌ها', value: formatNum(data.expenses), unit: 'ریال', icon: 'arrow-down', color: 'text-danger', bg: 'bg-danger/10' },
    { label: 'سود/زیان خالص', value: formatNum(Math.abs(data.net)), unit: 'ریال', icon: isProfit ? 'finance-calc' : 'minus', color: isProfit ? 'text-success' : 'text-danger', bg: isProfit ? 'bg-success/10' : 'bg-danger/10' },
    { label: 'اقساط وصول‌شده', value: formatNum(data.paidInstallments), unit: 'ریال', icon: 'verify', color: 'text-primary', bg: 'bg-primary/10' },
  ]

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5 flex gap-4 items-center">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
              <KeenIcon icon={k.icon} className={`text-xl ${k.color}`} />
            </div>
            <div className="min-w-0">
              <div className="text-muted-foreground text-xs mb-1">{k.label}</div>
              <div className={`text-lg font-bold ${k.color}`}>{k.value}</div>
              <div className="text-xs text-muted-foreground">{k.unit}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-6">
          <h3 className="font-semibold mb-4">نسبت درآمد به هزینه</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1"><span>درآمد</span><span className="text-success font-medium">{revenueRatio}٪</span></div>
              <div className="h-3 bg-muted rounded-full overflow-hidden"><div className="h-full bg-success rounded-full transition-all" style={{ width: `${revenueRatio}%` }} /></div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span>هزینه</span><span className="text-danger font-medium">{expenseRatio}٪</span></div>
              <div className="h-3 bg-muted rounded-full overflow-hidden"><div className="h-full bg-danger rounded-full transition-all" style={{ width: `${expenseRatio}%` }} /></div>
            </div>
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold mb-4">خلاصه وضعیت مالی</h3>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-border text-sm"><span className="text-muted-foreground">وضعیت</span><span className={`font-semibold ${isProfit ? 'text-success' : 'text-danger'}`}>{isProfit ? '🟢 سودده' : '🔴 زیان‌ده'}</span></div>
            <div className="flex justify-between py-2 border-b border-border text-sm"><span className="text-muted-foreground">درآمد کل</span><span className="font-medium">{formatNum(data.revenue)} ریال</span></div>
            <div className="flex justify-between py-2 border-b border-border text-sm"><span className="text-muted-foreground">هزینه‌های ثبت‌شده</span><span className="font-medium">{formatNum(data.expenses)} ریال</span></div>
            <div className="flex justify-between py-2 text-sm"><span className="text-muted-foreground">سود/زیان خالص</span><span className={`font-bold text-base ${isProfit ? 'text-success' : 'text-danger'}`}>{isProfit ? '+' : '-'}{formatNum(Math.abs(data.net))} ریال</span></div>
          </div>
        </div>
      </div>
      </Container>
    </>
  )
}
