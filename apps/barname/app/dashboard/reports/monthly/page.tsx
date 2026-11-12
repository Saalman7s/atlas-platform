// Source: `apps/etebar/app/dashboard/reports/financial/page.tsx` (`StatCard`, `Container`/
// `Toolbar`, `Intl.NumberFormat('fa-IR')`) for the shell; the data-fetching half moved to
// `../_lib/monthly-report.ts` so the export route can call the exact same aggregate (see that
// file's header).
import { Suspense } from 'react'
import Link from 'next/link'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardTable,
  Container,
  EmptyState,
  KeenIcon,
  Skeleton,
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'
import { formatCurrency } from '@/lib/utils'
import { requireReportViewer } from '../_lib/report-access'
import { exportQueryString, matchesCityName, parseReportFilters, type RawSearchParams } from '../_lib/report-query'
import { getMonthlyReport } from '../_lib/monthly-report'
import { ReportFilters } from '../_components/report-filters'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n)
}

/** `monthKey` is already Jalali `YYYY-MM` (card 7) — this only re-renders it with Persian digits
 * and a `/` separator, it never recomputes the month. */
function formatMonthKey(monthKey: string) {
  return monthKey.replace('-', '/').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

interface PageProps {
  searchParams: Promise<RawSearchParams>
}

export default async function MonthlyReportPage({ searchParams }: PageProps) {
  const viewer = await requireReportViewer()
  const raw = await searchParams
  const filters = parseReportFilters(raw)
  const search = (Array.isArray(raw.search) ? raw.search[0] : raw.search)?.trim() ?? ''

  const [allRows, cities] = await Promise.all([
    getMonthlyReport(viewer.carrierId, filters),
    db.city.findMany({ where: scoped(viewer.carrierId), orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ])
  const rows = allRows.filter((row) => matchesCityName(search, row.cityName))

  const totals = rows.reduce(
    (acc, row) => ({
      count: acc.count + row.count,
      pieces: acc.pieces + row.pieces,
      amountRials: acc.amountRials + row.amountRials,
    }),
    { count: 0, pieces: 0, amountRials: 0 },
  )

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تفکیک ماهانه‌ی شهرها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تعداد، تعداد قلم، جمع ریالی و وضعیت تحویل — به تفکیک شهر مقصد و ماه شمسی</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <a href={`/api/reports/monthly/export?${exportQueryString(filters)}`}>
                <KeenIcon icon="exit-down" className="me-2" />
                خروجی اکسل
              </a>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/dashboard/reports">
                <KeenIcon icon="arrow-right" className="me-2" />
                بازگشت
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5">
          <Suspense fallback={<Skeleton className="h-10 w-full" />}>
            <ReportFilters cities={cities} />
          </Suspense>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">تعداد بارنامه</p>
                <p className="text-xl font-semibold text-mono">{formatNum(totals.count)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">جمع تعداد قلم</p>
                <p className="text-xl font-semibold text-mono">{formatNum(totals.pieces)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">جمع مبلغ</p>
                <p className="text-xl font-semibold text-mono">{formatCurrency(totals.amountRials)}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            {/* overflow-x-auto (BRB-M7): جدول ساده در موبایل اسکرول افقی خودش را می‌گیرد، نه کل صفحه */}
            <CardTable className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-xs">
                    <th className="px-5 py-3 text-start font-medium">شهر مقصد</th>
                    <th className="px-5 py-3 text-start font-medium">ماه</th>
                    <th className="px-5 py-3 text-end font-medium">تعداد</th>
                    <th className="px-5 py-3 text-end font-medium hidden sm:table-cell">تعداد قلم</th>
                    <th className="px-5 py-3 text-end font-medium">جمع مبلغ</th>
                    <th className="px-5 py-3 text-end font-medium hidden md:table-cell">تحویل‌شده</th>
                    <th className="px-5 py-3 text-end font-medium hidden md:table-cell">کسری</th>
                    <th className="px-5 py-3 text-end font-medium hidden md:table-cell">مفقودی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => (
                    <tr key={`${row.cityId}-${row.monthKey}`} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 font-medium">{row.cityName}</td>
                      <td className="px-5 py-3 text-muted-foreground">{formatMonthKey(row.monthKey)}</td>
                      <td className="px-5 py-3 text-end">{formatNum(row.count)}</td>
                      <td className="px-5 py-3 text-end hidden sm:table-cell">{formatNum(row.pieces)}</td>
                      <td className="px-5 py-3 text-end font-medium">{formatCurrency(row.amountRials)}</td>
                      <td className="px-5 py-3 text-end hidden md:table-cell">
                        <Badge variant="success">{formatNum(row.delivered)}</Badge>
                      </td>
                      <td className="px-5 py-3 text-end hidden md:table-cell">
                        <Badge variant="warning">{formatNum(row.shortage)}</Badge>
                      </td>
                      <td className="px-5 py-3 text-end hidden md:table-cell">
                        <Badge variant="destructive">{formatNum(row.lost)}</Badge>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-4">
                        <EmptyState title="داده‌ای یافت نشد" description="در بازه و شهر انتخاب‌شده هیچ بارنامه‌ای ثبت نشده" illustration="18" />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardTable>
          </Card>
        </div>
      </Container>
    </>
  )
}
