'use client'

import { Card, CardContent, KeenIcon } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { ReportKpi } from '../types'

interface Props { kpi: ReportKpi }

export function KpiCards({ kpi }: Props) {
  // کارت ۰۹ ریال: واحد نمایش از تنظیم فروشگاه می‌آید. `items` در بدنهٔ کامپوننت
  // ساخته می‌شود، پس hook همین‌جا صدا زده می‌شود و آرایه روی `fmt` بسته می‌شود.
  const { formatMoney: fmt } = useMoney()

  const items = [
    { label: 'فروش کل بازه', value: fmt(kpi.totalSales), icon: 'dollar', bg: 'bg-primary/10', fg: 'text-primary' },
    { label: 'سود ناخالص', value: fmt(kpi.grossProfit), icon: 'chart-line-up-2', bg: 'bg-success/10', fg: 'text-success' },
    { label: 'تعداد فاکتور', value: kpi.invoiceCount.toLocaleString('en-US'), icon: 'receipt-square', bg: 'bg-info/10', fg: 'text-info' },
    { label: 'میانگین مبلغ فاکتور', value: fmt(kpi.avgInvoiceAmount), icon: 'chart-pie-3', bg: 'bg-warning/10', fg: 'text-warning' },
    {
      label: 'اشانتیون (تعداد)',
      value: kpi.freebies.qty.toLocaleString('en-US'),
      icon: 'gift',
      bg: 'bg-purple-500/10',
      fg: 'text-purple-500',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-5">
            <div className={`mb-3 flex size-10 items-center justify-center rounded-lg ${item.bg}`}>
              <KeenIcon icon={item.icon} className={`size-5 ${item.fg}`} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
              <span className="font-mono text-lg font-semibold text-foreground">{item.value}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
