import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { getMaxPurchasableShares, SHARE_ISSUANCE_FEE_RIAL, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'

/** GET /api/shares/me — اطلاعات سهام کاربر لاگین‌کرده (پرسنل) */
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
  const maxPurchasable = getMaxPurchasableShares(quantity)

  return NextResponse.json({
    success: true,
    data: {
      personnelId: personnel.id,
      quantity,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      issuanceFee: SHARE_ISSUANCE_FEE_RIAL,
      totalValue: toDecimalString(quantity * SHARE_UNIT_PRICE_RIAL),
      maxPurchasable,
      profileComplete: isProfileComplete(personnel),
      missingProfileFields: getMissingProfileFields(personnel),
      purchases: (share?.purchases ?? []).map((p) => ({
        id: p.id,
        quantity: p.quantity,
        unitPrice: toDecimalString(p.unitPrice),
        feeAmount: toDecimalString(p.feeAmount),
        totalAmount: toDecimalString(p.totalAmount),
        status: p.status,
        paymentMethod: p.paymentMethod,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      })),
    },
  })
}
