import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatNumber } from '@/lib/utils/format'

interface KpiItem {
  title: string
  value: string
  icon: string
  colorClass: string
  change?: number | null
  subtitle?: string
}

export function DashboardKpiCards({ items }: { items: KpiItem[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {items.map((item) => (
        <Card key={item.title} className="p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">{item.title}</p>
            <p className="text-2xl font-bold">{item.value}</p>
            {item.subtitle ? <p className="text-xs text-muted-foreground">{item.subtitle}</p> : null}
            {item.change !== null && item.change !== undefined ? (
              <p className={`text-xs font-medium ${item.change >= 0 ? 'text-success' : 'text-destructive'}`}>
                {item.change >= 0 ? '+' : ''}{formatNumber(item.change)}٪ نسبت به ماه قبل
              </p>
            ) : null}
          </div>
          <div className={`size-12 rounded-xl flex items-center justify-center ${item.colorClass}`}>
            <KeenIcon icon={item.icon} className="text-xl" />
          </div>
        </Card>
      ))}
    </div>
  )
}
