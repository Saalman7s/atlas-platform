// Source: apps/etebar/app/dashboard/overview/_components/dashboard-kpi-cards.tsx
//
// تفاوت‌ها با مرجع، همه عمدی:
//  ۱. `formatNumber` from `@/lib/utils/format` does not exist here ⇒ `formatCount`
//     (`./format-count`); money arrives already through `formatCurrency` (`@/lib/utils`, card ۱).
//  ۲. `href` — every KPI card links to the page that proves it (this card's own requirement).
//  ۳. `change` is a **real** month-over-month delta computed from `Waybill.monthKey` sums
//     (`_lib/overview-stats.ts`), and is `null` whenever the previous month was ۰, because a
//     change "from zero" has no percentage. The reference renders `change` the same way; only
//     its source differs.
//  ۴. `sample` + «نمونه» badge, rule ۲ — kept element, «—» value, no invented number.
import Link from 'next/link'
import { Badge, Card, KeenIcon } from '@atlas/ui'
import { formatCount } from './format-count'

export interface KpiCardItem {
  title: string
  value: string
  icon: string
  colorClass: string
  change?: number | null
  subtitle?: string
  href?: string
  sample?: boolean
}

function Body({ item }: { item: KpiCardItem }) {
  return (
    <Card className="p-5 flex items-start justify-between gap-4 h-full">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{item.title}</p>
          {item.sample ? (
            <Badge variant="warning" appearance="light" size="sm">
              نمونه
            </Badge>
          ) : null}
        </div>
        <p className="text-2xl font-bold text-mono">{item.value}</p>
        {item.subtitle ? <p className="text-xs text-muted-foreground">{item.subtitle}</p> : null}
        {item.change !== null && item.change !== undefined ? (
          <p className={`text-xs font-medium ${item.change >= 0 ? 'text-success' : 'text-destructive'}`}>
            {item.change >= 0 ? '+' : '−'}
            {formatCount(Math.abs(item.change))}٪ نسبت به ماه قبل
          </p>
        ) : null}
      </div>
      <div className={`size-12 rounded-xl flex items-center justify-center shrink-0 ${item.colorClass}`}>
        <KeenIcon icon={item.icon} className="text-xl" />
      </div>
    </Card>
  )
}

export function DashboardKpiCards({ items }: { items: KpiCardItem[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
      {items.map((item) =>
        item.href ? (
          <Link key={item.title} href={item.href} className="block h-full">
            <Body item={item} />
          </Link>
        ) : (
          <div key={item.title} className="h-full">
            <Body item={item} />
          </div>
        ),
      )}
    </div>
  )
}
