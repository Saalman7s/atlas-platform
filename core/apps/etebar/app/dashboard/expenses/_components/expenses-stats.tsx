'use client'

import { useExpenseStats } from '@/hooks/use-expenses'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'

export function ExpensesStats() {
  const { data, isLoading } = useExpenseStats()
  const stats = data?.data

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl" />)}
      </div>
    )
  }

  const cards = [
    { label: 'کل هزینه‌ها', value: formatNumber(stats?.total ?? 0), icon: 'receipt-square', color: 'primary' },
    { label: 'مبلغ کل (ریال)', value: formatNumber(Math.round(Number(stats?.totalAmount ?? 0))), icon: 'dollar', color: 'warning' },
    { label: 'در انتظار تأیید', value: formatNumber(stats?.pendingCount ?? 0), icon: 'time', color: 'info' },
    { label: 'پرداخت‌شده (ریال)', value: formatNumber(Math.round(Number(stats?.paidAmount ?? 0))), icon: 'check-circle', color: 'success' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
      {cards.map((card) => (
        <div key={card.label} className="card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-10 h-10 rounded-full bg-${card.color}/10 text-${card.color} flex items-center justify-center`}>
              <KeenIcon icon={card.icon} className="text-lg" />
            </div>
            <span className="text-sm text-muted-foreground">{card.label}</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{card.value}</div>
        </div>
      ))}
    </div>
  )
}
