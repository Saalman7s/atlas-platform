// فاز ۲۴ گام ۳ / کارت ۲۹ — مسیر خروجی اکسل گزارش: یک مسیر برای همهٔ گزارش‌ها (ت۳۳، ت۴۳).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md
// (ت۳۱، ت۳۳، ت۳۹، ت۴۰، ت۴۳، ت۴۵، ت۴۷، ت۵۰، ت۵۲، ت۵۳، ت۵۴) و STEP-2-PACK.md (ت۱۸، ت۳۱)
//
// Source: guard chain + toDefinitionShape از
//   apps/bazaar/app/api/accounting/reports/[key]/run/route.ts (کارت ۲۷) — کپی، نه
//   import، چون آن فایل toDefinitionShape را export نمی‌کند و مسیر کارت ۲۷ ملک این
//   کارت نیست.
// Source: reportParamsFromSearchParams/parseReportParams از
//   apps/bazaar/app/api/accounting/reports/shared.ts — این‌ها import می‌شوند، یک
//   parseReportParams دوم اینجا نوشته نمی‌شود.
// Source: شکل پاسخ ضمیمهٔ اکسل (Content-Type/Content-Disposition) از
//   apps/etebar/app/api/shares/export/cooperative-chamber/route.ts:141-149 — فقط
//   ساخت پاسخ کپی شده، نه رویکردش: آن مسیر مستقیم `xlsx` را import می‌کند (تکرار سه‌گانه‌ای
//   که ت۳۳ برایش وجود دارد)؛ اینجا همه از `@atlas/export` می‌آید. نام فایلش هم
//   `new Date().toISOString().slice(0,10)` دارد که کپی نشده — آن آفست +۰۳:۳۰ تهران
//   همان باگی است که در ۱abb60ae یک‌بار در این فاز اصلاح شد (اینجا هم آن تابع فراخوان
//   نمی‌شود؛ `xlsxFilename` از @atlas/export می‌آید و ملک کارت ۲۴ است، نه اینجا).
import { NextRequest, NextResponse } from 'next/server'

import { buildXlsxBuffer, xlsxFilename, type ExportColumn, type ExportTable } from '@atlas/export'

import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ensureSystemReportDefinitions } from '@/lib/accounting/report/catalogue/registry'
import { REPORT_DEFINITION_STATUS_LABELS } from '@/lib/accounting/report-status'
import { resolveReportScope } from '@/lib/accounting/report/scope'
import { ReportParamsError, runReport } from '@/lib/accounting/report/runner'
import type {
  ReportColumnSpec,
  ReportDefinitionShape,
  ReportGroup,
  ReportGroupingSpec,
  ReportParameterSpec,
  ReportResult,
  ReportSortSpec,
} from '@/lib/accounting/report/types'
import { parseReportParams, reportParamsFromSearchParams } from '../../shared'

/**
 * همان تبدیل ردیف DB → `ReportDefinitionShape` کارت ۲۷ (`toDefinitionShape` در
 * run/route.ts) — کپی‌شده چون آنجا export نیست و آن فایل ملک این کارت نیست. نگه‌داشتن
 * دو نسخه به شکلی از drift می‌انجامد؛ اگر روزی جدا شد، محل درستش یک export از خودِ
 * run/route.ts است، نه یک ماژول سوم که هیچ‌کدام این دو کارت مالکش نیست.
 */
function toDefinitionShape(row: {
  key: string
  title: string
  description: string | null
  dataset: string
  parameters: unknown
  columns: unknown
  grouping: unknown
  sort: unknown
}): ReportDefinitionShape {
  return {
    key: row.key,
    title: row.title,
    description: row.description,
    dataset: row.dataset,
    parameters: row.parameters as ReportParameterSpec[],
    columns: row.columns as ReportColumnSpec[],
    grouping: (row.grouping ?? null) as ReportGroupingSpec | null,
    sort: (row.sort ?? null) as ReportSortSpec | null,
  }
}

/** کلید ستون پیشرو در حالت گروه‌بندی‌شده — نامی که با هیچ کلید ستون واقعی گزارش برخورد نکند. */
const GROUP_COLUMN_KEY = '__group'

/**
 * برچسب یک گروه برای ستون پیشرو (ت۵۲) — چون `ReportGroupingSpec` فقط `key` (نام
 * فیلد گروه‌بندی، مثل accountId) را دارد و برچسب فارسی نمی‌سازد، برچسب از خودِ
 * `group.header` (مقادیر آمادهٔ نمایشی که سربرگ صفحه/چاپ از آن می‌ساخت) گرفته می‌شود —
 * دقیقاً همان دادهٔ نمایشی، فقط به‌جای یک ردیف سربرگ جدا، تکرارشده در ستون اول هر
 * ردیف جزء. اگر header نبود (نباید پیش بیاید وقتی key واقعی است)، خودِ key خام برمی‌گردد
 * تا هیچ ردیفی بی‌برچسب نماند.
 */
function groupLabel(group: ReportGroup): string {
  if (group.header) {
    const parts = Object.values(group.header).filter((value): value is string => typeof value === 'string' && value.length > 0)
    if (parts.length > 0) return parts.join(' — ')
  }
  return group.key ?? ''
}

/**
 * `ReportResult` → `ExportTable` (build گام ۴، ت۵۲، ت۵۰، ت۳۱/ت۳۹، ت۵۳/ت۵۴).
 *
 * 🔴 ت۵۲: گروه‌های واقعی (key غیر null) به ردیف جزء تخت با یک ستون «گروه» پیشرو تبدیل
 * می‌شوند؛ ردیف سربرگ (`group.header`) و جمع‌میانی (`group.subtotal`) هرگز ردیف اکسل
 * نمی‌شوند — دقیقاً چیزی که کارت می‌خواهد، چون یک جمع‌میانی در همان ستون ردیف‌های جزء
 * یعنی دوبار شمردن به‌محض select کردن ستون. برای تراز آزمایشی (یک گروه، key: null) این
 * تابع no-op است: بدون ستون گروه، ردیف‌ها مستقیم.
 */
function reportResultToExportTable(definition: ReportDefinitionShape, result: ReportResult, watermark: string | undefined): ExportTable {
  const isGrouped = result.groups.some((group) => group.key !== null)

  const baseColumns: ExportColumn[] = result.columns.map((column) => {
    // ت۴۳: amount و runningBalance هر دو مبلغ ریالی‌اند — هر دو باید سلول عددی واقعی
    // بگیرند، نه فقط amount؛ runningBalance امروز در هیچ تعریفی استفاده نمی‌شود (دفتر
    // کل کارت ۳۲ اولین مصرف‌کننده خواهد بود) ولی وقتی شد نباید یک رشتهٔ نمایشی باشد.
    const isAmountLike = column.type === 'amount' || column.type === 'runningBalance'
    return {
      key: column.key,
      header: column.header,
      type: isAmountLike ? 'amount' : column.type === 'code' ? 'code' : 'text',
      // ت۳۱: هر ستون مبلغی واحدش را حمل می‌کند — حتی اگر یک تعریف آینده unit را جا
      // بیندازد، اینجا با «ریال» پر می‌شود، نه undefined.
      unit: isAmountLike ? (column.unit ?? 'ریال') : undefined,
    }
  })

  const columns: ExportColumn[] = isGrouped ? [{ key: GROUP_COLUMN_KEY, header: 'گروه', type: 'text' }, ...baseColumns] : baseColumns

  const rows: Record<string, string | null>[] = []
  for (const group of result.groups) {
    if (!isGrouped) {
      for (const row of group.rows) rows.push({ ...row.values })
      continue
    }
    const label = groupLabel(group)
    for (const row of group.rows) rows.push({ [GROUP_COLUMN_KEY]: label, ...row.values })
  }

  // ت۳۹/ت۳۱: هر خط meta روی شیت می‌آید — واحد، دفتر، بازهٔ جلالی، سطح، ستون‌ها، مبنای
  // وضعیت. meta.unit از قبل «واحد: ریال» است (runner.ts) پس «ریال» همیشه در subtitle حاضر است.
  const subtitle: string[] = [
    result.meta.unit,
    `دفتر: ${result.meta.book}`,
    `بازه: ${result.meta.dateRange}`,
    `سطح: ${result.meta.level}`,
    `ستون‌ها: ${result.meta.columnSet}`,
    `مبنای وضعیت: ${result.meta.statuses}`,
  ]
  // ت۵۰: اگر dataset به سقف رسیده و برش خورده، این‌جا — جایی که از قلم انداختنش
  // ناممکن است — نوشته می‌شود.
  if (result.meta.truncated) {
    subtitle.push(
      `⚠️ این گزارش بیش از ${result.meta.rowCount.toLocaleString('fa-IR')} ردیف داشت و به سقف رسید — همهٔ ردیف‌ها در این فایل نیستند`,
    )
  }

  return {
    title: definition.title,
    subtitle,
    watermark,
    columns,
    rows,
    footer: result.footer,
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // format پیش از هر دسترسی db بررسی می‌شود — یک ورودی نامعتبر نباید هزینهٔ یک کوئری
  // را داشته باشد. فقط xlsx در این گام پیاده‌سازی شده — pdf مسیر چاپ مرورگر کارت ۲۸
  // است (ت۳۳)، نه اینجا.
  const format = req.nextUrl.searchParams.get('format')
  if (format !== 'xlsx') {
    return jsonError('فرمت خروجی نامعتبر است — فقط «xlsx» پشتیبانی می‌شود', 400)
  }

  // 🔴 ت۴۰/رول ۷: scope فقط از resolveReportScope (سشن) می‌آید — هیچ‌جای این فایل
  // organizationId/bookSetId را از query string نمی‌خواند. اگر کاربر آن‌ها را در URL
  // تزریق کند، حتی به reportParamsFromSearchParams هم نمی‌رسند چون آن تابع فقط کلیدهای
  // اعلام‌شده در definition.parameters را می‌خواند.
  const scope = await resolveReportScope(user)
  if (!scope) return jsonError('این سازمان هنوز هیچ دفتری ندارد — ابتدا یک دفتر بسازید', 409)

  const { key } = await params

  // ت۳۴: idempotent — همان upsert-on-read که GET فهرست و POST اجرا می‌کنند.
  await ensureSystemReportDefinitions(scope)

  const definitionRow = await db.reportDefinition.findUnique({
    where: { organizationId_key: { organizationId: scope.organizationId, key } },
  })
  if (!definitionRow) return jsonError('گزارشی با این کلید وجود ندارد', 404)

  const definition = toDefinitionShape(definitionRow)

  const rawInput = reportParamsFromSearchParams(definition, req.nextUrl.searchParams)
  const parsed = parseReportParams(definition, rawInput)
  if (!parsed.success) return jsonError(parsed.message, 422)

  let result: ReportResult
  try {
    // 🔴 یک اجراکننده، نه دو — همان runReport که مسیر run/route.ts (کارت ۲۷) صدا
    // می‌زند. هیچ کوئری جدیدی در این فایل نوشته نمی‌شود؛ اگر عدد خروجی می‌توانست با
    // عدد روی صفحه فرق کند، خروجی یک سند امضاشده‌ای بود که با خودِ سیستم مغایرت دارد.
    result = await runReport(scope, definition, parsed.data)
  } catch (err) {
    if (err instanceof ReportParamsError) return jsonError(err.message, 422)
    throw err
  }

  // ت۵۳/ت۵۴: پیش‌نویس بودن یک وضعیت حسابداری نیست — این فایل آن را به یک رشتهٔ فارسیِ
  // مبهم برای @atlas/export ترجمه می‌کند (که خودش معنای «پیش‌نویس» را نمی‌داند، ت۳۳).
  // FINAL یعنی بدون نشان.
  const watermark = definitionRow.status === 'DRAFT' ? REPORT_DEFINITION_STATUS_LABELS.DRAFT : undefined

  const table = reportResultToExportTable(definition, result, watermark)
  // buildXlsxBuffer یک Uint8Array خام برمی‌گرداند (نه Buffer)؛ NextResponse's BodyInit
  // در این نسخهٔ تایپ‌ها Uint8Array<ArrayBufferLike> را نمی‌پذیرد — Buffer.from یک Node
  // Buffer واقعی می‌سازد (زیرکلاس Uint8Array) که هم BodyInit را برآورده می‌کند و هم
  // دقیقاً همان بایت‌ها را بدون کپی معنایی حمل می‌کند.
  const buffer = Buffer.from(buildXlsxBuffer(table))
  const filename = xlsxFilename(table)

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      // نام فایل فارسی است — filename* با UTF-8 درست رمزگذاری می‌شود؛ filename ساده
      // هم برای کلاینت‌های قدیمی‌تر که RFC 5987 را نمی‌فهمند نگه داشته شده.
      'Content-Disposition': `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    },
  })
}
