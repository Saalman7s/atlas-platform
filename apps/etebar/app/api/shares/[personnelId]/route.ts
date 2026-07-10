import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { getMaxPurchasableShares, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

async function getOwnPersonnelId(user: { role: string; phone?: string | null; email?: string | null }) {
  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
    select: { id: true },
  })
  return personnel?.id ?? null
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ personnelId: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const { personnelId } = await params

  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  if (!isFullAccess) {
    const ownId = await getOwnPersonnelId(user)
    if (!ownId || ownId !== personnelId) return jsonError('دسترسی غیرمجاز', 403)
  }

  const share = await db.share.findUnique({
    where: { personnelId },
    include: { purchases: { orderBy: { createdAt: 'desc' }, take: 20 } },
  })

  const quantity = share?.quantity ?? 0
  const maxPurchasable = getMaxPurchasableShares(quantity)

  return NextResponse.json({
    success: true,
    data: {
      personnelId,
      quantity,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      totalValue: toDecimalString(quantity * SHARE_UNIT_PRICE_RIAL),
      maxPurchasable,
      purchases: (share?.purchases ?? []).map((p) => ({
        id: p.id,
        quantity: p.quantity,
        unitPrice: toDecimalString(p.unitPrice),
        totalAmount: toDecimalString(p.totalAmount),
        status: p.status,
        paymentMethod: p.paymentMethod,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      })),
    },
  })
}

const editSchema = z.object({
  quantity: z.number().int().min(0),
})

/**
 * PATCH /api/shares/:personnelId
 * ویرایش دستی تعداد سهام توسط مدیر (بدون پرداخت) — یک SharePurchase با paymentMethod=MANUAL_ADMIN
 * ثبت می‌شود تا تاریخچه هم قابل ردیابی باشد، نه صرفاً overwrite مستقیم.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ personnelId: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('فقط مدیریت می‌تواند تعداد سهام را ویرایش کند', 403)

  const { personnelId } = await params
  const parsed = editSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const personnel = await db.personnel.findUnique({ where: { id: personnelId }, select: { organizationId: true } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)

  const existing = await db.share.findUnique({ where: { personnelId } })
  const previousQuantity = existing?.quantity ?? 0
  const diff = parsed.data.quantity - previousQuantity

  const share = await db.$transaction(async (tx) => {
    const updated = await tx.share.upsert({
      where: { personnelId },
      update: { quantity: parsed.data.quantity },
      create: { organizationId: personnel.organizationId, personnelId, quantity: parsed.data.quantity },
    })

    if (diff !== 0) {
      await tx.sharePurchase.create({
        data: {
          shareId: updated.id,
          quantity: diff,
          unitPrice: 0,
          totalAmount: 0,
          status: 'PAID',
          paymentMethod: 'MANUAL_ADMIN',
          createdById: user.id,
          paidAt: new Date(),
        },
      })
    }

    return updated
  })

  return NextResponse.json({ success: true, data: { personnelId, quantity: share.quantity } })
}
