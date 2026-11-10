// Source: apps/etebar/app/dashboard/overview/_components/dashboard-kpi-cards.tsx
//
// کارت ۲۹: این فایل و `stats-grid.tsx` دو شکل از یک tile بودند؛ هر دو حالا روی
// `KpiCard`/`KpiGrid` ی `@atlas/ui` سوارند (`variant="inline"` در برابر `"stacked"`).
// آن‌چه ماند نگاشت دامنه → prop است. `DashboardKpiCards` و `KpiCardItem` عمداً هم‌نام مانده‌اند،
// چون `app/dashboard/overview/page.tsx` و `_components/index.ts` همان‌ها را مصرف می‌کنند.
//
// تفاوت‌ها با مرجع، همه عمدی:
//  ۱. ارقام از پیش قالب‌بندی‌شده‌اند (`formatCurrency` ی `@/lib/utils`، `formatCount`) — core
//     هیچ عددی قالب نمی‌کند، پس متن درصد هم از همین‌جا به `changeLabel` می‌رود.
//  ۲. `href` — هر KPI به صفحه‌ای که اثباتش می‌کند لینک می‌شود.
//  ۳. `change` یک دلتای **واقعی** ماه‌به‌ماه از جمع‌های `Waybill.monthKey` است
//     (`_lib/overview-stats.ts`) و هر وقت ماه قبل ۰ بوده `null` است، چون تغییر «از صفر» درصد
//     ندارد. علامت و رنگ (+/−، `text-success`/`text-destructive`) در core است؛ رقم و واژه این‌جا.
//  ۴. `sample` + برچسب «نمونه» (رکن ۲): مقدار «—» و بی هیچ درصدی — core روی tile ی نمونه
//     `change` را هم خاموش می‌کند تا دلتای یک عدد ساختگی ساخته نشود.
import { Badge, KpiCard, KpiGrid } from '@atlas/ui'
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

export function DashboardKpiCards({ items }: { items: KpiCardItem[] }) {
  return (
    <KpiGrid columns={3}>
      {items.map((item) => (
        <KpiCard
          key={item.title}
          variant="inline"
          label={item.title}
          value={item.value}
          icon={item.icon}
          iconClassName={item.colorClass}
          href={item.href}
          hint={item.subtitle}
          change={item.change}
          changeLabel={
            item.change !== null && item.change !== undefined
              ? `${formatCount(Math.abs(item.change))}٪ نسبت به ماه قبل`
              : undefined
          }
          sample={item.sample}
          badge={
            item.sample ? (
              <Badge variant="warning" appearance="light" size="sm">
                نمونه
              </Badge>
            ) : undefined
          }
        />
      ))}
    </KpiGrid>
  )
}
