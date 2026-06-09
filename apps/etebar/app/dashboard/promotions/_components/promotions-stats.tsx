'use client'

import { Megaphone, CheckCircle, Wallet, ReceiptText } from 'lucide-react'
import { usePromotionStats } from '@/hooks/use-promotions'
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
    <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
      <StatCard
        icon={Megaphone}
        label="کل تبلیغات"
        value={formatNumber(stats?.total ?? 0)}
        color="text-primary bg-primary/10"
      />
      <StatCard
        icon={CheckCircle}
        label="تبلیغات فعال"
        value={formatNumber(stats?.active ?? 0)}
        color="text-green-600 bg-green-500/10"
      />
      <StatCard
        icon={Wallet}
        label="کل بودجه"
        value={`${formatNumber(Math.round(Number(stats?.totalBudget ?? 0)))} ریال`}
        color="text-yellow-600 bg-yellow-500/10"
      />
      <StatCard
        icon={ReceiptText}
        label="هزینه‌شده"
        value={`${formatNumber(Math.round(Number(stats?.totalSpent ?? 0)))} ریال`}
        color="text-violet-600 bg-violet-500/10"
      />
    </div>
  )
}
