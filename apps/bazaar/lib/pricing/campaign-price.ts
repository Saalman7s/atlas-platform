/**
 * قاعدهٔ «کمپین قیمت جشنواره» — docs/bazaar/features/price-campaigns.md.
 *
 * تخفیف درصدی خالص برای جشنوارهٔ واقعی کافی نیست چون قیمت نهایی باید **رُند و جذاب**
 * باشد، نه هر عددی که ضرب درصد بدهد. جشنوارهٔ افتتاحیهٔ آوین (راستی‌آزمایی‌شده روی هر
 * ۳۳ قلم) این قاعده را دارد:
 *
 *   raw     = basePrice × (100 − percent) ÷ 100
 *   rounded = roundStep > 0 ? round(raw ÷ roundStep) × roundStep : raw
 *   final   = max(0, rounded − charmDelta)
 *
 * 🔴 `Math.round`، نه `Math.floor`. نمونه: ۸۱۰٬۰۰۰ با ۲۰٪ و پلهٔ ۵٬۰۰۰ → raw=۶۴۸٬۰۰۰ →
 * round(۶۴۸٬۰۰۰/۵٬۰۰۰)=۱۳۰ → ۶۵۰٬۰۰۰ → −۱٬۰۰۰ = ۶۴۹٬۰۰۰ (مطابق تبلیغ). با floor
 * می‌شد ۶۴۵٬۰۰۰−۱٬۰۰۰=۶۴۴٬۰۰۰ که با تبلیغ نمی‌خواند.
 *
 * ⚠️ این قاعده جای `compute-sell-price.ts` را نمی‌گیرد — آن قیمت فروش را از **بهای
 * تمام‌شده** می‌سازد (ورودی Product.price). این‌جا یک لایهٔ **بعدی** روی همان
 * Product.price است، برای فروش با تخفیف جشنواره.
 */

export interface CampaignRule {
  /** درصد تخفیف پایه */
  percent: number
  /** واحد گردکردن قیمت پس از تخفیف — ۰ یعنی گرد نکن */
  roundStep: number
  /** مبلغی که پس از گردکردن کم می‌شود تا قیمت «جذاب» شود (مثلاً ۶۵۰٬۰۰۰ ← ۶۴۹٬۰۰۰) — ۰ یعنی خاموش */
  charmDelta: number
}

/** قیمت نهایی جشنواره برای یک قیمت پایه، طبق قاعدهٔ بالا. همیشه Int و غیرمنفی. */
export function computeCampaignPrice(basePrice: number, rule: CampaignRule): number {
  const base = Math.max(0, Math.round(basePrice))
  const percent = Math.max(0, Math.min(100, rule.percent))
  const raw = (base * (100 - percent)) / 100

  const rounded =
    rule.roundStep > 0 && Number.isFinite(rule.roundStep)
      ? Math.round(raw / rule.roundStep) * rule.roundStep
      : raw

  return Math.max(0, Math.round(rounded - rule.charmDelta))
}
