'use client'

import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatNumber } from '@/lib/utils/format'

interface StatCardProps {
  icon: string
  label: string
  value: string
  sub?: string
  color: 'primary' | 'success' | 'warning' | 'info'
}

function StatCard({ icon, label, value, sub, color }: StatCardProps) {
  const colorMap: Record<StatCardProps['color'], string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info',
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

interface Props {
  stats: {
    total: number
    serviceFee: number
    supplierCommission: number
    advertisingFee: number
    promotionRevenue: number
  }
}

export function RevenuesStats({ stats }: Props) {
  return (
    <>
      {/* Total Revenue Card */}
      <Card className="p-6 mb-5">
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
            <KeenIcon icon="chart-line-up-2" className="text-3xl" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-sm text-muted-foreground">مجموع درآمد</p>
            <p className="text-3xl font-bold text-mono text-success">{formatNumber(stats.total)} ریال</p>
            <p className="mt-1 text-xs text-muted-foreground">کل درآمدهای ثبت‌شده سازمان</p>
          </div>
        </div>
      </Card>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <StatCard
          icon="security-user"
          label="کارمزد پرسنل"
          value={`${formatNumber(stats.serviceFee)} ریال`}
          sub="از اقساط ماه اول"
          color="primary"
        />
        <StatCard
          icon="shop"
          label="کارمزد فروشگاه"
          value={`${formatNumber(stats.supplierCommission)} ریال`}
          sub="از اقساط ماه اول"
          color="success"
        />
        <StatCard
          icon="rocket"
          label="تبلیغات قرارداد"
          value={`${formatNumber(stats.advertisingFee)} ریال`}
          sub="از قراردادهای تبلیغاتی"
          color="warning"
        />
        <StatCard
          icon="chart-simple-2"
          label="کمپین‌های تبلیغاتی"
          value={`${formatNumber(stats.promotionRevenue)} ریال`}
          sub="از کمپین‌ها"
          color="info"
        />
      </div>
    </>
  )
}
