// ردیف KPI بالای فهرست مشتریان.
//
// Source: apps/bazaar/app/(protected)/reports/components/kpi-cards.tsx (همان شبکهٔ
// ۴ ستونی Card + CardContent + آیکن رنگی)، که خودش از بلوک آمار داشبورد مترونیک
// (vendor/metronic/.../store-admin) آمده است.
'use client'

import { Card, CardContent, KeenIcon, Skeleton } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useCustomers } from '../hooks/use-customers'

export function CustomersKpi() {
  const { formatMoney: fmt } = useMoney()
  // همان queryKey ی فهرست — React Query نتیجه را share می‌کند، پس این‌جا
  // درخواست/محاسبهٔ دومی رخ نمی‌دهد.
  const query = useCustomers()
  const kpi = query.data?.kpi

  if (!kpi) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  const items = [
    {
      label: 'تعداد مشتریان',
      value: kpi.customerCount.toLocaleString('fa-IR'),
      hint: 'حقیقی و حقوقی',
      icon: 'users',
      bg: 'bg-primary/10',
      fg: 'text-primary',
    },
    {
      label: 'جمع مطالبات',
      value: fmt(kpi.totalReceivables),
      hint:
        kpi.totalCredits > 0
          ? `در مقابل ${fmt(kpi.totalCredits)} علی‌الحساب مشتریان`
          : 'مانده‌های بدهکار',
      icon: 'wallet',
      bg: 'bg-destructive/10',
      fg: 'text-destructive',
    },
    {
      label: 'مشتریان بدهکار',
      value: kpi.customersWithDebt.toLocaleString('fa-IR'),
      hint: `از ${kpi.customerCount.toLocaleString('fa-IR')} مشتری`,
      icon: 'user-tick',
      bg: 'bg-warning/10',
      fg: 'text-warning',
    },
    {
      label: 'خرید این ماه',
      value: fmt(kpi.purchasesThisMonth),
      hint: `${kpi.currentMonthLabel} · ${kpi.invoicesThisMonth.toLocaleString('fa-IR')} فاکتور`,
      icon: 'chart-line-up-2',
      bg: 'bg-success/10',
      fg: 'text-success',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-5">
            <div className={`mb-3 flex size-10 items-center justify-center rounded-lg ${item.bg}`}>
              <KeenIcon icon={item.icon} className={`size-5 ${item.fg}`} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
              <span className="font-mono text-lg font-semibold text-foreground">{item.value}</span>
              <span className="text-[11px] text-muted-foreground">{item.hint}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
