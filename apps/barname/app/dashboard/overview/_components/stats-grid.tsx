// Source: apps/etebar/app/dashboard/overview/_components/stats-grid.tsx
// (itself: vendor/metronic/metronic-tailwind-react-demos/.../demo1/light-sidebar/components/channel-stats.tsx)
//
// کارت ۲۹: قالب tile به `@atlas/ui` رفت (`KpiCard`/`KpiGrid`, `components/common/kpi-card.tsx`).
// آن‌چه این‌جا ماند فقط نگاشت دامنه → prop است؛ هیچ markup ی باقی نمانده.
// نام‌های صادرشده (`StatsGrid`, `StatsGridItem`) و معنای فیلدها عمداً دست‌نخورده‌اند، چون
// `app/dashboard/overview/page.tsx` و `_components/index.ts` مصرف‌کننده‌ی همان‌ها هستند.
//
// تفاوت‌ها با مرجع، همه عمدی و حالا در کامنت فایل core مستند:
//  ۱. `href` — هر tile به صفحه‌ای که عددش را اثبات می‌کند لینک می‌شود (کل کارت داخل `Link`).
//  ۲. `sample` — رکن ۲: عنصری که داده‌ی واقعی ندارد می‌ماند، «—» می‌گیرد و برچسب «نمونه» می‌خورد؛
//     هیچ عددی در زمان رندر ساخته نمی‌شود. برچسب فارسی از همین‌جا به prop ی `badge` می‌رود تا
//     core بی‌متن بماند (قانون ۱۳).
//  ۳. ارقام از پیش قالب‌بندی‌شده می‌رسند (`formatCount`/`formatCurrency`) — core عدد قالب نمی‌کند.
//  ۴. `lucide-react` به `KeenIcon` تبدیل شده بود و همان‌طور به core رفت (الگوی این پلتفرم).
import { Badge, KpiCard, KpiGrid } from '@atlas/ui'

export interface StatsGridItem {
  title: string
  value: string
  /** KeenIcon name — `@atlas/ui`'s `keenicons`, same vocabulary as `config/menu.ts`. */
  icon: string
  /** Tailwind token classes for the icon chip, e.g. `bg-primary/10 text-primary`. */
  color: string
  /** The page that proves this number. Omitted only on a «نمونه» tile, which proves nothing. */
  href?: string
  /** Secondary line under the title — e.g. which day or month the number covers. */
  hint?: string
  /** رکن ۲: kept Metronic element with no real data behind it yet. */
  sample?: boolean
}

export function StatsGrid({ items }: { items: StatsGridItem[] }) {
  return (
    <KpiGrid columns={4}>
      {items.map((item) => (
        <KpiCard
          key={item.title}
          label={item.title}
          value={item.value}
          icon={item.icon}
          iconClassName={item.color}
          href={item.href}
          hint={item.hint}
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
