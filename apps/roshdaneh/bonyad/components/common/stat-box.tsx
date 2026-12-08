// Source: vendor/metronic/.../store-admin/dashboard (KPI card pattern)
import { Card, CardContent } from '@atlas/ui'
import type { LucideIcon } from 'lucide-react'

export type StatColor = 'primary' | 'info' | 'success' | 'warning' | 'destructive' | 'secondary'

export const statColorClasses: Record<StatColor, string> = {
  primary: 'bg-primary/10 text-primary',
  info: 'bg-info/10 text-info',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
  secondary: 'bg-secondary text-secondary-foreground',
}

export const statTextClasses: Record<StatColor, string> = {
  primary: 'text-primary',
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
  secondary: 'text-muted-foreground',
}

export const statSolidClasses: Record<StatColor, string> = {
  primary: 'bg-primary',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  secondary: 'bg-muted-foreground',
}

export const statCssVar: Record<StatColor, string> = {
  primary: 'var(--color-primary)',
  info: 'var(--color-info)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  destructive: 'var(--color-destructive)',
  secondary: 'var(--color-muted-foreground)',
}

interface StatBoxProps {
  label: string
  value: string | number
  hint?: string
  icon?: LucideIcon
  color?: StatColor
}

export function StatBox({ label, value, hint, icon: Icon, color = 'primary' }: StatBoxProps) {
  return (
    <Card>
      <CardContent className="p-4 flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-2xs font-medium text-muted-foreground truncate">{label}</span>
          <span className="text-xl font-semibold text-foreground">{value}</span>
          {hint && <span className="text-2xs text-muted-foreground truncate">{hint}</span>}
        </div>
        {Icon && (
          <div className={`flex items-center justify-center size-10 rounded-lg shrink-0 ${statColorClasses[color]}`}>
            <Icon className="size-5" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
