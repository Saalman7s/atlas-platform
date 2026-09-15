import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'

const rejectSchema = z.object({ reason: z.string().min(1, 'علت رد الزامی است') })

/**
 * POST /api/shares/purchases/[id]/reject — رد عضویت سهامدار جدید (SHAREHOLDER_REGISTER.md §۶).
 * شماره اشغال نمی‌شود؛ وجه با «ثبت بازگشت وجه» جدا بازمی‌گردد.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const parsed = rejectSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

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
  if (purchase.status !== 'AWAITING_APPROVAL') return jsonError('این درخواست دیگر در انتظار تأیید نیست', 409)
  if (purchase.share.membershipNumber != null) return jsonError('این سهامدار قبلاً شمارهٔ عضویت گرفته است', 409)

  const personnel = await db.personnel.findUnique({ where: { id: purchase.share.personnelId } })

  const feePurchase = purchase.trackId
    ? await db.sharePurchase.findUnique({ where: { trackId: `${purchase.trackId}:fee` } })
    : null

  await db.$transaction(async (tx) => {
    await tx.sharePurchase.update({
      where: { id: purchase.id },
      data: { status: 'REJECTED', reviewedAt: new Date(), reviewedById: user.id, rejectReason: parsed.data.reason },
    })
    if (feePurchase) {
      await tx.sharePurchase.update({
        where: { id: feePurchase.id },
        data: { status: 'REJECTED', reviewedAt: new Date(), reviewedById: user.id, rejectReason: parsed.data.reason },
      })
    }
    await tx.activityLog.create({
      data: {
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE',
        entity: 'SharePurchase',
        entityId: purchase.id,
        description: `رد عضویت سهامدار جدید — علت: ${parsed.data.reason}`,
      },
    })
    if (personnel?.userId) {
      await tx.notification.create({
        data: {
          userId: personnel.userId,
          type: 'SYSTEM',
          title: 'رد درخواست عضویت در تعاونی',
          message: `درخواست عضویت شما در تعاونی رد شد: ${parsed.data.reason}. وجه پرداختی به شما بازگردانده می‌شود.`,
          priority: 'HIGH',
        },
      })
    }
  })

  return NextResponse.json({ success: true })
}
