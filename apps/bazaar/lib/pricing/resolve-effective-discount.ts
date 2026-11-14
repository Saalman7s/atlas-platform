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
import { campaignCoversCategory, campaignMatchDepth, computeCampaignPrice, type CampaignRule } from './campaign-price'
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
   * فاز ۲۷ کارت ۱۶: مسیر ماتریالیزهٔ دستهٔ کالا (`/idA/idB/.../idSelf/`) — برای تطبیق
   * زیرشاخه‌ای کمپین (Q16=الف). هر فراخوان‌کننده باید این فیلد را از `category.path`
   * تأمین کند. اگر داده نشود، از categoryId به‌صورت `/${categoryId}/` ساخته می‌شود
   * (سازگاری با کدهای قدیمی/تست‌ها — مطابق تطبیق تک‌دسته‌ای قدیم، بدون تغییر رفتار).
   */
  categoryPath?: string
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
 * کمپین مطابق برای یک دسته، از میان کمپین‌های فعال.
 *
 * کارت ۱۶ — Q16=الف: تطبیق بر پایهٔ path ماتریالیزه (زیرشاخه را می‌گیرد).
 * پارامتر دوم می‌تواند شناسهٔ ساده (`'cat-food'`) یا مسیر کامل (`'/root/cat-food/'`) باشد —
 * برای سازگاری با تست‌های قدیمی، شناسهٔ ساده به‌صورت `/${id}/` نرمال می‌شود.
 * کد جدید باید مسیر کامل (product.category.path) را بدهد.
 *
 * قاعدهٔ tie-break — سه شاخه (ترتیب اولویت):
 *   ① categoryIds خالی (کمپین سراسری) = عمق ‑۱ (کمترین تخصص)
 *   ② عمق بالاتر (id نزدیک‌تر به کالا در زنجیرهٔ path) برنده است
 *   ③ تساوی دقیق عمق → تازه‌ترین (createdAt) برنده است
 */
export function pickMatchingCampaign(
  campaigns: CampaignForMatching[],
  categoryIdOrPath: string,
  now: Date = new Date(),
): CampaignForMatching | null {
  // نرمال‌سازی: شناسهٔ ساده → مسیر یک‌سطحی (سازگاری با تست‌های قدیمی و کارت ۰۶)
  const categoryPath = categoryIdOrPath.startsWith('/') ? categoryIdOrPath : `/${categoryIdOrPath}/`

  const matching = campaigns.filter((c) => {
    if (!isCampaignActiveNow(c, now)) return false
    return campaignCoversCategory(c.categoryIds, categoryPath)
  })
  if (matching.length === 0) return null

  // — کمپین با id عمیق‌تر در path (نزدیک‌تر به کالا) برنده است؛ categoryIds خالی (همهٔ
  // دسته‌ها) کمترین تخصص (عمق -۱) را دارد؛ در تساوی عمق، تازه‌ترین (createdAt) برنده است —
  return matching.reduce((best, candidate) => {
    const bestDepth = campaignMatchDepth(best.categoryIds, categoryPath)
    const candidateDepth = campaignMatchDepth(candidate.categoryIds, categoryPath)
    if (candidateDepth !== bestDepth) return candidateDepth > bestDepth ? candidate : best
    return new Date(candidate.createdAt) > new Date(best.createdAt) ? candidate : best
  })
}

export function resolveEffectiveDiscount(input: EffectiveDiscountInput): EffectiveDiscount {
  const now = input.now ?? new Date()
  // categoryPath اگر داده شده → استفاده مستقیم؛ وگرنه از categoryId مسیر یک‌سطحی می‌سازد
  const categoryPath = input.categoryPath ?? `/${input.categoryId}/`
  const campaign = pickMatchingCampaign(input.campaigns, categoryPath, now)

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
