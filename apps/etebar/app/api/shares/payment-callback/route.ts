import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyZibalPayment } from '@/lib/zibal'

/**
 * GET /api/shares/payment-callback
 * زیبال کاربر را به این آدرس با query params برمی‌گرداند — همیشه سمت سرور verify می‌کنیم،
 * هرگز فقط به همین query param اعتماد نمی‌کنیم.
 */
export async function GET(req: NextRequest) {
  const trackId = req.nextUrl.searchParams.get('trackId') ?? req.nextUrl.searchParams.get('Authority')
  const successParam = req.nextUrl.searchParams.get('success')
  const baseUrl = process.env.NEXTAUTH_URL ?? req.nextUrl.origin
  const failUrl = `${baseUrl}/dashboard/my-shares?payment=failed`
  const successUrl = `${baseUrl}/dashboard/my-shares?payment=success`

  if (!trackId) return NextResponse.redirect(failUrl)

  const purchase = await db.sharePurchase.findUnique({ where: { trackId } })
  if (!purchase) return NextResponse.redirect(failUrl)

  // خرید سهام و کارمزد صدور دو رکورد مجزا هستن ولی با یک پرداخت زیبال تسویه می‌شن
  const feeTrackId = `${trackId}:fee`
  const feePurchase = await db.sharePurchase.findUnique({ where: { trackId: feeTrackId } })

  // idempotency: اگر قبلاً موفق پردازش شده، دوباره verify نکن
  if (purchase.status === 'PAID') return NextResponse.redirect(successUrl)

  if (successParam != null && Number(successParam) !== 1) {
    await db.sharePurchase.updateMany({
      where: { id: { in: [purchase.id, feePurchase?.id].filter((id): id is string => !!id) } },
      data: { status: 'FAILED' },
    })
    return NextResponse.redirect(failUrl)
  }

  const verifyResult = await verifyZibalPayment(trackId)
  if (!verifyResult.paid) {
    await db.sharePurchase.updateMany({
      where: { id: { in: [purchase.id, feePurchase?.id].filter((id): id is string => !!id) } },
      data: { status: 'FAILED' },
    })
    return NextResponse.redirect(failUrl)
  }

  await db.$transaction(async (tx) => {
    await tx.sharePurchase.update({
      where: { id: purchase.id },
      data: { status: 'PAID', refNumber: verifyResult.refNumber, paidAt: new Date() },
    })
    await tx.share.update({
      where: { id: purchase.shareId },
      data: { quantity: { increment: purchase.quantity } },
    })
    if (feePurchase) {
      await tx.sharePurchase.update({
        where: { id: feePurchase.id },
        data: { status: 'PAID', refNumber: verifyResult.refNumber, paidAt: new Date() },
      })
    }
  })

  return NextResponse.redirect(successUrl)
}
