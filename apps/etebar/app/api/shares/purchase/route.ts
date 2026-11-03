import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { clientIp, jsonError, requireSession } from '@/lib/api-helpers'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { requestZibalPayment } from '@/lib/zibal'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { purchaseQuantityRule } from '@/lib/personnel/share-purchase-rules'
import { getShareSettings } from '@/lib/shares/share-settings'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { shareEligibilityMessage } from '@/lib/personnel/share-eligibility-messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { applyVerifiedIdentity } from '@/lib/identity/apply-verification-db'
import { getEnrollmentSettings, isPurchaseClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'

// SHAREHOLDER_REGISTER.md §۶: خرید جدید تا «ثبت عودت وجه» (REJECTED → REFUNDED) بسته می‌ماند —
// وگرنه سهامدار ردشده بلافاصله دوباره پرداخت می‌کند و دو ردیف AWAITING_APPROVAL هم‌زمان می‌گیرد
const OPEN_PURCHASE_STATUSES = ['PENDING', 'AWAITING_APPROVAL', 'REJECTED'] as const
const STALE_PENDING_MINUTES = 30

class PurchaseRejected extends Error {
  constructor(public readonly message: string) {
    super(message)
  }
}

const purchaseSchema = z.object({
  quantity: z.number().int().min(1),
})

/**
 * POST /api/shares/purchase
 * ایجاد یک SharePurchase در وضعیت PENDING و شروع پرداخت زیبال — فقط پرسنل خودش.
 * گیت با `getShareEligibility` (IDENTITY_VERIFICATION.md §۶.۳/۷.۵) — هیچ استعلام خودکاری زده
 * نمی‌شود (تصمیم ۵)، جز وقتی تلاش قبلی همین فرد `PROVIDER_ERROR` بوده — آن‌وقت یک بار دیگر.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  // گیت مهلت خرید — فقط خرید جدید توسط عضو بسته می‌شود؛ مدیر آزاد است
  if (user.role === 'PERSONNEL') {
    const enrollmentSettings = await getEnrollmentSettings()
    if (isPurchaseClosed(enrollmentSettings)) {
      return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
    }
  }

  let personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
  })
  if (!personnel) return jsonError('رکورد پرسنلی برای حساب شما یافت نشد', 404)

  let eligibility = await getShareEligibility(personnel)

  if (!eligibility.ok && eligibility.reason === 'IDENTITY_UNVERIFIED' && personnel.nationalCode && personnel.birthDate && personnel.mobile) {
    // فقط اگر **آخرین** چک این فرد خطای provider بوده — نه هر خطایی در تاریخچه؛ وگرنه کسی که بعد از یک
    // خطای قدیمی NOT_MATCHED گرفته، با هر کلیک خرید دوباره استعلام پولی می‌خورد
    const lastCheck = await db.identityCheck.findFirst({
      where: { personnelId: personnel.id, outcome: { not: 'SKIPPED_RATE_LIMIT' } },
      orderBy: { createdAt: 'desc' },
      select: { outcome: true },
    })
    if (lastCheck?.outcome === 'PROVIDER_ERROR') {
      const outcome = await verifyPersonnel({
        context: 'SHARE_PURCHASE',
        mode: 'enforce',
        personnelId: personnel.id,
        organizationId: personnel.organizationId,
        actorUserId: user.id,
        ipAddress: clientIp(req),
        consent: true,
        nationalCode: personnel.nationalCode,
        mobile: personnel.mobile,
        birthDate: personnel.birthDate,
        recordFirstName: personnel.firstName,
        recordLastName: personnel.lastName,
        rateLimit: true,
        // §۵.۱: ثبت احوال جدا از شاهکار نوشته شود — کسی که فقط سیم‌کارتش منتقل شده نباید برای
        // خرید سهم هم گیر بیفتد؛ بنر «موبایل به نام خودتان نیست» جداگانه نشان داده می‌شود (§۵.۲)
        continueAfterMobileFailure: true,
      })
      if (outcome.identityCheck.status === 'VERIFIED') {
        personnel = await applyVerifiedIdentity({
          personnel,
          actor: { id: user.id, email: user.email ?? '' },
          input: {
            nationalCode: personnel.nationalCode,
            birthDate: personnel.birthDate,
            mobile: outcome.mobileCheck.status === 'VERIFIED' ? personnel.mobile : null,
            registry: outcome.identityCheck.registryPerson ?? null,
          },
        })
      } else if (outcome.code === 'NAME_MISMATCH') {
        await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
      }
      eligibility = await getShareEligibility(personnel)
    }
  }

  if (!eligibility.ok) {
    return NextResponse.json(
      {
        success: false,
        error: eligibility.reason,
        message: shareEligibilityMessage(eligibility.reason, await getTenantName(personnel.organizationId)),
      },
      { status: 403 },
    )
  }

  const parsed = purchaseSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  // مقدار اجباری + قفل خرید هم‌زمان (SHAREHOLDER_REGISTER.md §۴): چک «خرید باز» و ایجاد ردیف‌های
  // PENDING زیر یک قفل مشورتی روی همین پرسنل تا دو درخواست هم‌زمان هر دو رد نشوند یا هر دو رد نشوند.
  const shareSettings = await getShareSettings()

  // گیت اجباری: کارمزد صدور باید در تنظیمات تعریف شده باشد — بدون عدد پیش‌فرض (Q7 ETB-M13)
  if (shareSettings.issuanceFee === null) {
    return jsonError('کارمزد صدور سهام در تنظیمات سامانه تعریف نشده است. لطفاً با مدیریت تماس بگیرید.', 400)
  }
  // پس از گیت بالا TypeScript نوع را به number محدود نمی‌کند (prop narrowing در closure قابل اعتماد نیست)
  const issuanceFee: number = shareSettings.issuanceFee

  let purchase: { id: string }
  let feePurchase: { id: string }
  let quantity: number
  try {
    const created = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`share-purchase:${personnel.id}`}))`

      const shareRecord =
        (await tx.share.findUnique({ where: { personnelId: personnel.id } })) ??
        (await tx.share.create({ data: { organizationId: personnel.organizationId, personnelId: personnel.id, quantity: 0 } }))

      // PENDING قدیمی‌تر از ۳۰ دقیقه در درگاه رها شده — دیگر «خرید باز» حساب نمی‌شود
      const staleBefore = new Date(Date.now() - STALE_PENDING_MINUTES * 60 * 1000)
      await tx.sharePurchase.updateMany({
        where: { shareId: shareRecord.id, status: 'PENDING', createdAt: { lt: staleBefore } },
        data: { status: 'CANCELLED' },
      })

      const openPurchase = await tx.sharePurchase.findFirst({
        where: { shareId: shareRecord.id, status: { in: [...OPEN_PURCHASE_STATUSES] } },
      })

      const rule = purchaseQuantityRule(shareRecord.quantity, !!openPurchase, shareSettings)
      if (rule.kind === 'BLOCKED') {
        throw new PurchaseRejected(
          openPurchase?.status === 'REJECTED'
            ? 'درخواست قبلی شما رد شده و در انتظار عودت وجه است؛ پس از عودت وجه می‌توانید دوباره خرید کنید'
            : openPurchase
              ? 'یک درخواست خرید سهم دیگر برای شما در حال پردازش است'
              : `شما به سقف ${shareSettings.maxQuantity} سهم رسیده‌اید`,
        )
      }
      if (rule.kind === 'EXACT' && parsed.data.quantity !== rule.quantity) {
        throw new PurchaseRejected(`باید دقیقاً ${rule.quantity} سهم بخرید`)
      }
      if (rule.kind === 'RANGE' && (parsed.data.quantity < rule.min || parsed.data.quantity > rule.max)) {
        throw new PurchaseRejected(`تعداد سهم باید بین ${rule.min} تا ${rule.max} باشد`)
      }
      const required = parsed.data.quantity

      const sharesAmount = required * SHARE_UNIT_PRICE_RIAL

      // دو رکورد مجزا: یکی برای خرید سهام، یکی برای کارمزد صدور — تا در تاریخچه‌ی تراکنش‌ها
      // جدا از هم دیده بشن، هرچند هر دو با یک پرداخت زیبال تسویه می‌شن (به هم با trackId:fee لینک می‌شن)
      const newPurchase = await tx.sharePurchase.create({
        data: {
          shareId: shareRecord.id,
          quantity: required,
          unitPrice: SHARE_UNIT_PRICE_RIAL,
          feeAmount: 0,
          totalAmount: sharesAmount,
          status: 'PENDING',
          paymentMethod: 'ZIBAL',
        },
      })

      const newFeePurchase = await tx.sharePurchase.create({
        data: {
          shareId: shareRecord.id,
          quantity: 0,
          unitPrice: 0,
          feeAmount: issuanceFee,
          totalAmount: issuanceFee,
          status: 'PENDING',
          paymentMethod: 'ZIBAL',
        },
      })

      return { purchase: newPurchase, feePurchase: newFeePurchase, quantity: required }
    })
    purchase = created.purchase
    feePurchase = created.feePurchase
    quantity = created.quantity
  } catch (error) {
    if (error instanceof PurchaseRejected) return jsonError(error.message, 400)
    throw error
  }

  const totalAmount = quantity * SHARE_UNIT_PRICE_RIAL + issuanceFee

  const callbackUrl = `${process.env.NEXTAUTH_URL ?? ''}/api/shares/payment-callback`
  const zibalResult = await requestZibalPayment({
    amountRial: totalAmount,
    callbackUrl,
    description: `خرید ${quantity} سهم تعاونی + کارمزد صدور`,
    orderId: purchase.id,
  })

  if (!zibalResult.ok || !zibalResult.trackId || !zibalResult.paymentUrl) {
    await db.sharePurchase.updateMany({
      where: { id: { in: [purchase.id, feePurchase.id] } },
      data: { status: 'FAILED' },
    })
    return jsonError(zibalResult.error ?? 'خطا در اتصال به درگاه پرداخت', 502)
  }

  await db.sharePurchase.update({ where: { id: purchase.id }, data: { trackId: zibalResult.trackId } })
  await db.sharePurchase.update({ where: { id: feePurchase.id }, data: { trackId: `${zibalResult.trackId}:fee` } })

  return NextResponse.json({ success: true, data: { paymentUrl: zibalResult.paymentUrl } }, { status: 201 })
}
