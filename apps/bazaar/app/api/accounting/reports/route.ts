// فاز ۲۴ گام ۳ / کارت ۲۷ — API موتور گزارش: فهرست تعریف‌ها (GET) (ت۴۰، ت۴۵).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴، ت۳۵، ت۴۰، ت۴۵)
//
// Source: apps/bazaar/app/api/journal-entries/route.ts خطوط ۳۱–۹۵ (GET) — الگوی
// requireSession → requireAdmin → requireOrgId → getBookSetFilter → پاسخ فارسی. این‌جا
// «getBookSetFilter» با `resolveReportScope` جایگزین شده چون کارت ۲۶ (outcome) صریح
// می‌گوید: ReportScope با Symbol برند شده و فقط resolveReportScope آن را می‌سازد —
// دامنهٔ گزارش نمی‌تواند دست‌ساز شود.
//
// 🔴 ت۴۵: این مسیر زیر `/api/accounting/reports/**` است، نه `/api/reports/**`
// (آن یکی فاز ۹ — خلاصهٔ فروش POS — است و این گام دست به آن نمی‌زند).
import { NextResponse } from 'next/server'

import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ensureSystemReportDefinitions } from '@/lib/accounting/report/catalogue/registry'
import { resolveReportScope } from '@/lib/accounting/report/scope'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // ت۴۰: دامنه فقط از resolveReportScope. اگر سازمان هنوز دفتر فعالی ندارد (آتیلیس —
  // یک مورد واقعی، نه استثنا)، فهرست خالی برمی‌گردد، نه ۵۰۰ — الگوی «بازگشت زودهنگام
  // دفتر خالی» کارت ۱۵ (route.ts:43).
  const scope = await resolveReportScope(user)
  if (!scope) {
    return NextResponse.json({ success: true, data: { items: [] } })
  }

  // ت۳۴: کاتالوگ سیستمی روی اولین خواندن هر سازمان upsert می‌شود — idempotent روی
  // (organizationId, key)، پس دو GET پیاپی همچنان یک ردیف تولید می‌کند.
  await ensureSystemReportDefinitions(scope)

  const items = await db.reportDefinition.findMany({
    where: { organizationId: scope.organizationId },
    orderBy: [{ isSystem: 'desc' }, { title: 'asc' }],
    select: {
      id: true,
      key: true,
      title: true,
      description: true,
      isSystem: true,
      parameters: true,
      columns: true,
    },
  })

  return NextResponse.json({ success: true, data: { items } })
}
