// Source: `apps/etebar/app/dashboard/reports/financial/page.tsx` (`StatCard` shape). ا۲/ت۱۰: the
// settlement formula is a contract gap — this page and its xlsx both carry the «نمونه» label so
// it never reads as a signed-off number.
import { Suspense } from 'react'
import Link from 'next/link'
import {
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
import { getSettlementReport } from '../_lib/settlement-report'
import { ReportFilters } from '../_components/report-filters'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n)
}

interface PageProps {
  searchParams: Promise<RawSearchParams>
}

export default async function SettlementReportPage({ searchParams }: PageProps) {
  const viewer = await requireReportViewer()
  const raw = await searchParams
  const filters = parseReportFilters(raw)
  const search = (Array.isArray(raw.search) ? raw.search[0] : raw.search)?.trim() ?? ''

  const [report, cities] = await Promise.all([
    getSettlementReport(viewer.carrierId, filters),
    db.city.findMany({ where: scoped(viewer.carrierId), orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ])
  const rows = report.rows.filter((row) => matchesCityName(search, row.cityName))

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>
              تسویه‌ی نمایندگی{' '}
              <span className="text-xs font-medium text-warning bg-warning/10 rounded-md px-2 py-1 align-middle">نمونه</span>
            </ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              جمع ناخالص، کارمزد و خالص هر شهر — فرمول واقعی هنوز قرارداد نشده (ا۲)؛ این یک نمونه‌ی محاسباتی است، نه عدد تسویه‌ی نهایی
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <a href={`/api/reports/settlement/export?${exportQueryString(filters)}`}>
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

          {!report.rule ? (
            <EmptyState
              title="قاعده‌ی تسویه ثبت نشده"
              description="برای این ناوگان هنوز ردیف SettlementRule ساخته نشده — ابتدا داده‌ی نمونه (seed) را اجرا کنید"
              illustration="18"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">قاعده‌ی فعال</p>
                    <p className="text-sm font-medium text-mono">
                      {report.rule.label} — {formatNum(report.rule.percent)}٪ + {formatCurrency(report.rule.fixedAmount)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">جمع ناخالص همه‌ی شهرها</p>
                    <p className="text-xl font-semibold text-mono">{formatCurrency(rows.reduce((s, r) => s + r.gross, 0))}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">جمع خالص همه‌ی شهرها</p>
                    <p className="text-xl font-semibold text-mono">{formatCurrency(rows.reduce((s, r) => s + r.net, 0))}</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                {/* overflow-x-auto (BRB-M7): جدول ساده در موبایل اسکرول افقی خودش را می‌گیرد، نه کل صفحه */}
                <CardTable className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-xs">
                        <th className="px-5 py-3 text-start font-medium">شهر نمایندگی</th>
                        <th className="px-5 py-3 text-end font-medium">ناخالص</th>
                        <th className="px-5 py-3 text-end font-medium">کارمزد</th>
                        <th className="px-5 py-3 text-end font-medium">خالص</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rows.map((row) => (
                        <tr key={row.cityId} className="hover:bg-muted/30 transition-colors">
                          <td className="px-5 py-3 font-medium">{row.cityName}</td>
                          <td className="px-5 py-3 text-end">{formatCurrency(row.gross)}</td>
                          <td className="px-5 py-3 text-end text-muted-foreground">{formatCurrency(row.commission)}</td>
                          <td className="px-5 py-3 text-end font-medium">{formatCurrency(row.net)}</td>
                        </tr>
                      ))}
                      {rows.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-4">
                            <EmptyState title="داده‌ای یافت نشد" description="در بازه و شهر انتخاب‌شده هیچ بارنامه‌ای ثبت نشده" illustration="18" />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </CardTable>
              </Card>
            </>
          )}
        </div>
      </Container>
    </>
  )
}
