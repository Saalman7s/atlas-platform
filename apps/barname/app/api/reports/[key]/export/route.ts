// Source: `apps/bazaar/app/api/accounting/reports/[key]/export/route.ts:19-23` and its
// response-building tail — `Content-Type`/`Content-Disposition` shape and the `Buffer.from`
// wrap (`buildXlsxBuffer` returns a `Uint8Array`, not a Node `Buffer`, and this version of the
// Next.js types does not accept a bare `Uint8Array<ArrayBufferLike>` as `BodyInit`). Everything
// about *this* app's reports — role gate, `key` vocabulary, the two aggregate queries — is this
// card's own; no `apps/bazaar/lib/accounting/**` import here, none of that module exists for
// this app's schema.
//
// `key` ∈ `monthly` | `settlement`, matching the two page routes under `app/dashboard/reports/`.
// No `@/lib/api-helpers` (etebar-local, does not exist in this app) — errors are plain
// `NextResponse.json({ error }, { status })`, same as `app/api/waybills/route.ts` (card 7).
import { NextRequest, NextResponse } from 'next/server'
import { buildXlsxBuffer, xlsxFilename, type ExportColumn, type ExportTable } from '@atlas/export'
import { resolveReportViewer } from '@/app/dashboard/reports/_lib/report-access'
import { parseReportFilters } from '@/app/dashboard/reports/_lib/report-query'
import { getMonthlyReport } from '@/app/dashboard/reports/_lib/monthly-report'
import { getSettlementReport } from '@/app/dashboard/reports/_lib/settlement-report'
import { formatCurrency } from '@/lib/utils'

const REPORT_KEYS = ['monthly', 'settlement'] as const
type ReportKey = (typeof REPORT_KEYS)[number]

function isReportKey(value: string): value is ReportKey {
  return (REPORT_KEYS as readonly string[]).includes(value)
}

function formatMonthKey(monthKey: string) {
  return monthKey.replace('-', '/').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

async function buildMonthlyTable(carrierId: string, filters: ReturnType<typeof parseReportFilters>): Promise<ExportTable> {
  const rows = await getMonthlyReport(carrierId, filters)
  const columns: ExportColumn[] = [
    { key: 'city', header: 'شهر مقصد', type: 'text', width: 18 },
    { key: 'month', header: 'ماه', type: 'text', width: 10 },
    { key: 'count', header: 'تعداد', type: 'text', width: 10 },
    { key: 'pieces', header: 'تعداد قلم', type: 'text', width: 10 },
    { key: 'amount', header: 'جمع مبلغ', type: 'amount', unit: 'ریال', width: 18 },
    { key: 'delivered', header: 'تحویل‌شده', type: 'text', width: 12 },
    { key: 'shortage', header: 'کسری', type: 'text', width: 10 },
    { key: 'lost', header: 'مفقودی', type: 'text', width: 10 },
  ]
  return {
    title: 'تفکیک ماهانه‌ی شهرها',
    subtitle: ['واحد: ریال'],
    columns,
    rows: rows.map((row) => ({
      city: row.cityName,
      month: formatMonthKey(row.monthKey),
      count: String(row.count),
      pieces: String(row.pieces),
      amount: String(row.amountRials),
      delivered: String(row.delivered),
      shortage: String(row.shortage),
      lost: String(row.lost),
    })),
  }
}

async function buildSettlementTable(carrierId: string, filters: ReturnType<typeof parseReportFilters>): Promise<ExportTable> {
  const report = await getSettlementReport(carrierId, filters)
  const columns: ExportColumn[] = [
    { key: 'city', header: 'شهر نمایندگی', type: 'text', width: 18 },
    { key: 'gross', header: 'ناخالص', type: 'amount', unit: 'ریال', width: 16 },
    { key: 'commission', header: 'کارمزد', type: 'amount', unit: 'ریال', width: 16 },
    { key: 'net', header: 'خالص', type: 'amount', unit: 'ریال', width: 16 },
  ]
  const subtitle = report.rule
    ? [`قاعده: ${report.rule.label} — ${report.rule.percent}٪ + ${formatCurrency(report.rule.fixedAmount)}`]
    : ['هیچ SettlementRule ثبت نشده']
  return {
    title: 'تسویه‌ی نمایندگی',
    // «نمونه» روی هم صفحه و هم شیت اکسل — ا۲: فرمول واقعی هنوز قرارداد نشده.
    watermark: 'نمونه',
    subtitle,
    columns,
    rows: report.rows.map((row) => ({
      city: row.cityName,
      gross: String(row.gross),
      commission: String(row.commission),
      net: String(row.net),
    })),
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const result = await resolveReportViewer()
  if ('denied' in result) {
    return NextResponse.json({ error: result.denied === 401 ? 'دسترسی غیرمجاز' : 'دسترسی ممنوع' }, { status: result.denied })
  }

  const format = req.nextUrl.searchParams.get('format')
  if (format !== 'xlsx') {
    return NextResponse.json({ error: 'فرمت خروجی نامعتبر است — فقط «xlsx» پشتیبانی می‌شود' }, { status: 400 })
  }

  const { key } = await params
  if (!isReportKey(key)) {
    return NextResponse.json({ error: 'گزارشی با این کلید وجود ندارد' }, { status: 404 })
  }

  // `URLSearchParams` has no plain-object index signature `parseReportFilters` can read through
  // — `Object.fromEntries` turns it into the `RawSearchParams` shape the page's own
  // `searchParams` prop already is, so both callers share one parser.
  const filters = parseReportFilters(Object.fromEntries(req.nextUrl.searchParams.entries()))
  const table = key === 'monthly' ? await buildMonthlyTable(result.viewer.carrierId, filters) : await buildSettlementTable(result.viewer.carrierId, filters)

  const buffer = Buffer.from(buildXlsxBuffer(table))
  const filename = xlsxFilename(table)

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    },
  })
}
