import { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'

interface StatsCardProps {
  title: string
  value: string
  icon: string
  variant?: 'primary' | 'success' | 'warning' | 'info' | 'danger'
  trend?: string
  trendUp?: boolean
}

const variantClasses = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-green-500/10 text-green-600',
  warning: 'bg-amber-500/10 text-amber-600',
  info: 'bg-sky-500/10 text-sky-600',
  danger: 'bg-destructive/10 text-destructive',
}

export function StatsCard({ title, value, icon, variant = 'primary', trend, trendUp }: StatsCardProps) {
  return (
    <Card className="p-5 flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{title}</span>
        <span className="text-2xl font-bold text-foreground">{value}</span>
        {trend && (
          <span className={cn('text-xs font-medium', trendUp ? 'text-green-600' : 'text-destructive')}>
            {trendUp ? '▲' : '▼'} {trend}
          </span>
        )}
      </div>
      <div className={cn('flex items-center justify-center size-11 rounded-xl shrink-0', variantClasses[variant])}>
        <KeenIcon icon={icon} className="text-xl" />
      </div>
    </Card>
  )
}
