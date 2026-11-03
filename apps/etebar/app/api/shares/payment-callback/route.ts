import { NextRequest, NextResponse } from 'next/server'
import { db, Prisma } from '@/lib/db'
import { verifyZibalPayment } from '@/lib/zibal'
import { getShareSettings } from '@/lib/shares/share-settings'
import { sendSharePaidSMS, sendShareApprovedSMS } from '@/lib/shares/purchase-sms'
import { formatMembershipNumber } from '@/lib/utils/shares'

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'] as const

/** `?status=` زیبال روی callback → عدد معتبر یا `null` (پارام غایب/نامعتبر) */
function parseZibalStatus(raw: string | null): number | null {
  if (raw == null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

/**
 * کد عددی callback (`status`) را به‌عنوان `code` روی fail URL اضافه می‌کند.
 * Dialog از `getZibalStatusMessage` خودش پیام می‌سازد — هرگز متن آزاد در URL قرار نمی‌گیرد.
 * کد `null`/`undefined` ⇒ آدرس بدون تغییر (dialog پیام عمومی نشان می‌دهد).
 */
function failUrlWithCode(base: string, statusCode: number | null | undefined): string {
  return statusCode != null ? `${base}&code=${statusCode}` : base
}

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
  // زیبال این کد را روی query param `status` برمی‌گرداند — جدول در lib/zibal.ts (getZibalStatusMessage)
  const statusCode = parseZibalStatus(req.nextUrl.searchParams.get('status'))
  const baseUrl = process.env.NEXTAUTH_URL ?? req.nextUrl.origin
  const failUrl = `${baseUrl}/dashboard/my-shares?payment=failed`
  const successUrl = `${baseUrl}/dashboard/my-shares?payment=success`

  if (!trackId) return NextResponse.redirect(failUrl)

  const purchase = await db.sharePurchase.findUnique({ where: { trackId }, include: { share: true } })
  // ردیف کارمزد (`…:fee`) هرگز مستقیم پردازش نمی‌شود — همیشه همراه ردیف اصلی
  if (!purchase || trackId.endsWith(':fee')) return NextResponse.redirect(failUrl)

  // خرید سهام و کارمزد صدور دو رکورد مجزا هستن ولی با یک پرداخت زیبال تسویه می‌شن
  const feePurchase = await db.sharePurchase.findUnique({ where: { trackId: `${trackId}:fee` } })
  const rowIds = [purchase.id, feePurchase?.id].filter((id): id is string => !!id)

  /**
   * callback تکراری (رفرش مرورگر، دکمهٔ بازگشت، دو درخواست هم‌زمان) نباید وضعیت نهایی را عوض کند:
   * بدون این، خرید REJECTED/REFUNDED با رفرش آدرس callback دوباره AWAITING_APPROVAL می‌شد، و دو
   * callback هم‌زمان سهم را دو بار اضافه می‌کردند. فقط PENDING/CANCELLED (پرداخت دیرهنگامِ خرید
   * منقضی‌شده) و FAILED (تلاش دوباره بعد از خطای verify) قابل پردازش‌اند؛ اعمال زیر قفل همان
   * پرسنل (مشترک با purchase/route.ts) و با compare-and-set وضعیت.
   */
  const PROCESSABLE = ['PENDING', 'CANCELLED', 'FAILED'] as const
  if (purchase.status === 'PAID' || purchase.status === 'AWAITING_APPROVAL') return NextResponse.redirect(successUrl)
  if (!(PROCESSABLE as readonly string[]).includes(purchase.status)) return NextResponse.redirect(failUrl)

  if (successParam != null && Number(successParam) !== 1) {
    await db.sharePurchase.updateMany({
      where: { id: { in: rowIds }, status: 'PENDING' },
      data: { status: 'FAILED', gatewayStatus: statusCode },
    })
    return NextResponse.redirect(failUrlWithCode(failUrl, statusCode))
  }

  const verifyResult = await verifyZibalPayment(trackId)
  if (!verifyResult.ok) {
    // نتیجه نامعلوم (خطای شبکه) — خرید را FAILED نکن؛ ممکن است پول کسر شده باشد و callback بعدی درستش کند
    return NextResponse.redirect(failUrl)
  }
  // `gatewayStatus` فقط کد callback (`status`) را نگه می‌دارد — فضای کد verify (`result`) جداست
  // و با این جدول قابل نگاشت نیست؛ ادغام هر دو در یک ستون پیام اشتباه می‌دهد.
  const gatewayStatus = statusCode
  if (!verifyResult.paid) {
    await db.sharePurchase.updateMany({
      where: { id: { in: rowIds }, status: { in: [...PROCESSABLE] } },
      data: { status: 'FAILED', gatewayStatus },
    })
    return NextResponse.redirect(failUrlWithCode(failUrl, gatewayStatus))
  }

  const reject = async (tx: Prisma.TransactionClient, reason: string) => {
    await tx.sharePurchase.updateMany({
      where: { id: { in: rowIds } },
      data: {
        status: 'REJECTED',
        refNumber: verifyResult.refNumber,
        payerCardMask: verifyResult.cardNumber,
        gatewayStatus,
        paidAt: new Date(),
        rejectReason: reason,
      },
    })
  }

  /**
   * SHAREHOLDER_REGISTER.md §۴ بند ۴: پرداخت موفق سهامدار قدیمی (شمارهٔ عضویت دارد) بی‌درنگ به
   * موجودی اضافه می‌شود؛ سهامدار جدید (بدون شماره) وارد `AWAITING_APPROVAL` می‌شود — شماره فقط
   * بعد از تأیید مدیر تخصیص می‌یابد تا خرید اشتباه کسی که پرسنل نیست شماره را اشغال نکند.
   */
  const shareSettings = await getShareSettings()

  const outcome = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`share-purchase:${purchase.share.personnelId}`}))`

    const fresh = await tx.sharePurchase.findUnique({ where: { id: purchase.id } })
    if (!fresh || !(PROCESSABLE as readonly string[]).includes(fresh.status)) {
      // callback هم‌زمان دیگری زودتر اعمالش کرد
      return fresh?.status === 'PAID' || fresh?.status === 'AWAITING_APPROVAL' ? 'ALREADY_APPLIED' : 'IGNORED'
    }
    const share = await tx.share.findUnique({ where: { id: purchase.shareId } })
    if (!share) return 'IGNORED'

    if (share.membershipNumber != null) {
      if (share.quantity + fresh.quantity > shareSettings.maxQuantity) {
        await reject(tx, `عبور از سقف ${shareSettings.maxQuantity} سهم بعد از پرداخت`)
        return 'REJECTED_OVER_CAP'
      }
      await tx.sharePurchase.updateMany({
        where: { id: { in: rowIds } },
        data: {
          status: 'PAID',
          refNumber: verifyResult.refNumber,
          payerCardMask: verifyResult.cardNumber,
          gatewayStatus,
          paidAt: new Date(),
        },
      })
      await tx.share.update({ where: { id: share.id }, data: { quantity: { increment: fresh.quantity } } })
      return 'PAID'
    }

    // پرداخت دیرهنگام یک خرید منقضی‌شده در حالی که خرید دیگری از همین فرد در انتظار تأیید است
    const otherAwaiting = await tx.sharePurchase.findFirst({
      where: { shareId: share.id, status: 'AWAITING_APPROVAL', id: { not: fresh.id }, quantity: { gt: 0 } },
    })
    if (otherAwaiting) {
      await reject(tx, 'پرداخت تکراری — درخواست دیگری از همین فرد در انتظار تأیید است')
      return 'REJECTED_DUPLICATE'
    }

    await tx.sharePurchase.updateMany({
      where: { id: { in: rowIds } },
      data: {
        status: 'AWAITING_APPROVAL',
        refNumber: verifyResult.refNumber,
        payerCardMask: verifyResult.cardNumber,
        gatewayStatus,
        paidAt: new Date(),
      },
    })
    return 'AWAITING_APPROVAL'
  })

  if (outcome === 'REJECTED_OVER_CAP' || outcome === 'REJECTED_DUPLICATE') {
    await notifyAdmins(
      purchase.share.organizationId,
      'پرداخت خرید سهم رد شد — عودت وجه لازم است',
      outcome === 'REJECTED_OVER_CAP'
        ? `یک پرداخت موفق خرید سهم موجودی را از ${shareSettings.maxQuantity} سهم عبور می‌داد و رد شد؛ از تب «عودت وجه» پیگیری کنید.`
        : 'یک پرداخت موفق تکراری (خرید منقضی‌شده‌ای که دیر پرداخت شد) رد شد؛ از تب «عودت وجه» پیگیری کنید.',
    )
    return NextResponse.redirect(failUrl)
  }
  if (outcome === 'AWAITING_APPROVAL') {
    await notifyAdmins(
      purchase.share.organizationId,
      'درخواست عضویت جدید در انتظار تأیید',
      'یک پرداخت خرید سهم سهامدار جدید موفق بود و در انتظار تأیید است؛ از تب «در انتظار تأیید» بررسی کنید.',
    )
    // قالب ۱: بعد از پرداخت موفق سهامدار جدید. آتش‌و‌فراموش — هیچ خطایی به redirect نمی‌رود.
    // idempotency: این بلاک فقط روی transition واقعی (PROCESSABLE → AWAITING_APPROVAL) اجرا می‌شود؛
    // callback تکراری 'ALREADY_APPLIED' برمی‌گرداند و اینجا نمی‌رسد.
    void db.personnel
      .findUnique({
        where: { id: purchase.share.personnelId },
        select: { firstName: true, lastName: true, mobile: true, mobileVerifiedNumber: true },
      })
      .then((p) => {
        if (!p) return
        return sendSharePaidSMS(
          p.mobileVerifiedNumber ?? p.mobile ?? '',
          `${p.firstName} ${p.lastName}`,
          Number(purchase.totalAmount),
          purchase.quantity,
        )
      })
      .catch((e: unknown) => console.error('[purchase-sms] personnel lookup for paid SMS failed:', e))
  }
  if (outcome === 'PAID') {
    // قالب ۲: سهامدار قدیمی — پرداخت و اعمال در یک لحظه؛ فقط پیامک تأیید (نه پیامک ۱ سپس ۲).
    // idempotency: این بلاک فقط روی transition واقعی (PROCESSABLE → PAID) اجرا می‌شود.
    const oldQuantity = purchase.share.quantity
    const newQuantity = oldQuantity + purchase.quantity
    const membershipNumber = purchase.share.membershipNumber
    void db.personnel
      .findUnique({
        where: { id: purchase.share.personnelId },
        select: { firstName: true, lastName: true, mobile: true, mobileVerifiedNumber: true },
      })
      .then((p) => {
        if (!p || membershipNumber == null) return
        return sendShareApprovedSMS(
          p.mobileVerifiedNumber ?? p.mobile ?? '',
          `${p.firstName} ${p.lastName}`,
          purchase.quantity,
          newQuantity,
          formatMembershipNumber(membershipNumber),
        )
      })
      .catch((e: unknown) => console.error('[purchase-sms] personnel lookup for approved SMS failed:', e))
  }
  if (outcome === 'IGNORED') return NextResponse.redirect(failUrl)

  return NextResponse.redirect(successUrl)
}
