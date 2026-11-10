// فاز ۱۷ بخش ج — خواندن تنظیمات مؤثر قیمت‌گذاری از دیتابیس.
//
// ⚠️ عمداً از `pricing-settings.ts` جداست و نه داخل آن: آن فایل «فقط داده و توابع
// خالص» است و از `lib/store-settings.ts` به کامپوننت‌های **کلاینت** هم می‌رسد. اگر
// `db` آن‌جا import می‌شد، Prisma وارد باندل کلاینت می‌شد. پسوند `.server` این مرز را
// صریح می‌کند تا کسی به‌اشتباه از کلاینت صدایش نزند.
import { db } from '@/lib/db'
import {
  SELL_PRICING_SELECT,
  type SellPricingSettings,
  resolveSellPricingSettings,
  resolveInheritedCogsAccountId,
  resolveInheritedDiscountPercent,
  resolveInheritedInventoryAccountId,
  resolveInheritedIsProducible,
  resolveInheritedIsTaxExempt,
  resolveInheritedMinStockQty,
  resolveInheritedSalesAccountId,
  resolveInheritedTaxRatePercent,
  resolveInheritedVatAccountId,
} from '@/lib/pricing/pricing-settings'
import { loadAncestorChain } from '@/lib/categories/load-chain.server'

/**
 * تنظیمات مؤثر قیمت‌گذاری برای یک دسته — سازمان + زنجیرهٔ نیاکان، با دو رفت‌وبرگشت
 * (فاز ۲۷ کارت ۰۶: یکی بیشتر از قبل، چون خودِ `loadAncestorChain` یک رفت‌وبرگشت
 * اضافه می‌خواهد — توضیح در آن فایل).
 *
 * چرا این‌جا و نه در هر route: چند صدازننده دارد (پیش‌نمایش import، تأیید import، و
 * هر جای دیگری که قیمت پیشنهادی می‌دهد). کپی‌های جدا یعنی روزی یکی از آن‌ها override
 * دسته را جا می‌اندازد و قیمت پیشنهادی همان دسته بی‌صدا با بقیه فرق می‌کند.
 *
 * 🔴 روی یک درخت یک‌سطحی (بدون والد) باید بیت‌به‌بیت مثل قبل باشد: `loadAncestorChain`
 * برای چنین دسته‌ای زنجیره‌ای به طول یک می‌دهد — همان یک شیء `category` قبلی — و
 * `resolveSellPricingSettings(organization, ...chain)` با یک‌عضوی چیزی غیر از
 * `resolveSellPricingSettings(organization, category)` قبلی نیست.
 */
export async function resolvePricingForCategory(
  organizationId: string,
  categoryId: string | null | undefined,
): Promise<SellPricingSettings> {
  const [organization, chain] = await Promise.all([
    db.organization.findUnique({ where: { id: organizationId }, select: SELL_PRICING_SELECT }),
    categoryId ? loadAncestorChain(organizationId, categoryId) : Promise.resolve([]),
  ])
  return resolveSellPricingSettings(organization, ...chain)
}

export interface InheritedCategorySettings {
  discountPercent: number
  taxRatePercent: number
  isTaxExempt: boolean
  minStockQty: number | null
  isProducible: boolean
  salesAccountId: string | null
  cogsAccountId: string | null
  inventoryAccountId: string | null
  vatAccountId: string | null
}

/**
 * بقیهٔ تنظیمات ارثیِ یک دسته (تخفیف، مالیات، حداقل‌موجودی، چهار حساب، `isProducible`)
 * — کنار `resolvePricingForCategory`، همان شکل «یک جا، همهٔ صدازنندگان یکسان بخوانند»،
 * برای کارت‌های ۱۰/۱۲/۱۶. برخلاف `resolvePricingForCategory`، این‌جا `Promise.all` با
 * کوئری سازمان لازم نیست — هیچ‌کدام از این ستون‌ها روی `Organization` وجود ندارد
 * (pricing-settings.ts، کنار `InheritableCategoryColumns`)، پس تنها کار همین تابع
 * خودِ `loadAncestorChain` است.
 */
export async function resolveInheritedCategorySettings(
  organizationId: string,
  categoryId: string,
): Promise<InheritedCategorySettings> {
  const chain = await loadAncestorChain(organizationId, categoryId)
  return {
    discountPercent: resolveInheritedDiscountPercent(...chain),
    taxRatePercent: resolveInheritedTaxRatePercent(...chain),
    isTaxExempt: resolveInheritedIsTaxExempt(...chain),
    minStockQty: resolveInheritedMinStockQty(...chain),
    isProducible: resolveInheritedIsProducible(...chain),
    salesAccountId: resolveInheritedSalesAccountId(...chain),
    cogsAccountId: resolveInheritedCogsAccountId(...chain),
    inventoryAccountId: resolveInheritedInventoryAccountId(...chain),
    vatAccountId: resolveInheritedVatAccountId(...chain),
  }
}
