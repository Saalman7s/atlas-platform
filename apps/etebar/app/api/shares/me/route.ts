import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { isProfileConfirmed } from '@/lib/personnel/profile-confirmation'
import { isOpenPurchase, purchaseQuantityRule } from '@/lib/personnel/share-purchase-rules'
import { getShareSettings } from '@/lib/shares/share-settings'
import { shareEligibilityMessage } from '@/lib/personnel/share-eligibility-messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { getIdentityProblems } from '@/lib/identity/identity-problems'
import { getLastCheckOutcomes } from '@/lib/identity/last-check-outcomes'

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
  // REJECTED هم «باز» حساب می‌شود (SHAREHOLDER_REGISTER.md §۶: خرید جدید تا ثبت عودت وجه بسته است)
  // PENDING ی کهنه‌تر از STALE_PENDING_MINUTES باز نیست — همان قاعده‌ی POST /api/shares/purchase
  const hasOpenPurchase = (share?.purchases ?? []).some((p) => isOpenPurchase(p))
  const shareSettings = await getShareSettings()
  const purchaseRule = purchaseQuantityRule(quantity, hasOpenPurchase, shareSettings)
  const eligibility = await getShareEligibility(personnel)
  const lastOutcomes = await getLastCheckOutcomes(personnel.id)
  const tenantName = await getTenantName(personnel.organizationId)
  // آخرین خرید «باز»ی که هنوز نتیجه‌اش دیده نشده — کارت وضعیت پنل خود فرد (§۶)
  const latestOpenPurchase = (share?.purchases ?? [])
    .filter((p) => p.quantity > 0 && (p.status === 'AWAITING_APPROVAL' || p.status === 'REJECTED' || p.status === 'REFUNDED'))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]

  return NextResponse.json({
    success: true,
    data: {
      personnelId: personnel.id,
      quantity,
      membershipNumber: share?.membershipNumber ?? null,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      issuanceFee: shareSettings.issuanceFee,
      maxQuantity: shareSettings.maxQuantity,
      totalValue: toDecimalString(quantity * SHARE_UNIT_PRICE_RIAL),
      // قاعدهٔ خرید بعدی — SHAREHOLDER_REGISTER.md §۴: BLOCKED (خرید جدید مجاز نیست) /
      // EXACT (خرید اجباری تا حداقل) / RANGE (بازهٔ آزاد ۱ تا حداکثر)
      purchaseRule,
      profileComplete: isProfileComplete(personnel),
      profileConfirmed: isProfileConfirmed(personnel),
      missingProfileFields: getMissingProfileFields(personnel),
      shareEligibility: eligibility.ok
        ? { ok: true as const }
        : { ok: false as const, reason: eligibility.reason, message: shareEligibilityMessage(eligibility.reason, tenantName) },
      // SHAREHOLDER_REGISTER.md §۵.۲: بنر مشکلات پروفایل/احراز — برای هر سهامدار حتی بدون نیاز به خرید
      identityProblems: getIdentityProblems({ ...personnel, ...lastOutcomes }),
      // §۶: کارت وضعیت خرید («در انتظار تأیید» / «رد شد: علت» / «وجه بازگشت داده شد»)
      latestOpenPurchase: latestOpenPurchase
        ? {
            status: latestOpenPurchase.status as 'AWAITING_APPROVAL' | 'REJECTED' | 'REFUNDED',
            rejectReason: latestOpenPurchase.rejectReason,
            refundReference: latestOpenPurchase.refundReference,
          }
        : null,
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
