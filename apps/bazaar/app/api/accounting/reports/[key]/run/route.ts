// فاز ۲۴ گام ۳ / کارت ۲۷ — API موتور گزارش: اجرای یک گزارش (POST) (ت۴۰، ت۱۸، ت۴۵).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · بخش ۴ قاعدهٔ ۷ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴، ت۳۵، ت۳۹، ت۴۰، ت۴۵)
//
// Source: apps/bazaar/app/api/journal-entries/route.ts خطوط ۳۱–۹۵ (شکل route) و خط
// ۱۲۶ (zod + پیام فارسی + ۴۲۲ روی خطای پارس).
//
// 🔴 «مهم» کارت ۲۷ — ت۴۰/رول ۷: organizationId/bookSetId **همیشه** از سشن می‌آیند
// (resolveReportScope)، هرگز از بدنهٔ درخواست خوانده نمی‌شوند. shared.ts هم این دو را
// در اسکیمای پارامتر نمی‌بیند، پس حتی اگر کاربر آن‌ها را در بدنه بفرستد، zod به‌طور
// پیش‌فرض هر کلید ناشناخته را strip می‌کند — رد ۵ جدول پذیرش دقیقاً همین را اثبات می‌کند.
import { NextRequest, NextResponse } from 'next/server'

import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ensureSystemReportDefinitions } from '@/lib/accounting/report/catalogue/registry'
import { resolveReportScope } from '@/lib/accounting/report/scope'
import { ReportParamsError, runReport } from '@/lib/accounting/report/runner'
import type {
  ReportColumnSpec,
  ReportDefinitionShape,
  ReportGroupingSpec,
  ReportParameterSpec,
  ReportSortSpec,
} from '@/lib/accounting/report/types'
import { parseReportParams } from '../../shared'

/**
 * ت۳۴ (outcome کارت ۲۶): یک ردیف DB به `ReportDefinitionShape` تبدیل می‌شود — فقط
 * `parameters`/`columns`/`grouping`/`sort` مستقیم کپی می‌شوند، بدون هیچ قرارداد
 * باز-کردن اختصاصی (هیچ «columnSets» جداگانه‌ای وجود ندارد). `maxRows` روی این جدول
 * ستونی ندارد — نبودنش یعنی runner.ts از DEFAULT_MAX_ROWS استفاده می‌کند، که سقفی
 * سخاوتمندتر از maxRows اختصاصی کاتالوگ کدی (۲۰۰۰) است، نه یک باگ.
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

export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const scope = await resolveReportScope(user)
  if (!scope) return jsonError('این سازمان هنوز هیچ دفتری ندارد — ابتدا یک دفتر بسازید', 409)

  const { key } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }
  // بدنه فقط منبع پارامتر گزارش است — نه سازمان/دفتر (بالا از سشن آمده‌اند). هر کلید
  // شیء‌مانند غیر آن، shared.ts هنگام zod parse کنار می‌گذارد.
  const rawInput: Record<string, unknown> = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {}

  // ت۳۴: idempotent — همان upsert-on-read که GET می‌کند، این‌جا هم لازم است تا اجرای
  // مستقیم یک کلید سیستمی روی سازمانی که هنوز هیچ GET نزده هم کار کند.
  await ensureSystemReportDefinitions(scope)

  const definitionRow = await db.reportDefinition.findUnique({
    where: { organizationId_key: { organizationId: scope.organizationId, key } },
  })
  if (!definitionRow) return jsonError('گزارشی با این کلید وجود ندارد', 404)

  const definition = toDefinitionShape(definitionRow)

  const parsed = parseReportParams(definition, rawInput)
  if (!parsed.success) return jsonError(parsed.message, 422)

  try {
    const result = await runReport(scope, definition, parsed.data)
    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof ReportParamsError) return jsonError(err.message, 422)
    throw err
  }
}
