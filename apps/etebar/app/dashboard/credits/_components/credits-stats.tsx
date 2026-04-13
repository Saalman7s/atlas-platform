'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo2/
import { useCreditStats } from '@/hooks/use-credits'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'
import { Card } from '@/components/ui/card'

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

export function CreditsStats() {
  const { data, isLoading } = useCreditStats()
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
        icon="wallet"
        label="کل درخواست‌ها"
        value={formatNumber(stats?.total)}
        sub={`مجموع سقف: ${formatNumber(stats?.totalAmount)} ریال`}
        color="primary"
      />
      <StatCard
        icon="check-circle"
        label="تأیید شده"
        value={formatNumber(stats?.approved)}
        sub={`سقف کل: ${formatNumber(stats?.approvedMonthlyLimit)} ریال`}
        color="success"
      />
      <StatCard
        icon="time"
        label="در انتظار بررسی"
        value={formatNumber(stats?.pending)}
        color="warning"
      />
      <StatCard
        icon="triangle"
        label="بدهی جاری (تأییدشده)"
        value={`${formatNumber(stats?.approvedCurrentDebt)} ریال`}
        color="destructive"
      />
    </div>
  )
}
