import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { formatMembershipNumber } from '@/lib/utils/shares'
import { sendShareApprovedSMS } from '@/lib/shares/purchase-sms'

class ApproveRejected extends Error {
  constructor(
    public readonly message: string,
    public readonly status = 409,
  ) {
    super(message)
  }
}

/**
 * POST /api/shares/purchases/[id]/approve — تأیید عضویت سهامدار جدید (SHAREHOLDER_REGISTER.md §۶).
 * تخصیص شمارهٔ عضویت زیر یک قفل مشورتی سازمانی تا دو تأیید هم‌زمان شمارهٔ تکراری نگیرند.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const orgFilter = getOrgFilter(user)
  const { id } = await params

  const purchase = await db.sharePurchase.findFirst({
    where: { id, ...(orgFilter ? { share: { organizationId: orgFilter } } : {}) },
    include: { share: true },
  })
  if (!purchase) return jsonError('درخواست خرید یافت نشد', 404)
  if (purchase.quantity <= 0 || purchase.trackId?.endsWith(':fee')) {
    return jsonError('این ردیف کارمزد صدور است؛ اقدام را روی ردیف اصلی خرید سهم انجام دهید', 400)
  }

  const { share } = purchase
  const personnel = await db.personnel.findUnique({ where: { id: share.personnelId } })
  if (!personnel) return jsonError('پرسنل مرتبط با این سهم یافت نشد', 404)

  try {
    const result = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`share-membership:${share.organizationId}`}))`

      // دوباره چک (§۶): وضعیت هنوز AWAITING_APPROVAL، احراز هنوز ok، شمارهٔ عضویت هنوز null
      const freshPurchase = await tx.sharePurchase.findUnique({ where: { id: purchase.id } })
      if (!freshPurchase || freshPurchase.status !== 'AWAITING_APPROVAL') {
        throw new ApproveRejected('این درخواست دیگر در انتظار تأیید نیست')
      }
      const freshShare = await tx.share.findUnique({ where: { id: share.id } })
      if (!freshShare || freshShare.membershipNumber != null) {
        throw new ApproveRejected('این سهامدار قبلاً شمارهٔ عضویت گرفته است')
      }
      const eligibility = await getShareEligibility(personnel, { requireConfirmation: false })
      if (!eligibility.ok) {
        throw new ApproveRejected(`احراز/شرایط این پرسنل دیگر برقرار نیست: ${eligibility.reason}`, 422)
      }

      const maxRow = await tx.share.aggregate({ where: { organizationId: share.organizationId }, _max: { membershipNumber: true } })
      const membershipNumber = (maxRow._max.membershipNumber ?? 0) + 1

      const updatedShare = await tx.share.update({
        where: { id: share.id },
        data: {
          membershipNumber,
          quantity: { increment: freshPurchase.quantity },
          initialQuantity: freshPurchase.quantity,
          workPlace: personnel.workPlace,
          approvedAt: new Date(),
          approvedById: user.id,
        },
      })

      const feePurchase = freshPurchase.trackId
        ? await tx.sharePurchase.findUnique({ where: { trackId: `${freshPurchase.trackId}:fee` } })
        : null

      await tx.sharePurchase.update({
        where: { id: freshPurchase.id },
        data: { status: 'PAID', reviewedAt: new Date(), reviewedById: user.id },
      })
      if (feePurchase) {
        await tx.sharePurchase.update({
          where: { id: feePurchase.id },
          data: { status: 'PAID', reviewedAt: new Date(), reviewedById: user.id },
        })
      }

      await tx.activityLog.create({
        data: {
          userId: user.id,
          userEmail: user.email ?? '',
          action: 'UPDATE',
          entity: 'Share',
          entityId: share.id,
          description: `تأیید عضویت سهامدار جدید — شمارهٔ عضویت ${formatMembershipNumber(membershipNumber)}`,
        },
      })

      if (personnel.userId) {
        await tx.notification.create({
          data: {
            userId: personnel.userId,
            type: 'SYSTEM',
            title: 'تأیید عضویت در تعاونی',
            message: `عضویت شما در تعاونی تأیید شد؛ شمارهٔ عضویت شما ${formatMembershipNumber(membershipNumber)} است.`,
            priority: 'HIGH',
          },
        })
      }

      return updatedShare
    })

    // قالب ۲: تأیید عضویت سهامدار جدید. آتش‌و‌فراموش — هیچ خطایی به پاسخ API نمی‌رود.
    // idempotency: این کد فقط وقتی db.$transaction موفق است اجرا می‌شود (compare-and-set روی
    // وضعیت AWAITING_APPROVAL در transaction — تأیید هم‌زمان ۴۰۹ برمی‌گرداند و اینجا نمی‌رسد).
    void sendShareApprovedSMS(
      personnel.mobileVerifiedNumber ?? personnel.mobile ?? '',
      `${personnel.firstName} ${personnel.lastName}`,
      purchase.quantity,
      result.quantity,
      formatMembershipNumber(result.membershipNumber!),
    ).catch((e: unknown) => console.error('[purchase-sms] approved SMS failed in approve route:', e))

    return NextResponse.json({ success: true, data: { membershipNumber: result.membershipNumber } })
  } catch (error) {
    if (error instanceof ApproveRejected) return jsonError(error.message, error.status)
    throw error
  }
}
