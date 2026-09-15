import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { clientIp, jsonError, requireSession } from '@/lib/api-helpers'
import { getMaxPurchasableShares, SHARE_ISSUANCE_FEE_RIAL, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { requestZibalPayment } from '@/lib/zibal'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { SHARE_ELIGIBILITY_MESSAGES } from '@/lib/personnel/share-eligibility-messages'
import { applyVerifiedIdentity } from '@/lib/identity/apply-verification-db'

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
      })
      if (outcome.code === 'VERIFIED') {
        personnel = await applyVerifiedIdentity({
          personnel,
          actor: { id: user.id, email: user.email ?? '' },
          input: {
            nationalCode: personnel.nationalCode,
            birthDate: personnel.birthDate,
            mobile: personnel.mobile,
            registry: outcome.registryPerson ?? null,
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
      { success: false, error: eligibility.reason, message: SHARE_ELIGIBILITY_MESSAGES[eligibility.reason] },
      { status: 403 },
    )
  }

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

  const sharesAmount = parsed.data.quantity * SHARE_UNIT_PRICE_RIAL
  const totalAmount = sharesAmount + SHARE_ISSUANCE_FEE_RIAL

  // دو رکورد مجزا: یکی برای خرید سهام، یکی برای کارمزد صدور — تا در تاریخچه‌ی تراکنش‌ها
  // جدا از هم دیده بشن، هرچند هر دو با یک پرداخت زیبال تسویه می‌شن (به هم با trackId:fee لینک می‌شن)
  const purchase = await db.sharePurchase.create({
    data: {
      shareId: shareRecord.id,
      quantity: parsed.data.quantity,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      feeAmount: 0,
      totalAmount: sharesAmount,
      status: 'PENDING',
      paymentMethod: 'ZIBAL',
    },
  })

  const feePurchase = await db.sharePurchase.create({
    data: {
      shareId: shareRecord.id,
      quantity: 0,
      unitPrice: 0,
      feeAmount: SHARE_ISSUANCE_FEE_RIAL,
      totalAmount: SHARE_ISSUANCE_FEE_RIAL,
      status: 'PENDING',
      paymentMethod: 'ZIBAL',
    },
  })

  const callbackUrl = `${process.env.NEXTAUTH_URL ?? ''}/api/shares/payment-callback`
  const zibalResult = await requestZibalPayment({
    amountRial: totalAmount,
    callbackUrl,
    description: `خرید ${parsed.data.quantity} سهم تعاونی + کارمزد صدور`,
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
