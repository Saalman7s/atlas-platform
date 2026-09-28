// فاز ۲۴ گام ۳ / کارت ۳۳ — وضعیت پیش‌نویس/نهایی روی ReportDefinition (ت۵۳).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ (دستهٔ گزارش‌های شخصی) ·
// docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۵۳، ت۳۴، ت۳۶)
//
// این تنها محل تعریف این دو رشتهٔ فارسی است — کارت‌های ۲۷، ۲۸، ۲۹ و ۳۲ برچسب را از
// همین‌جا می‌خوانند و هیچ‌کدام آن را دوباره تایپ نمی‌کند.
//
// ⚠️ isShared جایگزین نمی‌شود: status یعنی «تمام شده یا نه»، isShared یعنی «چه کسی
// می‌بیند» — دو محور عمود بر هم. عمداً فقط دو مقدار است، نه چهارتای JournalEntryStatus؛
// یک سند حسابداری زنجیرهٔ تأیید دارد (ت۲۹)، یک گزارش ذخیره‌شده یا هنوز کامل نشده یا
// تمام شده.
import type { $Enums } from '@prisma/bazaar-client'

export type ReportDefinitionStatus = $Enums.ReportDefinitionStatus

export const REPORT_DEFINITION_STATUS_LABELS: Record<ReportDefinitionStatus, string> = {
  DRAFT: 'پیش‌نویس',
  FINAL: 'نهایی',
}
