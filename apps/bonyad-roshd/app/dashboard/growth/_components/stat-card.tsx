// همان الگوی کارت آمار داشبورد میزبان (apps/mizban/app/dashboard/overview/_components/dashboard-stats.tsx)
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@atlas/ui'

interface GrowthStatCardProps {
  icon: LucideIcon
  label: string
  value: string
  sub?: string
  color: string
}

export function GrowthStatCard({ icon: Icon, label, value, sub, color }: GrowthStatCardProps) {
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
