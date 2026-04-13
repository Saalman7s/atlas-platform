'use client'

import { usePromotionStats } from '@/hooks/use-promotions'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'
import { Card } from '@/components/ui/card'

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

export function PromotionsStats() {
  const { data, isLoading } = usePromotionStats()
  const stats = data?.data

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-28 animate-pulse bg-muted/30" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
      <StatCard
        icon="abstract-14"
        label="کل تبلیغات"
        value={formatNumber(stats?.total ?? 0)}
        color="primary"
      />
      <StatCard
        icon="check-circle"
        label="تبلیغات فعال"
        value={formatNumber(stats?.active ?? 0)}
        color="success"
      />
      <StatCard
        icon="wallet"
        label="کل بودجه"
        value={`${formatNumber(Math.round(Number(stats?.totalBudget ?? 0)))} ریال`}
        color="warning"
      />
      <StatCard
        icon="receipt-square"
        label="هزینه‌شده"
        value={`${formatNumber(Math.round(Number(stats?.totalSpent ?? 0)))} ریال`}
        color="info"
      />
    </div>
  )
}