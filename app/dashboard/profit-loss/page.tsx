import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { Badge } from '@/components/ui/badge'
import { expenseCategoryLabels } from '@/lib/constants/expense'
import { promotionChannelLabels } from '@/lib/constants/promotion'
import { formatNumber } from '@/lib/utils/format'

export const metadata = { title: 'گزارش سود و زیان | سامانه مدیریت اعتبارات' }

function StatCard({ icon, label, value, sub, colorClass }: {
  icon: string; label: string; value: string; sub?: string; colorClass: string
}) {
  return (
    <div className="bg-card rounded-xl border border-border p-5 shadow-sm flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
        <KeenIcon icon={icon} className="text-xl" />
      </div>
      <div>
        <p className="text-muted-foreground text-sm mb-1">{label}</p>
        <p className="text-xl font-bold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  )
}

export default async function ProfitLossPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const [
    installmentIncome,
    totalExpenses,
    totalPromotionBudget,
    expenseByCategory,
    promotionByChannel,
    overdueInstallments,
    totalInstallments,
    paidInstallments,
    expiringContracts,
    overBudgetPromotions,
    expenseCount,
  ] = await Promise.all([
    db.installmentItem.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { status: { in: ['APPROVED', 'PAID'] } }, _sum: { amount: true } }),
    db.promotion.aggregate({ _sum: { budget: true } }),
    db.expense.groupBy({ by: ['category'], where: { status: { in: ['APPROVED', 'PAID'] } }, _sum: { amount: true }, _count: true }),
    db.promotion.groupBy({ by: ['channel'], _sum: { budget: true, spentAmount: true }, _count: true }),
    db.installmentItem.aggregate({ where: { status: 'OVERDUE' }, _sum: { amount: true }, _count: true }),
    db.installmentItem.count(),
    db.installmentItem.count({ where: { status: 'PAID' } }),
    db.contract.findMany({
      where: { status: 'ACTIVE', endDate: { lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), gte: new Date() } },
      include: { supplier: { select: { name: true } } },
      take: 5,
    }),
    db.promotion.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, title: true, code: true, budget: true, spentAmount: true },
    }),
    db.expense.count(),
  ])

  const totalIncome = Number(installmentIncome._sum.amount ?? 0)
  const totalExp = Number(totalExpenses._sum.amount ?? 0)
  const totalBudget = Number(totalPromotionBudget._sum.budget ?? 0)
  const netPL = totalIncome - totalExp

  const collectionRate = totalInstallments > 0 ? Math.round((paidInstallments / totalInstallments) * 100) : 0
  const overBudget = overBudgetPromotions.filter((p) => Number(p.spentAmount) >= Number(p.budget))

  // 12 ماه اخیر
  const months: Array<{ label: string; start: Date; end: Date }> = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
    months.push({ label: `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`, start: d, end })
  }

  const monthlyData = await Promise.all(
    months.map(async ({ label, start, end }) => {
      const [inc, exp] = await Promise.all([
        db.installmentItem.aggregate({ where: { status: 'PAID', paidDate: { gte: start, lte: end } }, _sum: { amount: true } }),
        db.expense.aggregate({ where: { status: { in: ['APPROVED', 'PAID'] }, expenseDate: { gte: start, lte: end } }, _sum: { amount: true } }),
      ])
      const income = Number(inc._sum.amount ?? 0)
      const expenses = Number(exp._sum.amount ?? 0)
      return { label, income, expenses, net: income - expenses }
    })
  )

  const totalExpAmt = totalExp > 0 ? totalExp : 1

  return (
    <div className="container-fluid py-6 px-6 space-y-6">
      {/* هدر */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">گزارش سود و زیان</h1>
        <p className="text-muted-foreground text-sm mt-1">خلاصه مالی سامانه</p>
      </div>

      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard icon="dollar" label="کل درآمد اقساط (ریال)" value={formatNumber(totalIncome)} colorClass="bg-success/10 text-success" />
        <StatCard icon="receipt-square" label="کل هزینه‌ها (ریال)" value={formatNumber(totalExp)} colorClass="bg-warning/10 text-warning" />
        <StatCard icon="abstract-14" label="کل بودجه تبلیغات (ریال)" value={formatNumber(totalBudget)} colorClass="bg-info/10 text-info" />
        <div className={`bg-card rounded-xl border border-border p-5 shadow-sm flex items-start gap-4 ${netPL >= 0 ? 'border-success/30' : 'border-destructive/30'}`}>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${netPL >= 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
            <KeenIcon icon={netPL >= 0 ? 'arrow-up' : 'arrow-down'} className="text-xl" />
          </div>
          <div>
            <p className="text-muted-foreground text-sm mb-1">سود/زیان خالص (ریال)</p>
            <p className={`text-xl font-bold ${netPL >= 0 ? 'text-success' : 'text-destructive'}`}>{formatNumber(Math.abs(netPL))}</p>
            <p className="text-xs text-muted-foreground mt-1">{netPL >= 0 ? 'سود' : 'زیان'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* روند ماهانه */}
        <div className="card p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-line-up-2" className="text-primary" />
            روند ۱۲ ماه اخیر
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">ماه</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">درآمد</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">هزینه</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">خالص</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((m) => (
                  <tr key={m.label} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="py-2 font-mono text-xs">{m.label}</td>
                    <td className="py-2 text-success text-xs">{m.income > 0 ? formatNumber(m.income) : '—'}</td>
                    <td className="py-2 text-warning text-xs">{m.expenses > 0 ? formatNumber(m.expenses) : '—'}</td>
                    <td className={`py-2 font-semibold text-xs ${m.net >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {m.net !== 0 ? `${m.net >= 0 ? '+' : ''}${formatNumber(m.net)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* هزینه به تفکیک دسته‌بندی */}
        <div className="card p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-pie-simple" className="text-warning" />
            هزینه به تفکیک دسته‌بندی
          </h2>
          <div className="space-y-3">
            {expenseByCategory.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-4">داده‌ای موجود نیست</p>
            )}
            {expenseByCategory
              .sort((a, b) => Number(b._sum.amount ?? 0) - Number(a._sum.amount ?? 0))
              .map((e) => {
                const amt = Number(e._sum.amount ?? 0)
                const pct = Math.round((amt / totalExpAmt) * 100)
                return (
                  <div key={e.category}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm">{expenseCategoryLabels[e.category] ?? e.category}</span>
                      <span className="text-sm font-semibold">{formatNumber(amt)} <span className="text-xs text-muted-foreground">({pct}%)</span></span>
                    </div>
                    <div className="h-2 bg-muted rounded-full">
                      <div className="h-2 bg-warning rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>

        {/* تبلیغات به تفکیک کانال */}
        <div className="card p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="abstract-14" className="text-info" />
            تبلیغات به تفکیک کانال
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">کانال</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">تعداد</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">بودجه (ریال)</th>
                  <th className="py-2 text-start text-xs text-muted-foreground font-medium">هزینه‌شده</th>
                </tr>
              </thead>
              <tbody>
                {promotionByChannel.length === 0 && (
                  <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">داده‌ای موجود نیست</td></tr>
                )}
                {promotionByChannel.map((p) => (
                  <tr key={p.channel} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="py-2">{promotionChannelLabels[p.channel] ?? p.channel}</td>
                    <td className="py-2">{p._count}</td>
                    <td className="py-2 font-mono text-xs">{formatNumber(Number(p._sum.budget ?? 0))}</td>
                    <td className="py-2 font-mono text-xs">{formatNumber(Number(p._sum.spentAmount ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* شاخص‌های کلیدی */}
        <div className="card p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="element-11" className="text-success" />
            شاخص‌های کلیدی
          </h2>
          <div className="space-y-4">
            {[
              { label: 'نرخ وصول اقساط', value: `${collectionRate}%`, icon: 'check-circle', color: collectionRate >= 70 ? 'text-success' : 'text-warning' },
              { label: 'کل اقساط', value: formatNumber(totalInstallments), icon: 'tablet-text-down', color: 'text-primary' },
              { label: 'اقساط پرداخت‌شده', value: formatNumber(paidInstallments), icon: 'check', color: 'text-success' },
              { label: 'اقساط معوق', value: formatNumber(overdueInstallments._count), icon: 'time', color: 'text-destructive' },
              { label: 'مبلغ معوقات (ریال)', value: formatNumber(Number(overdueInstallments._sum.amount ?? 0)), icon: 'dollar', color: 'text-destructive' },
              { label: 'تعداد هزینه‌ها', value: formatNumber(expenseCount), icon: 'receipt-square', color: 'text-warning' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <KeenIcon icon={item.icon} className={`text-sm ${item.color}`} />
                  <span className="text-sm">{item.label}</span>
                </div>
                <span className={`font-semibold text-sm ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* هشدارها */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* قراردادهای در حال انقضا */}
        {expiringContracts.length > 0 && (
          <div className="card p-6 border-warning/30">
            <h2 className="font-semibold mb-4 flex items-center gap-2 text-warning">
              <KeenIcon icon="time" className="text-warning" />
              قراردادهای در حال انقضا (۳۰ روز آینده)
            </h2>
            <div className="space-y-3">
              {expiringContracts.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-warning/5 border border-warning/20">
                  <div>
                    <div className="text-sm font-medium">{c.title}</div>
                    <div className="text-xs text-muted-foreground">{c.supplier?.name ?? '—'}</div>
                  </div>
                  <Badge variant="warning">{new Date(c.endDate).toLocaleDateString('fa-IR')}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* تبلیغات بیش از بودجه */}
        {overBudget.length > 0 && (
          <div className="card p-6 border-destructive/30">
            <h2 className="font-semibold mb-4 flex items-center gap-2 text-destructive">
              <KeenIcon icon="warning-2" className="text-destructive" />
              تبلیغات با بودجه تمام‌شده
            </h2>
            <div className="space-y-3">
              {overBudget.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                  <div>
                    <div className="text-sm font-medium">{p.title}</div>
                    <div className="text-xs text-muted-foreground font-mono">{p.code}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-destructive font-semibold">{formatNumber(Number(p.spentAmount))}</div>
                    <div className="text-xs text-muted-foreground">از {formatNumber(Number(p.budget))}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {expiringContracts.length === 0 && overBudget.length === 0 && (
          <div className="card p-6 col-span-2">
            <div className="flex items-center gap-3 text-success">
              <KeenIcon icon="shield-tick" className="text-2xl" />
              <p className="font-medium">هیچ هشداری موجود نیست. همه چیز در وضعیت مطلوب است.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
