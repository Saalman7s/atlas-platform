import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyZibalPayment } from '@/lib/zibal'
import { SHARE_ABSOLUTE_MAX } from '@/lib/utils/shares'

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'] as const

async function notifyAdmins(organizationId: string, title: string, message: string) {
  const admins = await db.user.findMany({
    where: { organizationId, role: { in: [...ADMIN_ROLES] }, isActive: true },
    select: { id: true },
  })
  if (admins.length === 0) return
  await db.notification.createMany({
    data: admins.map((admin) => ({ userId: admin.id, type: 'SYSTEM' as const, title, message, priority: 'HIGH' as const })),
  })
}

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

  /**
   * SHAREHOLDER_REGISTER.md §۴ بند ۴: پرداخت موفق سهامدار قدیمی (شمارهٔ عضویت دارد) بی‌درنگ به
   * موجودی اضافه می‌شود؛ سهامدار جدید (بدون شماره) وارد `AWAITING_APPROVAL` می‌شود — شماره فقط
   * بعد از تأیید مدیر تخصیص می‌یابد تا خرید اشتباه کسی که پرسنل نیست شماره را اشغال نکند.
   */
  const share = await db.share.findUnique({ where: { id: purchase.shareId } })
  if (!share) return NextResponse.redirect(failUrl)

  if (share.membershipNumber != null) {
    const newQuantity = share.quantity + purchase.quantity
    if (newQuantity > SHARE_ABSOLUTE_MAX) {
      // نباید رخ دهد (purchase/route.ts مقدار را زیر قفل چک می‌کند) — ایمنی مضاعف
      await db.$transaction(async (tx) => {
        await tx.sharePurchase.update({
          where: { id: purchase.id },
          data: { status: 'REJECTED', refNumber: verifyResult.refNumber, rejectReason: 'عبور از سقف ۲۰ سهم بعد از پرداخت' },
        })
        if (feePurchase) {
          await tx.sharePurchase.update({
            where: { id: feePurchase.id },
            data: { status: 'REJECTED', refNumber: verifyResult.refNumber, rejectReason: 'عبور از سقف ۲۰ سهم بعد از پرداخت' },
          })
        }
      })
      await notifyAdmins(
        share.organizationId,
        'خرید سهم بیش از سقف مجاز',
        `پرداخت خرید سهم پرسنل با شناسهٔ ${purchase.shareId} موجودی را از ۲۰ سهم عبور می‌داد و رد شد — بازگشت وجه دستی لازم است.`,
      )
      return NextResponse.redirect(failUrl)
    }

    await db.$transaction(async (tx) => {
      await tx.sharePurchase.update({
        where: { id: purchase.id },
        data: { status: 'PAID', refNumber: verifyResult.refNumber, paidAt: new Date() },
      })
      await tx.share.update({ where: { id: purchase.shareId }, data: { quantity: { increment: purchase.quantity } } })
      if (feePurchase) {
        await tx.sharePurchase.update({
          where: { id: feePurchase.id },
          data: { status: 'PAID', refNumber: verifyResult.refNumber, paidAt: new Date() },
        })
      }
    })
  } else {
    await db.$transaction(async (tx) => {
      await tx.sharePurchase.update({
        where: { id: purchase.id },
        data: { status: 'AWAITING_APPROVAL', refNumber: verifyResult.refNumber, paidAt: new Date() },
      })
      if (feePurchase) {
        await tx.sharePurchase.update({
          where: { id: feePurchase.id },
          data: { status: 'AWAITING_APPROVAL', refNumber: verifyResult.refNumber, paidAt: new Date() },
        })
      }
    })
    await notifyAdmins(
      share.organizationId,
      'درخواست عضویت جدید در انتظار تأیید',
      'یک پرداخت خرید سهم سهامدار جدید موفق بود و در انتظار تأیید واحد تعاون است.',
    )
  }

  return NextResponse.redirect(successUrl)
}
