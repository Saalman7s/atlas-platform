import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { getMaxPurchasableShares, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { requestZibalPayment } from '@/lib/zibal'

const purchaseSchema = z.object({
  quantity: z.number().int().min(1),
})

/**
 * POST /api/shares/purchase
 * ایجاد یک SharePurchase در وضعیت PENDING و شروع پرداخت زیبال — فقط پرسنل خودش
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
  })
  if (!personnel) return jsonError('رکورد پرسنلی برای حساب شما یافت نشد', 404)

  const parsed = purchaseSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const share = await db.share.findUnique({ where: { personnelId: personnel.id } })
  const currentQuantity = share?.quantity ?? 0
  const maxPurchasable = getMaxPurchasableShares(currentQuantity)

  if (parsed.data.quantity > maxPurchasable) {
    return jsonError(`حداکثر ${maxPurchasable} سهم دیگر مجاز به خرید هستید`, 400)
  }

  const shareRecord = share ?? await db.share.create({
    data: { organizationId: personnel.organizationId, personnelId: personnel.id, quantity: 0 },
  })

  const totalAmount = parsed.data.quantity * SHARE_UNIT_PRICE_RIAL

  const purchase = await db.sharePurchase.create({
    data: {
      shareId: shareRecord.id,
      quantity: parsed.data.quantity,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      totalAmount,
      status: 'PENDING',
      paymentMethod: 'ZIBAL',
    },
  })

  const callbackUrl = `${process.env.NEXTAUTH_URL ?? ''}/api/shares/payment-callback`
  const zibalResult = await requestZibalPayment({
    amountRial: totalAmount,
    callbackUrl,
    description: `خرید ${parsed.data.quantity} سهم تعاونی`,
    orderId: purchase.id,
  })

  if (!zibalResult.ok || !zibalResult.trackId || !zibalResult.paymentUrl) {
    await db.sharePurchase.update({ where: { id: purchase.id }, data: { status: 'FAILED' } })
    return jsonError(zibalResult.error ?? 'خطا در اتصال به درگاه پرداخت', 502)
  }

  await db.sharePurchase.update({ where: { id: purchase.id }, data: { trackId: zibalResult.trackId } })

  return NextResponse.json({ success: true, data: { paymentUrl: zibalResult.paymentUrl } }, { status: 201 })
}
