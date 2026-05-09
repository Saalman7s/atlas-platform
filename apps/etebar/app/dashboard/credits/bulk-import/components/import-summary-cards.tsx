// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin (KPI cards pattern)

'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'

interface ImportSummary {
  total: number
  updated: number
  unchanged: number
  notFound: number
  thirdPartySkipped: number
  errors: number
}

interface ImportSummaryCardsProps {
  summary: ImportSummary
}

export function ImportSummaryCards({ summary }: ImportSummaryCardsProps) {
  const cards = [
    {
      title: 'کل رکوردها',
      value: summary.total,
      icon: 'file',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'به‌روز شده',
      value: summary.updated,
      icon: 'check-circle',
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: 'بدون تغییر',
      value: summary.unchanged,
      icon: 'information-circle',
      color: 'text-info',
      bgColor: 'bg-info/10',
    },
    {
      title: 'یافت نشد',
      value: summary.notFound,
      icon: 'question-circle',
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
    {
      title: 'ارکان ثالث (رد شده)',
      value: summary.thirdPartySkipped,
      icon: 'shield-cross',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
    },
    {
      title: 'خطاها',
      value: summary.errors,
      icon: 'cross-circle',
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {cards.map((card, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={`p-2 rounded-lg ${card.bgColor}`}>
              <KeenIcon icon={card.icon} className={`text-xl ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{card.value.toLocaleString('fa-IR')}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
