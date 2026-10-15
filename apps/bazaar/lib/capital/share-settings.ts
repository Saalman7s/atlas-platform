// فاز ۱۷ گام ۵ — اعتبارسنجی تنظیمات تقسیم سود.
// spec: docs/bazaar/features/purchasing-costing-and-investors.md §۳-۴ (کامنت اعتبارسنجی مدل)
// pack: docs/bazaar/tasks/phase-17/PACK.md
//
// این ماژول خالص است: هیچ `db`. قاعده در خودِ schema.prisma (کامنت ⚠️ کنار
// ProfitShareSetting) نوشته شده و با CHECK قابل بیان نیست چون بین چند ردیف جدول
// Stakeholder پخش است — همین‌جا، در کد، سنجیده می‌شود.

/** ستون لازم از Stakeholder برای این اعتبارسنجی. */
export interface PartnerShareForValidation {
  managementSharePercent: number
}

/**
 * قاعده: Σ managementSharePercent شرکای **فعال** + capitalSharePercent === ۱۰۰.
 *
 * برمی‌گرداند پیام خطای فارسی یا `null` (یعنی معتبر است).
 *
 * ⚠️ featureCapital این‌جا دخیل نیست — آن تصمیم (نبودِ ذی‌نفع فعال وقتی فلگ روشن/خاموش
 * است) به `splitPeriodProfit` (profit-split.ts) تعلق دارد، نه به اعتبارسنجی درصدها؛
 * این دو تصمیم مستقل‌اند: یک سازمان می‌تواند featureCapital روشن داشته باشد ولی درصدهایش
 * هنوز غلط چیده شده باشد، یا برعکس.
 */
export function validateProfitShares(
  activePartners: PartnerShareForValidation[],
  capitalSharePercent: number,
): string | null {
  const managementTotal = activePartners.reduce((sum, p) => sum + p.managementSharePercent, 0)
  const total = managementTotal + capitalSharePercent
  if (total === 100) return null

  // اعداد فارسی در پیام خطا — همان الگوی toLocaleString('fa-IR') که باقی lib/ استفاده می‌کند
  // (مثلاً lib/production/build-inputs.ts)، نه رقم لاتین.
  const fa = (n: number) => n.toLocaleString('fa-IR')
  return (
    `مجموع سهم مدیریت شرکای فعال (${fa(managementTotal)}٪) و سهم سرمایه (${fa(capitalSharePercent)}٪) ` +
    `باید ۱۰۰٪ باشد، نه ${fa(total)}٪.`
  )
}
