// Source: apps/mizban/app/dashboard/overview/_components/dashboard-stats.tsx
'use client'

import { Users, Home, LogOut, IdCard } from 'lucide-react'
import { Card, CardContent } from '@atlas/ui'
import { useKhademStats } from '@/bonyad/hooks/use-khadems'

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  color: string
}) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="size-5" />
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-2xl font-semibold text-mono">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function KhademStats() {
  const { data, isLoading } = useKhademStats()
  const stats = data?.data

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-28 animate-pulse bg-muted/30" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:gap-5 lg:grid-cols-4">
      <StatCard icon={Users} label="کل خادمان" value={String(stats?.total ?? 0)} color="text-primary bg-primary/10" />
      <StatCard icon={Home} label="حاضر در محل" value={String(stats?.insideCount ?? 0)} color="text-emerald-600 bg-emerald-500/10" />
      <StatCard icon={LogOut} label="خروج موقت" value={String(stats?.tempOutCount ?? 0)} color="text-amber-600 bg-amber-500/10" />
      <StatCard icon={IdCard} label="کارت صادرشده" value={String(stats?.cardCount ?? 0)} color="text-yellow-600 bg-yellow-500/10" />
    </div>
  )
}
