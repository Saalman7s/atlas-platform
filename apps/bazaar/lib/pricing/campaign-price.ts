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
import { parsePath } from '@/lib/categories/path'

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

/**
 * آیا یک کمپین با آرایهٔ categoryIds داده‌شده، کالایی با مسیرِ path‌داده‌شده را پوشش می‌دهد؟
 * کارت ۱۶ — Q16=الف:
 *   • لیست خالی → همهٔ کالاها (کمپین سراسری)
 *   • لیست غیرخالی → اگر هر یک از idها در زنجیرهٔ path کالا باشد → پوشش دارد
 *     (کمپین روی دستهٔ والد، زیرشاخه را هم می‌گیرد — Q2=الف)
 *
 * 🔴 path باید مسیر ماتریالیزه باشد (`/idA/idB/.../idSelf/`) — از `lib/categories/path.ts`.
 */
export function campaignCoversCategory(campaignCategoryIds: string[], productCategoryPath: string): boolean {
  if (campaignCategoryIds.length === 0) return true
  const pathIds = parsePath(productCategoryPath)
  return campaignCategoryIds.some((id) => pathIds.includes(id))
}

/**
 * عمق تطابق کمپین برای مقایسهٔ تخصص (tie-break در pickMatchingCampaign):
 *
 *   قاعدهٔ مقایسه (سه شاخه):
 *   ① categoryIds خالی (کمپین سراسری) → ‑۱ (کمترین تخصص، شکست به هر غیرخالی)
 *   ② دو کمپین غیرخالی → ماکزیمم جایگاه (index ۰=ریشه) هر id تطابق‌یافته در path؛
 *      ایندکس بالاتر (نزدیک‌تر به کالا) = تخصص بیشتر → برنده
 *   ③ تساوی دقیق عمق → تازه‌ترین (createdAt) برنده است
 *
 * پیش‌شرط: campaignCoversCategory باید قبل از این تابع true داده باشد؛ وگرنه ممکن است
 * ‑Infinity برگردد (هیچ id از campaignCategoryIds در path نیست).
 */
export function campaignMatchDepth(campaignCategoryIds: string[], productCategoryPath: string): number {
  if (campaignCategoryIds.length === 0) return -1
  const pathIds = parsePath(productCategoryPath)
  let maxDepth = -Infinity as number
  for (const id of campaignCategoryIds) {
    const idx = pathIds.indexOf(id)
    if (idx > maxDepth) maxDepth = idx
  }
  return maxDepth
}
