'use client'

import { useInstallmentStats } from '@/hooks/use-installments'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'

export function InstallmentsStats() {
  const { data, isLoading } = useInstallmentStats()
  const stats = data?.data

  const cards = [
    { label: 'کل اقساط', value: stats?.total ?? 0, icon: 'document', color: 'primary', isMoney: false },
    { label: 'پرداخت شده', value: stats?.paid ?? 0, icon: 'check-circle', color: 'success', isMoney: false },
    { label: 'معوق', value: stats?.overdue ?? 0, icon: 'notification-bing', color: 'danger', isMoney: false },
    { label: 'مانده معوق (ریال)', value: stats?.overdueAmount ?? '0', icon: 'dollar', color: 'warning', isMoney: true },
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl" />
        ))}
      </div>
    )
  }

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
          <div className="text-2xl font-bold text-foreground">
            {card.isMoney ? formatNumber(Number(card.value)) : formatNumber(Number(card.value))}
          </div>
        </div>
      ))}
    </div>
  )
}
