// Source: apps/etebar/app/dashboard/overview/_components/stats-grid.tsx
// (itself: vendor/metronic/metronic-tailwind-react-demos/.../demo1/light-sidebar/components/channel-stats.tsx)
//
// تفاوت‌ها با مرجع، همه عمدی:
//  ۱. `href` — the card asks every KPI tile to link to the page that proves its number, so the
//     whole tile is wrapped in a `Link` (`asChild` is not available on `Card`, so the `Link` is
//     the outer element and `Card` keeps its own markup untouched).
//  ۲. `sample` — rule ۲: an element the demo data cannot support is kept, not deleted, and is
//     marked with a «نمونه» badge. Such a tile renders «—» as its value: never a number computed
//     at render time, which would change on every refresh and read as a broken page in a live
//     demo.
//  ۳. `formatNumber` from `@/lib/utils/format` does not exist in this app ⇒ `formatCount`
//     (`./format-count`), and values arrive pre-formatted as strings anyway.
//  ۴. `lucide-react` icons replaced by `KeenIcon` — this app's sidebar and toolbars are
//     KeenIcon-based (`config/menu.ts`), and mixing two icon families on one page is visible.
import Link from 'next/link'
import { Badge, Card, CardContent, KeenIcon } from '@atlas/ui'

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

function Tile({ item }: { item: StatsGridItem }) {
  return (
    <Card className="h-full">
      <CardContent className="p-0 flex flex-col justify-between gap-6 h-full">
        <div className="flex items-start justify-between mt-5 px-5">
          <div className={`size-12 rounded-xl flex items-center justify-center ${item.color}`}>
            <KeenIcon icon={item.icon} className="text-xl" />
          </div>
          {item.sample ? (
            <Badge variant="warning" appearance="light" size="sm">
              نمونه
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-col gap-1 pb-5 px-5">
          <span className="text-3xl font-semibold text-mono">{item.value}</span>
          <span className="text-sm font-normal text-muted-foreground">{item.title}</span>
          {item.hint ? <span className="text-xs font-normal text-muted-foreground/70">{item.hint}</span> : null}
        </div>
      </CardContent>
    </Card>
  )
}

export function StatsGrid({ items }: { items: StatsGridItem[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5 items-stretch">
      {items.map((item) =>
        item.href ? (
          <Link key={item.title} href={item.href} className="block h-full">
            <Tile item={item} />
          </Link>
        ) : (
          <div key={item.title} className="h-full">
            <Tile item={item} />
          </div>
        ),
      )}
    </div>
  )
}
