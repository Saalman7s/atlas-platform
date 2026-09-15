import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { SHARE_ISSUANCE_FEE_RIAL, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { requiredPurchaseQuantity } from '@/lib/personnel/share-purchase-rules'
import { SHARE_ELIGIBILITY_MESSAGES } from '@/lib/personnel/share-eligibility-messages'

/** GET /api/shares/me — اطلاعات سهام کاربر لاگین‌کرده (پرسنل) + مجاز بودن خرید (IDENTITY_VERIFICATION.md §۶.۳) */
export async function GET() {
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

  const share = await db.share.findUnique({
    where: { personnelId: personnel.id },
    include: { purchases: { orderBy: { createdAt: 'desc' }, take: 50 } },
  })

  const quantity = share?.quantity ?? 0
  const hasOpenPurchase = (share?.purchases ?? []).some((p) => p.status === 'PENDING' || p.status === 'AWAITING_APPROVAL')
  const requiredQuantity = requiredPurchaseQuantity(quantity, hasOpenPurchase)
  const eligibility = await getShareEligibility(personnel)

  return NextResponse.json({
    success: true,
    data: {
      personnelId: personnel.id,
      quantity,
      membershipNumber: share?.membershipNumber ?? null,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      issuanceFee: SHARE_ISSUANCE_FEE_RIAL,
      totalValue: toDecimalString(quantity * SHARE_UNIT_PRICE_RIAL),
      // مقدار اجباری خرید بعدی؛ `null` = خرید جدید مجاز نیست (خرید باز یا سقف ۲۰ سهم) — SHAREHOLDER_REGISTER.md §۴
      requiredPurchaseQuantity: requiredQuantity,
      profileComplete: isProfileComplete(personnel),
      missingProfileFields: getMissingProfileFields(personnel),
      shareEligibility: eligibility.ok
        ? { ok: true as const }
        : { ok: false as const, reason: eligibility.reason, message: SHARE_ELIGIBILITY_MESSAGES[eligibility.reason] },
      purchases: (share?.purchases ?? []).map((p) => ({
        id: p.id,
        quantity: p.quantity,
        unitPrice: toDecimalString(p.unitPrice),
        feeAmount: toDecimalString(p.feeAmount),
        totalAmount: toDecimalString(p.totalAmount),
        status: p.status,
        paymentMethod: p.paymentMethod,
        rejectReason: p.rejectReason,
        refundReference: p.refundReference,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      })),
    },
  })
}
