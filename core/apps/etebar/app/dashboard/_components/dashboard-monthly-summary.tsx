import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatNumber } from '@/lib/utils/format'

export function DashboardMonthlySummary({
  income,
  expenses,
  net,
}: {
  income: number
  expenses: number
  net: number
}) {
  const items = [
    { title: 'درآمد اقساط ماه جاری', value: income, icon: 'dollar', color: 'text-success' },
    { title: 'هزینه‌های ماه جاری', value: expenses, icon: 'receipt-square', color: 'text-warning' },
    { title: 'سود/زیان ماه جاری', value: net, icon: net >= 0 ? 'arrow-up' : 'arrow-down', color: net >= 0 ? 'text-success' : 'text-destructive' },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {items.map((item) => (
        <Card key={item.title} className="p-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{item.title}</p>
            <p className={`text-2xl font-bold mt-1 ${item.color}`}>{formatNumber(item.value)}</p>
          </div>
          <KeenIcon icon={item.icon} className={`text-2xl ${item.color}`} />
        </Card>
      ))}
    </div>
  )
}
