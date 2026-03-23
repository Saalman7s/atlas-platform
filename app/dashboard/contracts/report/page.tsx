import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { ContractStatusBadge, ContractTypeBadge } from '../_components/contract-status-badge'
import { contractStatusLabels, contractTypeLabels } from '@/lib/constants/contract'
import { formatNumber, formatDate } from '@/lib/utils/format'

export const metadata = { title: 'گزارش قراردادها | سامانه مدیریت اعتبارات' }

export default async function ContractReportPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const orgFilter =
    session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
      ? { organizationId: session.user.organizationId }
      : {}

  const thirtyDaysLater = new Date()
  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30)

  const [
    total,
    active,
    draft,
    expired,
    terminated,
    suspended,
    creditCount,
    byStatus,
    byType,
    expiringSoon,
    topSuppliers,
  ] = await Promise.all([
    db.contract.count({ where: orgFilter }),
    db.contract.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.contract.count({ where: { ...orgFilter, status: 'DRAFT' } }),
    db.contract.count({ where: { ...orgFilter, status: 'EXPIRED' } }),
    db.contract.count({ where: { ...orgFilter, status: 'TERMINATED' } }),
    db.contract.count({ where: { ...orgFilter, status: 'SUSPENDED' } }),
    db.credit.count({ where: { contractId: { not: null }, ...orgFilter } }),
    db.contract.groupBy({
      by: ['status'],
      where: orgFilter,
      _count: { _all: true },
      _sum: { totalAmount: true },
      orderBy: { _count: { status: 'desc' } },
    }),
    db.contract.groupBy({
      by: ['type'],
      where: orgFilter,
      _count: { _all: true },
      _sum: { totalAmount: true },
    }),
    db.contract.findMany({
      where: { ...orgFilter, status: 'ACTIVE', endDate: { lte: thirtyDaysLater, gte: new Date() } },
      include: { supplier: { select: { name: true } } },
      orderBy: { endDate: 'asc' },
      take: 10,
    }),
    db.contract.groupBy({
      by: ['supplierId'],
      where: { ...orgFilter, supplierId: { not: null } },
      _count: { _all: true },
      _sum: { totalAmount: true },
      orderBy: { _sum: { totalAmount: 'desc' } },
      take: 8,
    }),
  ])

  const amountAgg = await db.contract.aggregate({
    where: orgFilter,
    _sum: { totalAmount: true },
  })

  // Fetch supplier names for top suppliers
  const supplierIds = topSuppliers.map((s) => s.supplierId).filter(Boolean) as string[]
  const suppliersInfo = await db.supplier.findMany({
    where: { id: { in: supplierIds } },
    select: { id: true, name: true, code: true },
  })
  const supplierMap = Object.fromEntries(suppliersInfo.map((s) => [s.id, s]))

  function StatCard({
    icon,
    label,
    value,
    sub,
    colorClass,
  }: {
    icon: string
    label: string
    value: string | number
    sub?: string
    colorClass: string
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
        <Link href="/dashboard/contracts" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">گزارش قراردادها</h1>
          <p className="text-muted-foreground text-sm mt-1">خلاصه آماری مدیریت قراردادها</p>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon="document"
          label="کل قراردادها"
          value={formatNumber(total)}
          sub={`مبلغ: ${formatNumber(amountAgg._sum.totalAmount?.toString())} ریال`}
          colorClass="bg-primary/10 text-primary"
        />
        <StatCard
          icon="check-circle"
          label="قراردادهای فعال"
          value={formatNumber(active)}
          colorClass="bg-success/10 text-success"
        />
        <StatCard
          icon="time"
          label="پیش‌نویس"
          value={formatNumber(draft)}
          colorClass="bg-warning/10 text-warning"
        />
        <StatCard
          icon="wallet"
          label="اعتبارات تخصیصی"
          value={formatNumber(creditCount)}
          colorClass="bg-info/10 text-info"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon="cross"
          label="فسخ‌شده"
          value={formatNumber(terminated)}
          colorClass="bg-destructive/10 text-destructive"
        />
        <StatCard
          icon="minus-circle"
          label="معلق"
          value={formatNumber(suspended)}
          colorClass="bg-muted/50 text-muted-foreground"
        />
        <StatCard
          icon="calendar"
          label="منقضی"
          value={formatNumber(expired)}
          colorClass="bg-secondary/10 text-secondary-foreground"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* By Status */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-pie-simple" className="text-primary text-sm" />
            توزیع بر اساس وضعیت
          </h3>
          <div className="space-y-3">
            {byStatus.map((s) => (
              <div key={s.status} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <ContractStatusBadge status={s.status} />
                  <span className="text-sm text-muted-foreground">{s._count._all} مورد</span>
                </div>
                <span className="text-sm font-mono" dir="ltr">
                  {formatNumber(s._sum.totalAmount?.toString())} ریال
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* By Type */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="chart-bar" className="text-primary text-sm" />
            توزیع بر اساس نوع
          </h3>
          <div className="space-y-3">
            {byType.map((t) => (
              <div key={t.type} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ContractTypeBadge type={t.type} />
                  <span className="text-xs text-muted-foreground bg-muted rounded px-2 py-0.5">
                    {t._count._all}
                  </span>
                </div>
                <span className="text-sm font-mono" dir="ltr">
                  {formatNumber(t._sum.totalAmount?.toString())} ریال
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Suppliers */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="shop" className="text-primary text-sm" />
            برترین فروشگاه‌ها (بر اساس مبلغ)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">فروشگاه</th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">تعداد</th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">مبلغ کل</th>
                </tr>
              </thead>
              <tbody>
                {topSuppliers.map((s) => {
                  const sup = supplierMap[s.supplierId!]
                  return (
                    <tr key={s.supplierId} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium">{sup?.name ?? s.supplierId}</td>
                      <td className="px-3 py-2 text-muted-foreground">{s._count._all}</td>
                      <td className="px-3 py-2 font-mono text-xs" dir="ltr">
                        {formatNumber(s._sum.totalAmount?.toString())} ریال
                      </td>
                    </tr>
                  )
                })}
                {topSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                      داده‌ای موجود نیست
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <KeenIcon icon="calendar-2" className="text-warning text-sm" />
            قراردادهای در حال انقضا
            <span className="text-xs text-muted-foreground">(۳۰ روز آینده)</span>
          </h3>
          {expiringSoon.length === 0 ? (
            <div className="text-center text-muted-foreground py-6 text-sm">
              قراردادی در حال انقضا نیست
            </div>
          ) : (
            <div className="space-y-3">
              {expiringSoon.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium" dir="ltr">{c.contractNumber}</p>
                    <p className="text-xs text-muted-foreground">{c.supplier?.name ?? '—'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-warning font-medium">
                      انقضا: {formatDate(c.endDate.toISOString())}
                    </p>
                    <Link
                      href={`/dashboard/contracts/${c.id}`}
                      className="text-xs text-primary hover:underline"
                    >
                      مشاهده ←
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
