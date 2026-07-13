// Source: pattern from ~/projects/shaback/frontend/app/(protected)/workspace/billing/shared/components/billing-summary.tsx
'use client'

import { BarChart3, CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { formatNumber } from '@/lib/utils/format'

interface Purchase {
  totalAmount: string
  status: string
  paidAt: string | null
}

export function ShareSummaryStats({ purchases }: { purchases: Purchase[] }) {
  const paid = purchases.filter((p) => p.status === 'PAID')
  const pending = purchases.filter((p) => p.status === 'PENDING')
  const failed = purchases.filter((p) => p.status === 'FAILED' || p.status === 'CANCELLED')

  const now = new Date()
  const thisMonth = paid.filter((p) => {
    if (!p.paidAt) return false
    const d = new Date(p.paidAt)
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  })

  const sum = (list: Purchase[]) => list.reduce((acc, p) => acc + Number(p.totalAmount), 0)

  const stats = [
    {
      title: 'کل خرید موفق',
      value: `${formatNumber(sum(paid))} ریال`,
      icon: CheckCircle2,
      iconClassName: 'text-green-600',
      subtitle: `${paid.length.toLocaleString('fa-IR')} تراکنش`,
    },
    {
      title: 'این ماه',
      value: `${formatNumber(sum(thisMonth))} ریال`,
      icon: BarChart3,
      iconClassName: 'text-blue-600',
      subtitle: `${thisMonth.length.toLocaleString('fa-IR')} تراکنش`,
    },
    {
      title: 'در انتظار پرداخت',
      value: `${formatNumber(sum(pending))} ریال`,
      icon: Clock3,
      iconClassName: 'text-amber-600',
      subtitle: `${pending.length.toLocaleString('fa-IR')} تراکنش`,
    },
    {
      title: 'ناموفق',
      value: `${formatNumber(sum(failed))} ریال`,
      icon: XCircle,
      iconClassName: 'text-red-600',
      subtitle: `${failed.length.toLocaleString('fa-IR')} تراکنش`,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>خلاصه خرید سهام</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-5">
          {stats.map((item, index) => {
            const Icon = item.icon
            return (
              <div
                key={index}
                className="rounded-xl border border-border bg-muted/40 p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs text-secondary-foreground">{item.title}</div>
                  <div className="text-base font-semibold text-mono">{item.value}</div>
                  <div className="text-xs text-secondary-foreground">{item.subtitle}</div>
                </div>
                <div className="size-10 rounded-lg bg-background/80 flex items-center justify-center border border-border shrink-0">
                  <Icon className={item.iconClassName} size={18} />
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
