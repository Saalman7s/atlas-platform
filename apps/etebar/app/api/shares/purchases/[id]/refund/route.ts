import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'

const refundSchema = z.object({ refundReference: z.string().min(1, 'شمارهٔ پیگیری الزامی است') })

/**
 * POST /api/shares/purchases/[id]/refund — ثبت بازگشت وجه دستی برای خرید ردشده
 * (SHAREHOLDER_REGISTER.md §۶): REJECTED → REFUNDED.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const parsed = refundSchema.safeParse(await req.json().catch(() => null))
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
  if (purchase.status !== 'REJECTED') return jsonError('فقط خریدهای ردشده قابل بازگشت وجه‌اند', 409)

  const feePurchase = purchase.trackId
    ? await db.sharePurchase.findUnique({ where: { trackId: `${purchase.trackId}:fee` } })
    : null

  await db.$transaction(async (tx) => {
    await tx.sharePurchase.update({
      where: { id: purchase.id },
      data: { status: 'REFUNDED', refundReference: parsed.data.refundReference, refundedAt: new Date() },
    })
    if (feePurchase && feePurchase.status === 'REJECTED') {
      await tx.sharePurchase.update({
        where: { id: feePurchase.id },
        data: { status: 'REFUNDED', refundReference: parsed.data.refundReference, refundedAt: new Date() },
      })
    }
    await tx.activityLog.create({
      data: {
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE',
        entity: 'SharePurchase',
        entityId: purchase.id,
        description: `ثبت بازگشت وجه — شمارهٔ پیگیری: ${parsed.data.refundReference}`,
      },
    })
  })

  return NextResponse.json({ success: true })
}
