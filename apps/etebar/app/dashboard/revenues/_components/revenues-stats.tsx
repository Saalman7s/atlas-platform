'use client'

import { TrendingUp, Shield, ShoppingBag, Megaphone, BarChart3 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { formatNumber } from '@/lib/utils/format'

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
          <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-600">
            <TrendingUp className="size-8" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-sm text-muted-foreground">مجموع درآمد</p>
            <p className="text-3xl font-bold text-mono text-green-600">{formatNumber(stats.total)} ریال</p>
            <p className="mt-1 text-xs text-muted-foreground">کل درآمدهای ثبت‌شده سازمان</p>
          </div>
        </div>
      </Card>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
        <StatCard
          icon={Shield}
          label="کارمزد پرسنل"
          value={`${formatNumber(stats.serviceFee)} ریال`}
          sub="از اقساط ماه اول"
          color="text-primary bg-primary/10"
        />
        <StatCard
          icon={ShoppingBag}
          label="کارمزد فروشگاه"
          value={`${formatNumber(stats.supplierCommission)} ریال`}
          sub="از اقساط ماه اول"
          color="text-green-600 bg-green-500/10"
        />
        <StatCard
          icon={Megaphone}
          label="تبلیغات قرارداد"
          value={`${formatNumber(stats.advertisingFee)} ریال`}
          sub="از قراردادهای تبلیغاتی"
          color="text-yellow-600 bg-yellow-500/10"
        />
        <StatCard
          icon={BarChart3}
          label="کمپین‌های تبلیغاتی"
          value={`${formatNumber(stats.promotionRevenue)} ریال`}
          sub="از کمپین‌ها"
          color="text-violet-600 bg-violet-500/10"
        />
      </div>
    </>
  )
}
