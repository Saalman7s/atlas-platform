'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo2/
import { ShoppingBag, Clock, CheckCircle, XCircle } from 'lucide-react'
import { usePurchaseRequestStats } from '@/hooks/use-purchase-requests'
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

export function PurchaseRequestsStats() {
  const { data, isLoading } = usePurchaseRequestStats()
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
        icon={ShoppingBag} 
        label="کل درخواست‌ها" 
        value={formatNumber(stats?.total)} 
        color="text-primary bg-primary/10" 
      />
      <StatCard 
        icon={Clock} 
        label="در انتظار / شرایط" 
        value={formatNumber((stats?.pending ?? 0) + (stats?.termsSet ?? 0))} 
        sub="انتظار اقدام" 
        color="text-yellow-600 bg-yellow-500/10" 
      />
      <StatCard 
        icon={CheckCircle} 
        label="تکمیل شده" 
        value={formatNumber(stats?.completed)} 
        sub="اقساط ثبت شده" 
        color="text-green-600 bg-green-500/10" 
      />
      <StatCard 
        icon={XCircle} 
        label="رد / لغو شده" 
        value={formatNumber((stats?.rejected ?? 0) + (stats?.cancelled ?? 0))} 
        color="text-destructive bg-destructive/10" 
      />
    </div>
  )
}
