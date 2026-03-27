'use client'

import { useCreditStats } from '@/hooks/use-credits'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'

interface StatCardProps {
  icon: string
  label: string
  value: string | number
  sub?: string
  color: string
  loading?: boolean
}

function StatCard({ icon, label, value, sub, color, loading }: StatCardProps) {
  return (
    <div className="bg-card rounded-xl border border-border p-5 shadow-sm flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <KeenIcon icon={icon} className="text-xl" />
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground text-sm mb-1">{label}</p>
        {loading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <p className="text-2xl font-bold">{value}</p>
        )}
        {sub && !loading && (
          <p className="text-xs text-muted-foreground mt-1">{sub}</p>
        )}
      </div>
    </div>
  )
}

export function CreditsStats() {
  const { data, isLoading } = useCreditStats()
  const stats = data?.data

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        icon="wallet"
        label="کل اعتبارات"
        value={formatNumber(stats?.total)}
        sub={`مبلغ: ${formatNumber(stats?.totalAmount)} ریال`}
        color="bg-primary/10 text-primary"
        loading={isLoading}
      />
      <StatCard
        icon="check-circle"
        label="اعتبار فعال"
        value={formatNumber(stats?.active)}
        sub={`مانده: ${formatNumber(stats?.activeRemainingAmount)} ریال`}
        color="bg-success/10 text-success"
        loading={isLoading}
      />
      <StatCard
        icon="time"
        label="در انتظار تأیید"
        value={formatNumber(stats?.pending)}
        color="bg-warning/10 text-warning"
        loading={isLoading}
      />
      <StatCard
        icon="triangle"
        label="اقساط معوق"
        value={formatNumber(stats?.overdueInstallments)}
        color="bg-destructive/10 text-destructive"
        loading={isLoading}
      />
    </div>
  )
}
