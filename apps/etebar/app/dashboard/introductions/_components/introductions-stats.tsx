'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/
import { useIntroductionStats } from '@/hooks/use-introductions'
import { formatNumber } from '@/lib/utils/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'

export function IntroductionsStats() {
  const { data } = useIntroductionStats()
  const stats = data?.data
  const cards = [
    { title: 'کل معرفی‌نامه‌ها', value: formatNumber(stats?.total ?? 0), icon: 'document', hint: 'کل اسناد صادرشده' },
    { title: 'معرفی‌نامه فعال', value: formatNumber(stats?.active ?? 0), icon: 'check-circle', hint: 'قابل استفاده' },
    { title: 'مصرف‌شده', value: formatNumber(stats?.used ?? 0), icon: 'shop', hint: 'تبدیل‌شده به خرید' },
    { title: 'در آستانه انقضا', value: formatNumber(stats?.expiringSoon ?? 0), icon: 'calendar-remove', hint: '۳۰ روز آینده' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <KeenIcon icon={card.icon} className="size-4 text-primary" />
              {card.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
