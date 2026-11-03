/**
 * منطق نهایی‌سازی خرید سهم بعد از پرداخت زیبال — مشترک بین دو caller:
 *  - `app/api/shares/payment-callback/route.ts` (بعد از verify روی بازگشت کاربر از درگاه)
 *  - `lib/shares/zibal-reconcile.ts` (بعد از verify روی inquiry دوره‌ای خریدهای PENDING گیرکرده، ETB-M13 کارت ۱۱)
 *
 * استخراج‌شده از route.ts بدون تغییر رفتار — همان قفل advisory + تراز compare-and-set که قبلاً
 * مانع اعمال دوبارهٔ callback تکراری/هم‌زمان می‌شد، حالا بین callback و reconciler هم مشترک است:
 * اگر هر دو هم‌زمان روی یک trackId اجرا شوند، دومی فقط `ALREADY_APPLIED`/`IGNORED` می‌بیند و
 * نه سهم را دوبار اضافه می‌کند نه پیامک را دوبار می‌فرستد.
 */
import { db, Prisma } from '@/lib/db'
import { getShareSettings } from './share-settings'
import { sendSharePaidSMS, sendShareApprovedSMS } from './purchase-sms'
import { formatMembershipNumber } from '@/lib/utils/shares'

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'] as const

/** همان PROCESSABLE قبلی route.ts — فقط این وضعیت‌ها می‌توانند با نتیجهٔ درگاه عوض شوند. */
const PROCESSABLE = ['PENDING', 'CANCELLED', 'FAILED'] as const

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

export type FinalizeOutcome =
  | 'FAILED'
  | 'REJECTED_OVER_CAP'
  | 'REJECTED_DUPLICATE'
  | 'AWAITING_APPROVAL'
  | 'PAID'
  | 'ALREADY_APPLIED'
  | 'IGNORED'

export type SharePurchaseWithShare = Prisma.SharePurchaseGetPayload<{ include: { share: true } }>

export interface FinalizeSharePaymentInput {
  /** ردیف اصلی با `share` — caller آن را تازه خوانده (findUnique) تا status رقابتی به‌روز باشد. */
  purchase: SharePurchaseWithShare
  /** شناسهٔ ردیف اصلی + ردیف `:fee` (اگر وجود دارد) — هر دو با هم به‌روزرسانی می‌شوند. */
  rowIds: string[]
  /** نتیجهٔ نهایی درگاه: `true` یعنی پرداخت‌شده (از verify، نه از صرف inquiry). */
  paid: boolean
  refNumber?: string
  cardNumber?: string
  gatewayStatus: number | null
}

/**
 * همان منطق پرداخت/رد/تأیید route.ts (بدون تغییر) — فقط پارامتری شده تا هم callback و هم
 * reconciler همان کد را صدا بزنند، نه یک کپی موازی.
 */
export async function finalizeSharePurchasePayment(input: FinalizeSharePaymentInput): Promise<FinalizeOutcome> {
  const { purchase, rowIds, paid, refNumber, cardNumber, gatewayStatus } = input

  if (!paid) {
    // `where` روی PROCESSABLE قید شده — اگر ردیف قبلاً با callback/تیک دیگر reconciler عوض شده
    // (count=0)، به‌روزرسانی بی‌اثر است؛ مثل قبل بدون شرط، همیشه 'FAILED' برمی‌گردد (caller تصمیم‌گیر
    // نهایی status واقعی ردیف است، نه این return value).
    await db.sharePurchase.updateMany({
      where: { id: { in: rowIds }, status: { in: [...PROCESSABLE] } },
      data: { status: 'FAILED', gatewayStatus },
    })
    return 'FAILED'
  }

  const reject = async (tx: Prisma.TransactionClient, reason: string) => {
    await tx.sharePurchase.updateMany({
      where: { id: { in: rowIds } },
      data: {
        status: 'REJECTED',
        refNumber,
        payerCardMask: cardNumber,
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
      // callback/تیک هم‌زمان دیگری زودتر اعمالش کرد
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
          refNumber,
          payerCardMask: cardNumber,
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
        refNumber,
        payerCardMask: cardNumber,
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
    return outcome
  }
  if (outcome === 'AWAITING_APPROVAL') {
    await notifyAdmins(
      purchase.share.organizationId,
      'درخواست عضویت جدید در انتظار تأیید',
      'یک پرداخت خرید سهم سهامدار جدید موفق بود و در انتظار تأیید است؛ از تب «در انتظار تأیید» بررسی کنید.',
    )
    // قالب ۱: بعد از پرداخت موفق سهامدار جدید. آتش‌و‌فراموش — هیچ خطایی به caller نمی‌رود.
    // idempotency: این بلاک فقط روی transition واقعی (PROCESSABLE → AWAITING_APPROVAL) اجرا می‌شود؛
    // callback/reconciler تکراری 'ALREADY_APPLIED' می‌بیند و اینجا نمی‌رسد.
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

  return outcome
}
