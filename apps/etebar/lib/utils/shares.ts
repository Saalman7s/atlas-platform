import { Prisma } from '@/lib/db'

/** قیمت هر سهم (ریال) — منبع واحد، در هیچ جای دیگری هاردکد نشود (فعلاً ثابت، خارج از دامنهٔ تنظیمات پویا) */
export const SHARE_UNIT_PRICE_RIAL = 1_000_000 // ۱۰۰ هزار تومان

/**
 * پیش‌فرض/fallback — مقدار جاری از `getShareSettings()` (`lib/shares/share-settings.ts`) خوانده
 * می‌شود که از `SystemSetting` (گروه `shares`) می‌آید؛ این ثابت‌ها فقط برای وقتی تنظیم غایب/نامعتبر
 * است به کار می‌روند، نه به‌عنوان مقدار جاری.
 */
export const DEFAULT_SHARE_MAX_QUANTITY = 20
export const DEFAULT_SHARE_MIN_QUANTITY = 20
/** کارمزد صدور سهام (ریال) — طبق تصمیم هیئت‌مدیره، یک‌بار در هر فاکتور خرید اضافه می‌شود */
export const DEFAULT_SHARE_ISSUANCE_FEE_RIAL = 500_000 // ۵۰ هزار تومان

/**
 * دفتر سهامداران (SHAREHOLDER_REGISTER.md §۳.۱، تصمیم کاربر): همهٔ سری‌ها «الف» شده‌اند —
 * شمارهٔ مسلسل ذخیره نمی‌شود، مشتقی از شمارهٔ عضویت است.
 */
export const SHARE_SERIAL_PREFIX = 'ت-گ-الف'

/** شمارهٔ عضویت پنج‌رقمی برای نمایش/خروجی: `00353` */
export function formatMembershipNumber(membershipNumber: number): string {
  return String(membershipNumber).padStart(5, '0')
}

/** شمارهٔ مسلسل مشتق از شمارهٔ عضویت: `ت-گ-الف-353` */
export function deriveSerialNumber(membershipNumber: number): string {
  return `${SHARE_SERIAL_PREFIX}-${membershipNumber}`
}

/**
 * سقف مجاز خرید سهم: طبق تصمیم هیئت‌مدیره (۱۴۰۵/۰۴/۲۲)، بعد از واریز سود سهام به همه‌ی
 * سهامداران (اسکریپت apps/etebar/scripts/apply-share-dividend.ts)، سقف مطلق برای همه یک عدد
 * ثابت است — نه دیگر نسبت به موجودی فعلی (مدل قبلی «۲ برابر» حذف شد). `maxQuantity` از
 * `getShareSettings()` می‌آید.
 */
export function getMaxPurchasableShares(currentShares: number, maxQuantity: number): number {
  return Math.max(0, maxQuantity - currentShares)
}

/**
 * ثبت مستقیم تعداد سهام یک پرسنل توسط مدیر (بدون پرداخت) — یک SharePurchase می‌سازد تا در
 * تاریخچه هم قابل ردیابی باشد، نه صرفاً overwrite. پیش‌فرض paymentMethod، MANUAL_ADMIN
 * (اصلاحیه‌ی دستی) است؛ برای موارد سود سهام (مثل ورود دسته‌ای سهامداران قدیمی با گزینه‌ی
 * «دو برابرسازی») می‌توان DIVIDEND پاس داد تا در تاریخچه به‌عنوان «سود سهام شما تا به امروز»
 * نمایش داده بشه. توسط PATCH /api/shares/[personnelId]، ورود دسته‌ای اکسل و
 * apps/etebar/scripts/apply-share-dividend.ts استفاده می‌شود.
 */
export async function setShareQuantity(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string
    personnelId: string
    quantity: number
    adminUserId?: string
    paymentMethod?: 'MANUAL_ADMIN' | 'DIVIDEND'
  },
) {
  const { organizationId, personnelId, quantity, adminUserId, paymentMethod = 'MANUAL_ADMIN' } = params

  const existing = await tx.share.findUnique({ where: { personnelId } })
  const previousQuantity = existing?.quantity ?? 0
  const diff = quantity - previousQuantity

  const share = await tx.share.upsert({
    where: { personnelId },
    update: { quantity },
    create: { organizationId, personnelId, quantity },
  })

  if (diff !== 0) {
    await tx.sharePurchase.create({
      data: {
        shareId: share.id,
        quantity: diff,
        unitPrice: 0,
        totalAmount: 0,
        status: 'PAID',
        paymentMethod,
        createdById: adminUserId,
        paidAt: new Date(),
      },
    })
  }

  return { share, previousQuantity, diff }
}
