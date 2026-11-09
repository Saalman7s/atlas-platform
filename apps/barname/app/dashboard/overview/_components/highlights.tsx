// Source: apps/etebar/app/dashboard/overview/_components/highlights.tsx
// (itself: vendor/metronic/metronic-tailwind-react-demos/.../demo1/light-sidebar/components/highlights.tsx;
//  the three-segment bar is verified against
//  vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/index.html — `max-w-[60%]`,
//  `max-w-[25%]`, `max-w-[15%]`, `rounded-xs`)
//
// تفاوت‌ها با مرجع، همه عمدی:
//  ۱. **The bar is proportional to the real row totals**, not Metronic's fixed ۶۰/۲۵/۱۵. Upstream
//     hardcodes those three widths because its demo has no data behind them; here the rows are
//     real counts, and a bar whose segments contradict the numbers printed under it is worse than
//     no bar. Widths are therefore inline `style`, which is the one thing a Tailwind utility
//     cannot express (a class name cannot be computed from a count) — upstream's own demo1
//     `index.html` uses `style="width…"` in ۴ places for exactly this reason. With every row at
//     ۰ the bar falls back to the reference's own ۶۰/۲۵/۱۵ so the element never collapses to
//     nothing.
//  ۲. `RemixIcon`/`lucide` icon union replaced by a `KeenIcon` name (this app's icon family).
//  ۳. `formatNumber` ⇒ `formatCount` (`./format-count`).
//  ۴. The `stats`/`increase` percentage column is **dropped, not faked**: nothing in this app's
//     schema carries a per-alert trend, and a percentage invented at render time is exactly what
//     this card forbids. The row shape keeps the field so it can be filled when it is real.
import Link from 'next/link'
import { Badge, BadgeDot, Card, CardContent, CardHeader, CardTitle, KeenIcon } from '@atlas/ui'
import { formatCount } from './format-count'

export interface HighlightRow {
  /** KeenIcon name. */
  icon: string
  text: string
  total: number
  href?: string
  /** Tailwind background token for this row's segment in the bar, e.g. `bg-destructive`. */
  badgeColor: string
}

interface HighlightsProps {
  title?: string
  /** Caption above the big number — «موارد نیازمند توجه» in the reference. */
  caption?: string
  rows: HighlightRow[]
}

/** Metronic's own fallback proportions, used only when every row is ۰. */
const FALLBACK_WIDTHS = [60, 25, 15]

function segmentWidths(rows: HighlightRow[]): number[] {
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  if (total === 0) return rows.map((_, i) => FALLBACK_WIDTHS[i] ?? Math.floor(100 / Math.max(rows.length, 1)))
  // A non-zero row never renders as a hairline: floor at ۳٪ so «۱ مفقودی» is still visible next
  // to «۲۰۰ آماده‌ی توزیع».
  return rows.map((row) => (row.total === 0 ? 0 : Math.max(3, Math.round((row.total / total) * 100))))
}

export function Highlights({ title = 'هشدارها و وضعیت‌ها', caption = 'موارد نیازمند توجه', rows }: HighlightsProps) {
  const totalAlerts = rows.reduce((sum, row) => sum + row.total, 0)
  const widths = segmentWidths(rows)

  const renderRow = (row: HighlightRow, index: number) => {
    const content = (
      <>
        <div className="flex items-center gap-1.5">
          <KeenIcon icon={row.icon} className="text-base text-muted-foreground" />
          <span className="text-sm font-normal text-mono">{row.text}</span>
        </div>
        <div className="flex items-center text-sm font-medium text-foreground gap-6">
          <span className="lg:text-start">{formatCount(row.total)}</span>
        </div>
      </>
    )

    return (
      <div key={index} className="flex items-center justify-between flex-wrap gap-2">
        {row.href ? (
          <Link href={row.href} className="flex items-center justify-between flex-1 hover:text-primary">
            {content}
          </Link>
        ) : (
          <div className="flex items-center justify-between flex-1">{content}</div>
        )}
      </div>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 lg:p-7.5 lg:pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-normal text-muted-foreground">{caption}</span>
          <div className="flex items-center gap-2.5">
            <span className="text-3xl font-semibold text-mono">{formatCount(totalAlerts)}</span>
            {totalAlerts > 0 ? (
              <Badge size="sm" variant="destructive" appearance="light">
                نیازمند پیگیری
              </Badge>
            ) : (
              <Badge size="sm" variant="success" appearance="light">
                بی‌مورد باز
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 mb-1.5">
          {rows.map((row, index) => (
            <div
              key={index}
              className={`${row.badgeColor} h-2 rounded-xs`}
              style={{ width: `${widths[index]}%` }}
            ></div>
          ))}
        </div>
        <div className="flex items-center flex-wrap gap-4 mb-1">
          {rows.map((row, index) => (
            <div key={index} className="flex items-center gap-1.5">
              <BadgeDot className={row.badgeColor} />
              <span className="text-sm font-normal text-foreground">{row.text}</span>
            </div>
          ))}
        </div>
        <div className="border-b border-input"></div>
        <div className="grid gap-3">{rows.map(renderRow)}</div>
      </CardContent>
    </Card>
  )
}
