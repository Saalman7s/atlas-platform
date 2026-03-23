import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatNumber } from '@/lib/utils/format'

export function DashboardAlerts({
  alerts,
}: {
  alerts: {
    overdueInstallments: { count: number; amount: number }
    expiringContracts: number
    overBudgetPromotions: number
    pendingExpenses: number
  }
}) {
  const items = [
    {
      title: 'اقساط معوق',
      value: `${formatNumber(alerts.overdueInstallments.count)} قسط به مبلغ ${formatNumber(alerts.overdueInstallments.amount)}`,
      href: '/dashboard/installments/overdue',
      icon: 'notification-bing',
    },
    {
      title: 'قراردادهای در حال انقضا',
      value: `${formatNumber(alerts.expiringContracts)} قرارداد`,
      href: '/dashboard/contracts',
      icon: 'time',
    },
    {
      title: 'تبلیغات با بودجه تمام‌شده',
      value: `${formatNumber(alerts.overBudgetPromotions)} مورد`,
      href: '/dashboard/promotions',
      icon: 'warning-2',
    },
    {
      title: 'هزینه‌های در انتظار تأیید',
      value: `${formatNumber(alerts.pendingExpenses)} مورد`,
      href: '/dashboard/expenses',
      icon: 'receipt-square',
    },
  ]

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="font-semibold">هشدارها</h3>
      </div>
      <div className="p-4 space-y-3">
        {items.map((item) => (
          <Link key={item.title} href={item.href} className="flex items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/40 transition-colors">
            <div className="size-9 rounded-lg bg-warning/10 text-warning flex items-center justify-center shrink-0">
              <KeenIcon icon={item.icon} className="text-base" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium">{item.title}</div>
              <div className="text-xs text-muted-foreground">{item.value}</div>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  )
}
