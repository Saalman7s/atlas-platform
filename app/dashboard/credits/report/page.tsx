import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { CreditStatusBadge } from '../_components/credit-status-badge'
import { creditStatusLabels, creditTypeLabels } from '@/lib/constants/credit'
import { formatNumber } from '@/lib/utils/format'

export const metadata = { title: 'گزارش اعتبارات | سامانه مدیریت اعتبارات' }

export default async function CreditReportPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const orgFilter = session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
    ? { organizationId: session.user.organizationId } : {}

  const [total, active, completed, pending, rejected, cancelled, overdueInstallments] = await Promise.all([
    db.credit.count({ where: orgFilter }),
    db.credit.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.credit.count({ where: { ...orgFilter, status: 'COMPLETED' } }),
    db.credit.count({ where: { ...orgFilter, status: 'PENDING' } }),
    db.credit.count({ where: { ...orgFilter, status: 'REJECTED' } }),
    db.credit.count({ where: { ...orgFilter, status: 'CANCELLED' } }),
    db.installmentItem.count({ where: { status: 'OVERDUE', credit: { ...orgFilter } } }),
  ])

  const amountAgg = await db.credit.aggregate({
    where: orgFilter,
    _sum: { totalAmount: true, totalPayment: true, totalInterest: true },
  })

  const activeAgg = await db.credit.aggregate({
    where: { ...orgFilter, status: 'ACTIVE' },
    _sum: { remainingAmount: true },
  })

  const byStatus = await db.credit.groupBy({
    by: ['status'],
    where: orgFilter,
    _count: { _all: true },
    _sum: { totalAmount: true },
    orderBy: { _count: { status: 'desc' } },
  })

  const byType = await db.credit.groupBy({
    by: ['creditType'],
    where: orgFilter,
    _count: { _all: true },
    _sum: { totalAmount: true },
  })

  function StatCard({ icon, label, value, sub, colorClass }: {
    icon: string; label: string; value: string | number; sub?: string; colorClass: string
  }) {
    return (
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm flex items-start gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
          <KeenIcon icon={icon} className="text-xl" />
        </div>
        <div>
          <p className="text-muted-foreground text-sm mb-1">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard/credits" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">گزارش اعتبارات</h1>
          <p className="text-muted-foreground text-sm mt-1">خلاصه آماری مدیریت اعتبارات</p>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="wallet" label="کل اعتبارات" value={formatNumber(total)}
          sub={`مبلغ: ${formatNumber(amountAgg._sum.totalAmount?.toString())} ریال`}
          colorClass="bg-primary/10 text-primary" />
        <StatCard icon="check-circle" label="فعال" value={formatNumber(active)}
          sub={`مانده: ${formatNumber(activeAgg._sum.remainingAmount?.toString())} ریال`}
          colorClass="bg-success/10 text-success" />
        <StatCard icon="time" label="در انتظار" value={formatNumber(pending)}
          colorClass="bg-warning/10 text-warning" />
        <StatCard icon="triangle" label="اقساط معوق" value={formatNumber(overdueInstallments)}
          colorClass="bg-destructive/10 text-destructive" />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="check" label="تکمیل‌شده" value={formatNumber(completed)}
          colorClass="bg-secondary/10 text-secondary-foreground" />
        <StatCard icon="cross" label="رد شده" value={formatNumber(rejected)}
          colorClass="bg-destructive/10 text-destructive" />
        <StatCard icon="minus" label="لغو شده" value={formatNumber(cancelled)}
          colorClass="bg-muted/50 text-muted-foreground" />
        <StatCard icon="dollar" label="جمع سود دریافتی"
          value={`${formatNumber(amountAgg._sum.totalInterest?.toString())} ریال`}
          colorClass="bg-warning/10 text-warning" />
      </div>

      {/* By Status Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-pie-simple" className="text-primary text-sm" />
            توزیع بر اساس وضعیت
          </h3>
          <div className="space-y-3">
            {byStatus.map(s => (
              <div key={s.status} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <CreditStatusBadge status={s.status as string} />
                  <span className="text-sm text-muted-foreground">{s._count._all} مورد</span>
                </div>
                <span className="text-sm font-mono" dir="ltr">
                  {formatNumber(s._sum.totalAmount?.toString())} ریال
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-bar" className="text-primary text-sm" />
            توزیع بر اساس نوع
          </h3>
          <div className="space-y-3">
            {byType.map(t => (
              <div key={t.creditType} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{creditTypeLabels[t.creditType as string] ?? t.creditType}</span>
                  <span className="text-xs text-muted-foreground bg-muted rounded px-2 py-0.5">{t._count._all}</span>
                </div>
                <span className="text-sm font-mono" dir="ltr">
                  {formatNumber(t._sum.totalAmount?.toString())} ریال
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
