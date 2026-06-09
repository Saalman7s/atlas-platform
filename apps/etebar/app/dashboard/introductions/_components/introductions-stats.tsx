'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/
import { FileText, CheckCircle, ShoppingBag, CalendarX } from 'lucide-react'
import { useIntroductionStats } from '@/hooks/use-introductions'
import { formatNumber } from '@/lib/utils/format'
import { Card, CardContent } from '@/components/ui/card'

export function IntroductionsStats() {
  const { data } = useIntroductionStats()
  const stats = data?.data
  
  const cards = [
    { 
      title: 'کل معرفی‌نامه‌ها', 
      value: formatNumber(stats?.total ?? 0), 
      icon: FileText, 
      hint: 'کل اسناد صادرشده',
      color: 'text-primary bg-primary/10'
    },
    { 
      title: 'معرفی‌نامه فعال', 
      value: formatNumber(stats?.active ?? 0), 
      icon: CheckCircle, 
      hint: 'قابل استفاده',
      color: 'text-green-600 bg-green-500/10'
    },
    { 
      title: 'مصرف‌شده', 
      value: formatNumber(stats?.used ?? 0), 
      icon: ShoppingBag, 
      hint: 'تبدیل‌شده به خرید',
      color: 'text-yellow-600 bg-yellow-500/10'
    },
    { 
      title: 'در آستانه انقضا', 
      value: formatNumber(stats?.expiringSoon ?? 0), 
      icon: CalendarX, 
      hint: '۳۰ روز آینده',
      color: 'text-destructive bg-destructive/10'
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardContent className="p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <div className={`size-10 rounded-xl flex items-center justify-center ${card.color}`}>
                <card.icon className="size-5" />
              </div>
            </div>
            <div className="mt-auto">
              <p className="text-sm text-muted-foreground mb-1">{card.title}</p>
              <p className="text-2xl font-semibold text-mono">{card.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{card.hint}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
