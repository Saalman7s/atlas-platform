import { Prisma } from '@/lib/db'

/** قیمت هر سهم (ریال) — منبع واحد، در هیچ جای دیگری هاردکد نشود */
export const SHARE_UNIT_PRICE_RIAL = 1_000_000 // ۱۰۰ هزار تومان
export const SHARE_ABSOLUTE_MAX = 20

/**
 * سقف مجاز خرید سهم: سهام فعلی ضربدر ۲، حداکثر تا ۲۰ سهم مطلق.
 * نکته: برای سهام صفر همیشه صفر می‌شود (فرض: تخصیص اولیه توسط مدیر انجام می‌شود).
 */
export function getMaxPurchasableShares(currentShares: number): number {
  const maxAllowedTotal = Math.min(currentShares * 2, SHARE_ABSOLUTE_MAX)
  return Math.max(0, maxAllowedTotal - currentShares)
}

/**
 * ثبت مستقیم تعداد سهام یک پرسنل توسط مدیر (بدون پرداخت) — یک SharePurchase با
 * paymentMethod=MANUAL_ADMIN می‌سازد تا در تاریخچه هم قابل ردیابی باشد، نه صرفاً overwrite.
 * توسط PATCH /api/shares/[personnelId] و ورود دسته‌ای اکسل هر دو استفاده می‌شود.
 */
export async function setShareQuantity(
  tx: Prisma.TransactionClient,
  params: { organizationId: string; personnelId: string; quantity: number; adminUserId: string },
) {
  const { organizationId, personnelId, quantity, adminUserId } = params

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
        paymentMethod: 'MANUAL_ADMIN',
        createdById: adminUserId,
        paidAt: new Date(),
      },
    })
  }

  return { share, previousQuantity, diff }
}
