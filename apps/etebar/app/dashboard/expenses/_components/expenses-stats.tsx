'use client'

import { ReceiptText, DollarSign, Clock, CheckCircle } from 'lucide-react'
import { useExpenseStats } from '@/hooks/use-expenses'
import { formatNumber } from '@/lib/utils/format'
import { Card, CardContent } from '@/components/ui/card'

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

export function ExpensesStats() {
  const { data, isLoading } = useExpenseStats()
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
    <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
      <StatCard
        icon={ReceiptText}
        label="کل هزینه‌ها"
        value={formatNumber(stats?.total ?? 0)}
        color="text-primary bg-primary/10"
      />
      <StatCard
        icon={DollarSign}
        label="مبلغ کل"
        value={`${formatNumber(Math.round(Number(stats?.totalAmount ?? 0)))} ریال`}
        color="text-yellow-600 bg-yellow-500/10"
      />
      <StatCard
        icon={Clock}
        label="در انتظار تأیید"
        value={formatNumber(stats?.pendingCount ?? 0)}
        color="text-violet-600 bg-violet-500/10"
      />
      <StatCard
        icon={CheckCircle}
        label="پرداخت‌شده"
        value={`${formatNumber(Math.round(Number(stats?.paidAmount ?? 0)))} ریال`}
        color="text-green-600 bg-green-500/10"
      />
    </div>
  )
}
