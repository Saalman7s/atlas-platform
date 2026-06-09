// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/components/highlights.tsx
import Link from 'next/link'
import { AlertTriangle, ArrowDown, ArrowUp, Clock, FileWarning, TrendingDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatNumber } from '@/lib/utils/format'

interface IAlertsCardProps {
  alerts: {
    overdueInstallments: { count: number; amount: number }
    expiringContracts: number
    overBudgetPromotions: number
    pendingExpenses: number
  }
}

export function AlertsCard({ alerts }: IAlertsCardProps) {
  const rows = [
    {
      icon: AlertTriangle,
      text: 'اقساط معوق',
      total: alerts.overdueInstallments.count,
      amount: alerts.overdueInstallments.amount,
      href: '/dashboard/installments/overdue',
    },
    {
      icon: Clock,
      text: 'قراردادهای در حال انقضا',
      total: alerts.expiringContracts,
      amount: 0,
      href: '/dashboard/contracts',
    },
    {
      icon: FileWarning,
      text: 'هزینه‌های در انتظار',
      total: alerts.pendingExpenses,
      amount: 0,
      href: '/dashboard/expenses',
    },
  ]

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>هشدارها و اعلان‌ها</CardTitle>
        <Button mode="link" asChild>
          <Link href="/dashboard/notifications" className="text-sm">مشاهده همه</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 lg:p-7.5 lg:pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-normal text-muted-foreground">
            موارد نیازمند توجه
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-3xl font-semibold text-mono">
              {alerts.overdueInstallments.count + alerts.expiringContracts + alerts.pendingExpenses}
            </span>
            <Badge size="sm" variant="destructive" appearance="light">
              فوری
            </Badge>
          </div>
        </div>
        <div className="border-b border-border"></div>
        <div className="grid gap-3">
          {rows.map((row, index) => (
            <Link key={index} href={row.href} className="flex items-center justify-between flex-wrap gap-2 hover:bg-muted/30 rounded-lg p-2 transition-colors">
              <div className="flex items-center gap-1.5">
                <row.icon className="size-4.5 text-muted-foreground" />
                <span className="text-sm font-normal text-mono">{row.text}</span>
              </div>
              <div className="flex items-center text-sm font-medium text-foreground gap-2">
                <span className="lg:text-end">{formatNumber(row.total)} مورد</span>
                {row.amount > 0 && (
                  <span className="text-xs text-muted-foreground">({formatNumber(row.amount)} ﷼)</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
