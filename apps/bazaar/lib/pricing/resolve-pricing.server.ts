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
} from '@/lib/pricing/pricing-settings'

/**
 * تنظیمات مؤثر قیمت‌گذاری برای یک دسته — سازمان + override دسته، با یک رفت‌وبرگشت.
 *
 * چرا این‌جا و نه در هر route: چند صدازننده دارد (پیش‌نمایش import، تأیید import، و
 * هر جای دیگری که قیمت پیشنهادی می‌دهد). کپی‌های جدا یعنی روزی یکی از آن‌ها override
 * دسته را جا می‌اندازد و قیمت پیشنهادی همان دسته بی‌صدا با بقیه فرق می‌کند.
 */
export async function resolvePricingForCategory(
  organizationId: string,
  categoryId: string | null | undefined,
): Promise<SellPricingSettings> {
  const [organization, category] = await Promise.all([
    db.organization.findUnique({ where: { id: organizationId }, select: SELL_PRICING_SELECT }),
    categoryId
      ? db.category.findFirst({
          where: { id: categoryId, organizationId },
          select: SELL_PRICING_SELECT,
        })
      : Promise.resolve(null),
  ])
  return resolveSellPricingSettings(organization, category)
}
