// قاعده‌های خالص کلید «سامانه اعتبار» — بی `db`، بی `next`، فقط برای vitest.
// منبع: docs/etebar/tasks/credit-module-toggle/PACK.md §۲ بند ۲ و §۴.
// هیچ کارت دیگری شرط نقش را دوباره، درجا بنویسد (grep در کارت ۰۰ همین را می‌سنجد).

/**
 * آیا سامانه اعتبار برای این نقش قفل است؟
 * روشن ⇒ هیچ نقشی قفل نیست. خاموش ⇒ فقط `SUPER_ADMIN` باز است (پاسخ سعید، ۱۴۰۵/۰۸/۰۹).
 */
export function isCreditLockedFor(role: string, enabled: boolean): boolean {
  return enabled ? false : role !== 'SUPER_ADMIN'
}

export type LandingCreditAction = 'REQUEST' | 'FOLLOW_UP' | 'PURCHASE' | 'INSTALLMENTS'

export interface LandingCreditActionInput {
  /** آخرین `CreditRequest` ی فرد وضعیت `APPROVED` دارد */
  latestApprovedExists: boolean
  /** `getCreditSummary(personnelId).availableCredit` — بی تبدیل، بی گردکردن اضافه */
  availableCredit: number
  /** فرد یک `CreditRequest` با وضعیت `PENDING`/`FINANCIAL_REVIEW` دارد که هنوز `APPROVED` نشده */
  hasOpenRequest: boolean
}

/**
 * وضعیت اعتبار فرد برای دکمهٔ سوم هیرو — ترتیب ارزیابی دقیقاً جدول `PACK.md` §۴ (۱ تا ۴).
 */
export function landingCreditAction(input: LandingCreditActionInput): LandingCreditAction {
  const { latestApprovedExists, availableCredit, hasOpenRequest } = input
  if (latestApprovedExists) {
    return availableCredit > 0 ? 'PURCHASE' : 'INSTALLMENTS'
  }
  if (hasOpenRequest) return 'FOLLOW_UP'
  return 'REQUEST'
}
