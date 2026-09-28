// فاز ۲۴ گام ۳ / کارت ۲۶ — دامنهٔ تنانت گزارش، یک شیء مقداریِ برند‌دار (ت۴۰).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴ قاعدهٔ ۷ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۴۰)
//
// 🔴 ReportScope فقط از resolveReportScope ساخته می‌شود — هیچ dataset/runner در این
// پوشه اجازه ندارد یک `{ organizationId, bookSetId }` دست‌ساز جایش بگذارد. کلید برند
// (REPORT_SCOPE_BRAND) export نمی‌شود، پس بیرون از این فایل نمی‌شود یک آبجکت که واقعاً
// این تایپ را ساختاری برآورده کند نوشت — تنها راه گذرکردن، cast صریح `as unknown as
// ReportScope` است که در کد تولیدی هرگز نباید دیده شود (فیکسچر تست‌ها این کار را با
// نام و کامنت صریح می‌کنند، نه این فایل).
//
// این فایل تنها جایی در apps/bazaar/lib/accounting/report/** است که به session/کوکی
// (api-helpers) دست می‌زند — هر جای دیگر این پوشه فقط از scopeWhere می‌خواند.
import type { ApiUser } from '@/lib/api-helpers'
import { requireBookSetId, requireOrgId } from '@/lib/api-helpers'
import { db } from '@/lib/db'

const REPORT_SCOPE_BRAND = Symbol('ReportScope')

export interface ReportScope {
  readonly organizationId: string
  readonly bookSetId: string
  /** برای سربرگ/فوتر گزارش (ت۳۹) — scopeWhere هرگز این را برنمی‌گرداند. */
  readonly bookLabel: string
  readonly [REPORT_SCOPE_BRAND]: true
}

/**
 * دامنهٔ سازمان/دفتر فعال کاربر جاری. `null` یعنی کاربر هنوز دفتر فعالی ندارد —
 * تصمیم «پس گزارش قابل اجرا نیست» با فراخوان (کارت ۲۷) است، نه اینجا.
 */
export async function resolveReportScope(user: ApiUser): Promise<ReportScope | null> {
  const organizationId = await requireOrgId(user)
  if (!organizationId) return null

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return null

  const bookSet = await db.bookSet.findUnique({
    where: { id: bookSetId },
    select: { name: true },
  })
  if (!bookSet) return null

  return {
    organizationId,
    bookSetId,
    bookLabel: bookSet.name,
    [REPORT_SCOPE_BRAND]: true,
  } as ReportScope
}

/**
 * ت۴۰: هر کوئری db.journalLine.* در این پوشه این را اولین چیزی که در where می‌گذارد
 * spread می‌کند. هیچ dataset ای مستقیماً organizationId/bookSetId قبول نمی‌کند.
 */
export function scopeWhere(scope: ReportScope): { organizationId: string; bookSetId: string } {
  return { organizationId: scope.organizationId, bookSetId: scope.bookSetId }
}
