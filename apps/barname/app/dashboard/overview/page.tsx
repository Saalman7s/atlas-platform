// Source: apps/etebar/app/dashboard/overview/page.tsx:1-45 (the `Fragment` + `Container` +
// `Toolbar` + `./_components` barrel shape) — itself a port of
// vendor/metronic/metronic-tailwind-react-demos/.../demo1/light-sidebar/demo1-light-sidebar-page.tsx.
// Visual arbiter for any difference: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/index.html.
//
// ⚠️ `channel-stats.tsx` from the reference is deliberately **not** copied. It paints each tile
// with `/media/images/2600x1600/bg-3.png` (+ the dark variant) through a `toAbsoluteUrl` helper;
// this app has neither — `apps/barname/public/media` holds only `flags/` (card ۱ narrowed its
// ownership to `public/{fonts,media}/**` and shipped just the flags), and there is no
// `lib/helpers.ts`. Copying it would render four tiles with a broken background image, and
// fetching the asset is outside this card's paths. `stats-grid.tsx` is the same Metronic tile
// without the background, so the layout is unchanged.
//
// 🔴 Which number is real and which is a sample — the judgement this card exists for:
//   real, every one of them queried through `scoped()` in `_lib/overview-stats.ts` —
//     · امروز: صادرشده (issuedAt, Tehran day), در راه, آماده‌ی توزیع, تحویل‌شده (deliveredAt, Tehran day)
//     · کسری/مفقودی باز, from `Discrepancy` whose waybill is still SHORTAGE/LOST
//     · جمع ریالی این ماه + درصد تغییر نسبت به ماه قبل, grouped on `Waybill.monthKey`
//     · ۵ شهر مقصد پرتکرار این ماه
//     · نمودار: ۶ ماه شمسی آخر از `monthKey`, یک سری
//   sample (rule ۲ — kept element, «نمونه» badge, value «—», never a number invented at render
//   time): درصد تحویل به‌موقع, رضایت گیرنده, سفرهای اعزام فعال. Each one's missing data model is
//   named in a `{/* TODO */}` right above it.
import { Fragment } from 'react'
import Link from 'next/link'
import { Alert, AlertDescription, AlertIcon, AlertTitle, Badge, Button, Container, KeenIcon, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { formatCurrency } from '@/lib/utils'
// `roleLabels` is consumed from card ۸'s label module rather than restated here — cards ۷–۱۳ are
// merged (this card is wave ۴), and a second copy of the role captions is exactly the kind of
// drift rule ۰ exists to prevent.
import { roleLabels } from '../waybills/_lib/waybill-labels'
import { canSeeReports, canSeeWaybillList, requireOverviewViewer } from './_lib/overview-access'
import { getOverviewStats } from './_lib/overview-stats'
import { formatMonthKey } from './_lib/jalali-window'
import {
  DashboardKpiCards,
  EarningsChart,
  Highlights,
  StatsGrid,
  TopCities,
  formatCount,
  percentChange,
  type HighlightRow,
  type KpiCardItem,
  type StatsGridItem,
  type TopCityItem,
} from './_components'

export default async function OverviewPage() {
  const viewer = await requireOverviewViewer()
  const stats = await getOverviewStats(viewer)

  const toWaybills = canSeeWaybillList(viewer.role)
  const toReports = canSeeReports(viewer.role)
  const monthLabel = formatMonthKey(stats.monthKey)
  const todayLabel = toJalali(new Date())

  // ── «امروز» tiles ───────────────────────────────────────────────────────────────────────────
  // A `null` figure means §ت۹ gives this role no data for that tile, so the tile is **dropped**,
  // not rendered as ۰ — a zero on a متصدی's screen next to «آماده‌ی توزیع» reads as "nothing is
  // waiting", when the truth is "this is the نماینده's number".
  const todayTiles: StatsGridItem[] = []
  if (stats.issuedToday !== null) {
    todayTiles.push({
      title: 'بارنامه‌ی صادرشده‌ی امروز',
      value: formatCount(stats.issuedToday),
      icon: 'notepad-edit',
      color: 'bg-primary/10 text-primary',
      hint: todayLabel,
      // `from`/`to` filter `issuedAt` in `app/dashboard/waybills` (card ۸) with the same
      // Tehran-local day boundary this count used, so the list shows exactly these rows.
      href: toWaybills ? `/dashboard/waybills?from=${stats.todayIso}&to=${stats.todayIso}` : undefined,
    })
  }
  if (stats.inTransit !== null) {
    todayTiles.push({
      title: 'در راه (اکنون)',
      value: formatCount(stats.inTransit),
      icon: 'delivery-3',
      color: 'bg-info/10 text-info',
      hint: 'وضعیت جاری، نه یک بازه‌ی زمانی',
      href: toWaybills ? '/dashboard/waybills?status=IN_TRANSIT' : undefined,
    })
  }
  if (stats.awaitingDistribution !== null) {
    todayTiles.push({
      title: 'آماده‌ی توزیع (اکنون)',
      value: formatCount(stats.awaitingDistribution),
      icon: 'delivery',
      color: 'bg-warning/10 text-warning',
      hint: 'وضعیت جاری، نه یک بازه‌ی زمانی',
      href: toWaybills ? '/dashboard/waybills?status=AWAITING_DISTRIBUTION' : '/dashboard/distribution',
    })
  }
  if (stats.deliveredToday !== null) {
    todayTiles.push({
      title: 'تحویل‌شده‌ی امروز',
      value: formatCount(stats.deliveredToday),
      icon: 'check-circle',
      color: 'bg-success/10 text-success',
      hint: todayLabel,
      // Deliberately **no** `from`/`to` here: this count is on `Delivery.deliveredAt`, while the
      // waybill list's date filter is on `issuedAt`. Passing today's dates would show a different
      // set of rows than the number counted, which is worse than a slightly wider link.
      href: toWaybills ? '/dashboard/waybills?status=DELIVERED' : '/dashboard/distribution',
    })
  }

  // ── money / month cards ─────────────────────────────────────────────────────────────────────
  const kpiCards: KpiCardItem[] = []
  if (stats.monthAmountRials !== null) {
    kpiCards.push({
      title: `جمع ریالی ${monthLabel}`,
      value: formatCurrency(stats.monthAmountRials),
      icon: 'dollar',
      colorClass: 'bg-primary/10 text-primary',
      subtitle: stats.monthCount !== null ? `${formatCount(stats.monthCount)} بارنامه در این ماه` : undefined,
      change:
        stats.prevMonthAmountRials !== null
          ? percentChange(stats.monthAmountRials, stats.prevMonthAmountRials)
          : null,
      href: toReports
        ? '/dashboard/reports/monthly'
        : toWaybills
          ? `/dashboard/waybills?from=${stats.monthStartIso}&to=${stats.todayIso}`
          : undefined,
    })
  }
  if (stats.collectedTodayRials !== null) {
    kpiCards.push({
      title: 'پس‌کرایه‌ی وصول‌شده‌ی امروز',
      value: formatCurrency(stats.collectedTodayRials),
      icon: 'wallet',
      colorClass: 'bg-success/10 text-success',
      subtitle: `جمع «مبلغ دریافتی» ثبت‌شده در تحویل‌های امروز — ${todayLabel}`,
      href: '/dashboard/distribution',
    })
  }
  if (stats.openDiscrepancies !== null) {
    kpiCards.push({
      title: 'کسری و مفقودی باز',
      value: formatCount(stats.openDiscrepancies.total),
      icon: 'information-2',
      colorClass: 'bg-destructive/10 text-destructive',
      subtitle: `${formatCount(stats.openDiscrepancies.shortage)} کسری · ${formatCount(stats.openDiscrepancies.lost)} مفقودی`,
      href: toWaybills ? '/dashboard/waybills?status=SHORTAGE' : '/dashboard/distribution',
    })
  }

  // ── «نمونه» cards — rule ۲: the element stays, the number does not get invented ─────────────
  // Shown only on the carrier-wide dashboard (`SYSTEM_ADMIN`/`HQ_EXPERT`). A متصدی/نماینده
  // dashboard is a work surface, and three «—» tiles on it would be noise rather than an honest
  // placeholder for a figure that role was never going to be shown anyway.
  const sampleCards: KpiCardItem[] = []
  if (stats.scope === 'CARRIER') {
    sampleCards.push(
      // {/* TODO: داده‌ی واقعی ندارد — هیچ «تاریخ تعهد تحویل» در schema نیست (ت۸)؛
      //     درصد تحویل به‌موقع بی آن قابل محاسبه نیست. */}
      {
        title: 'تحویل به‌موقع',
        value: '—',
        icon: 'time',
        colorClass: 'bg-muted text-muted-foreground',
        subtitle: 'نیازمند «تاریخ تعهد تحویل» در مدل بارنامه — در این دمو ثبت نمی‌شود',
        sample: true,
      },
      // {/* TODO: داده‌ی واقعی ندارد — مدل نظرسنجی/امتیاز گیرنده وجود ندارد. */}
      {
        title: 'رضایت گیرنده',
        value: '—',
        icon: 'star',
        colorClass: 'bg-muted text-muted-foreground',
        subtitle: 'نیازمند مدل نظرسنجی گیرنده — در دامنه‌ی این دمو نیست',
        sample: true,
      },
      // {/* TODO: داده‌ی واقعی ندارد — `DispatchTrip` در schema هست ولی فلگ «اعزام» در این دمو
      //     خاموش است (ا۶) و کارت ۱۵ صفحه‌اش را پشت همان فلگ می‌سازد. */}
      {
        title: 'سفرهای اعزام فعال',
        value: '—',
        // `ki-truck` در keenicons وجود ندارد (سنجیده: `styles/metronic/keenicons/filled/style.css`)
        // و آیکن نبوده بی‌صدا هیچ گلیفی رندر نمی‌کند، نه خطا. `bus` هست.
        icon: 'bus',
        colorClass: 'bg-muted text-muted-foreground',
        subtitle: 'امکان «بارگیری و اعزام» ساخته می‌شود ولی فلگش در این دمو خاموش است',
        sample: true,
      },
    )
  }

  // ── alerts card ─────────────────────────────────────────────────────────────────────────────
  const highlightRows: HighlightRow[] = []
  if (stats.openDiscrepancies !== null) {
    highlightRows.push(
      {
        icon: 'information-2',
        text: 'کسری باز',
        total: stats.openDiscrepancies.shortage,
        badgeColor: 'bg-amber-500',
        href: toWaybills ? '/dashboard/waybills?status=SHORTAGE' : '/dashboard/distribution',
      },
      {
        icon: 'cross-circle',
        text: 'مفقودی باز',
        total: stats.openDiscrepancies.lost,
        badgeColor: 'bg-destructive',
        href: toWaybills ? '/dashboard/waybills?status=LOST' : '/dashboard/distribution',
      },
    )
  }
  if (stats.awaitingDistribution !== null) {
    highlightRows.push({
      icon: 'delivery',
      text: 'در انتظار توزیع',
      total: stats.awaitingDistribution,
      badgeColor: 'bg-primary',
      href: toWaybills ? '/dashboard/waybills?status=AWAITING_DISTRIBUTION' : '/dashboard/distribution',
    })
  }

  const topCityItems: TopCityItem[] = stats.topCities.map((city) => ({
    ...city,
    href: toReports
      ? `/dashboard/reports/monthly?city=${city.cityId}`
      : toWaybills
        ? `/dashboard/waybills?dest=${city.cityId}`
        : undefined,
  }))

  const needsBranch = viewer.scope !== 'CARRIER' && !viewer.branchId
  const showChart = stats.monthAmountRials !== null
  const showTopCities = stats.scope !== 'DEST_BRANCH' && showChart && highlightRows.length > 0

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>داشبورد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              خوش آمدید{viewer.name ? `، ${viewer.name}` : ''} — {todayLabel}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Badge variant="secondary" appearance="light" size="lg">
              {roleLabels[viewer.role]}
            </Badge>
            {viewer.branchLabel ? (
              <Badge variant="primary" appearance="light" size="lg">
                {viewer.branchLabel}
              </Badge>
            ) : null}
            {toReports ? (
              <Button asChild variant="outline">
                <Link href="/dashboard/reports">
                  <KeenIcon icon="chart-line-up-2" className="me-2" />
                  گزارش‌ها
                </Link>
              </Button>
            ) : null}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">
          {needsBranch ? (
            <Alert variant="warning" appearance="light">
              <AlertIcon>
                <KeenIcon icon="information-2" />
              </AlertIcon>
              <AlertTitle>شعبه‌ای به حساب شما وصل نشده است</AlertTitle>
              <AlertDescription>
                نقش شما («{roleLabels[viewer.role]}») بر پایه‌ی شعبه کار می‌کند و تا وقتی مدیر سامانه شعبه‌ای
                برای حساب شما ثبت نکند، عددی برای نمایش نیست. صفحه‌ی «کاربران» در بخش داده‌ی پایه این کار را
                انجام می‌دهد.
              </AlertDescription>
            </Alert>
          ) : null}

          {todayTiles.length > 0 ? <StatsGrid items={todayTiles} /> : null}

          {kpiCards.length > 0 ? <DashboardKpiCards items={kpiCards} /> : null}

          {/* ۲:۱ chart + alerts row, exactly demo1's `lg:col-span-2` / `lg:col-span-1` split.
              The chart is a money series, so a نماینده (who has no amount surface at all, §ت۹)
              gets the alerts card on its own full width instead of an empty two-thirds. */}
          {showChart ? (
            <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
              <div className="lg:col-span-2">
                <EarningsChart months={stats.months} />
              </div>
              <div className="lg:col-span-1">
                {highlightRows.length > 0 ? (
                  <Highlights rows={highlightRows} />
                ) : (
                  <TopCities title={`۵ شهر مقصد پرتکرار — ${monthLabel}`} items={topCityItems} />
                )}
              </div>
            </div>
          ) : highlightRows.length > 0 ? (
            <Highlights rows={highlightRows} />
          ) : null}

          {/* A نماینده's scope is a single destination branch, so a "top ۵ destination cities"
              table would always be one row about its own city — dropped for that role rather
              than shown as a one-row table. */}
          {showTopCities ? <TopCities title={`۵ شهر مقصد پرتکرار — ${monthLabel}`} items={topCityItems} /> : null}

          {sampleCards.length > 0 ? (
            <div className="grid gap-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-mono">شاخص‌های نمونه</h3>
                <Badge variant="warning" appearance="light" size="sm">
                  نمونه
                </Badge>
                <span className="text-xs text-muted-foreground">
                  این سه شاخص در طراحی مترونیک جای خود را دارند ولی داده‌ی واقعی‌شان در این دمو موجود نیست —
                  عددی ساخته نشده است.
                </span>
              </div>
              <DashboardKpiCards items={sampleCards} />
            </div>
          ) : null}
        </div>
      </Container>
    </Fragment>
  )
}
