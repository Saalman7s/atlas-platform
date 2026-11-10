/**
 * اولویت تخفیف یک قلم — docs/bazaar/features/price-campaigns.md.
 *
 * تا پیش از کمپین، تنها منبع تخفیف `resolveItemDiscountPercent` (این‌که تخفیف محصول اگر
 * تنظیم شده، وگرنه تخفیف دسته) بود. با آمدن کمپین قیمت جشنواره سه منبع می‌شود؛ ترتیب:
 *
 *   کمپین فعال (اگر دامنه‌اش این دسته را می‌گیرد) > تخفیف محصول > تخفیف دسته
 *
 * ⚠️ بدون هیچ کمپین فعالی، این تابع دقیقاً همان عدد `resolveItemDiscountPercent` را
 * برمی‌گرداند — رفتار تعاونی (Category.discountPercent=۲۰ روی لوازم‌التحریر) دست‌نخورده
 * می‌ماند (تست قفل‌کننده در resolve-effective-discount.test.ts).
 *
 * ⚠️ درصد مؤثر منبع «کمپین» می‌تواند اعشاری باشد (نه یک عدد صحیح که کاربر تایپ کرده،
 * بلکه نسبت دقیق discountPerUnit/unitPrice). دلیل: `computeCampaignPrice` قیمت نهایی را
 * از round+charm می‌سازد، نه از یک درصد ساده — پس تنها راه که خط لولهٔ موجود
 * (computeCategoryDiscount در compute-sponsor-split.ts، هم سمت کلاینت پیش‌نمایش سبد و
 * هم سمت سرور ثبت فاکتور) عدد یکسان بدهد، برگرداندن همان نسبتِ دقیق است — نه گرد کردنش.
 * ریاضیِ این معادله (discountPerUnit/unitPrice)×lineTotal همیشه به عدد صحیح
 * discountPerUnit×qty می‌رسد، پس خطای اعشاری در این بازهٔ اعداد (ریال، تا میلیاردها)
 * هرگز روی round() اثر نمی‌گذارد.
 */
import { computeCampaignPrice, type CampaignRule } from './campaign-price'
import { resolveItemDiscountPercent } from './compute-sponsor-split'

export interface CampaignForMatching extends CampaignRule {
  id: string
  title: string
  startsAt: Date | string
  endsAt: Date | string | null
  isActive: boolean
  categoryIds: string[]
  createdAt: Date | string
}

export type DiscountSource = 'CAMPAIGN' | 'PRODUCT' | 'CATEGORY' | 'NONE'

export interface EffectiveDiscount {
  source: DiscountSource
  /** درصد مؤثر — ورودی computeCategoryDiscount؛ فقط برای منبع CAMPAIGN می‌تواند اعشاری باشد */
  effectivePercent: number
  campaignId: string | null
  campaignTitle: string | null
  /** برچسب فارسی برای نمایش/اسنپ‌شات (InvoiceItem.discountLabel) — null یعنی بدون تخفیف */
  label: string | null
}

export interface EffectiveDiscountInput {
  productPrice: number | null
  productDiscountPercent: number | null
  categoryId: string
  /**
   * فاز ۲۷ کارت ۰۶: از این پس «تخفیف دستهٔ خودِ کالا» نیست، بلکه عدد ازپیش‌ادغام‌شدهٔ
   * زنجیره — کالا → نزدیک‌ترین نیای دسته که مقدار دارد → سازمان (صفر اگر هیچ‌کدام)،
   * از `resolveInheritedCategorySettings` (`lib/pricing/resolve-pricing.server.ts`).
   * این فایل خالص است و خودش زنجیره را نمی‌خواند؛ فقط همان قاعدهٔ «کالا `??` دسته»ی
   * امروز را روی هرچه فراخوان بدهد اجرا می‌کند — پس بدون تغییر امضا یا کد، اولویت
   * «محصول ?? دسته» بالا به‌صورت شفاف «محصول → زنجیره → سازمان» می‌شود، چون مقدار
   * ورودی خودش دیگر از زنجیره می‌آید، نه از یک ردیف دسته.
   */
  categoryDiscountPercent: number
  /** کمپین‌های همین سازمان — فیلترنشده؛ isActive/startsAt/endsAt این‌جا بررسی می‌شود */
  campaigns: CampaignForMatching[]
  /** «الان» — همیشه سمت سرور، نه کلاینت (کمپین منقضی نباید با ساعت دستکاری‌شدهٔ کلاینت فعال بماند) */
  now?: Date
}

function isCampaignActiveNow(c: CampaignForMatching, now: Date): boolean {
  if (!c.isActive) return false
  if (new Date(c.startsAt) > now) return false
  if (c.endsAt != null && new Date(c.endsAt) < now) return false
  return true
}

/**
 * کمپین مطابق برای یک دسته، از میان کمپین‌های فعال. بیش از یک کمپین هم‌زمان فعال یک
 * استثناست نه حالت عادی؛ قاعدهٔ قطعی برای آن حالت نادر: کمپین محدود به دسته (دامنهٔ
 * مشخص‌تر) بر کمپین عمومی (categoryIds خالی) برتری دارد، و در تساوی، تازه‌ترین
 * (createdAt) برنده است — تا نتیجه هرگز به ترتیب صدازنی وابسته نباشد.
 */
export function pickMatchingCampaign(
  campaigns: CampaignForMatching[],
  categoryId: string,
  now: Date = new Date(),
): CampaignForMatching | null {
  const matching = campaigns.filter((c) => {
    if (!isCampaignActiveNow(c, now)) return false
    return c.categoryIds.length === 0 || c.categoryIds.includes(categoryId)
  })
  if (matching.length === 0) return null

  return matching.reduce((best, candidate) => {
    const bestScoped = best.categoryIds.length > 0
    const candidateScoped = candidate.categoryIds.length > 0
    if (candidateScoped !== bestScoped) return candidateScoped ? candidate : best
    return new Date(candidate.createdAt) > new Date(best.createdAt) ? candidate : best
  })
}

export function resolveEffectiveDiscount(input: EffectiveDiscountInput): EffectiveDiscount {
  const now = input.now ?? new Date()
  const campaign = pickMatchingCampaign(input.campaigns, input.categoryId, now)

  if (campaign && input.productPrice != null && input.productPrice > 0) {
    const finalPrice = computeCampaignPrice(input.productPrice, campaign)
    const discountPerUnit = Math.max(0, input.productPrice - finalPrice)
    return {
      source: 'CAMPAIGN',
      effectivePercent: (discountPerUnit / input.productPrice) * 100,
      campaignId: campaign.id,
      campaignTitle: campaign.title,
      label: `جشنواره: ${campaign.title}`,
    }
  }

  const percent = resolveItemDiscountPercent(input.productDiscountPercent, input.categoryDiscountPercent)
  if (percent <= 0) {
    return { source: 'NONE', effectivePercent: 0, campaignId: null, campaignTitle: null, label: null }
  }
  const source: DiscountSource = input.productDiscountPercent != null ? 'PRODUCT' : 'CATEGORY'
  return {
    source,
    effectivePercent: percent,
    campaignId: null,
    campaignTitle: null,
    label: source === 'PRODUCT' ? 'تخفیف کالا' : 'تخفیف دسته',
  }
}
