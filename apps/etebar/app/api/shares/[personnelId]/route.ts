import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { getMaxPurchasableShares, setShareQuantity, SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { getShareSettings } from '@/lib/shares/share-settings'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'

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

  const personnel = await db.personnel.findUnique({ where: { id: personnelId } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)

  const share = await db.share.findUnique({
    where: { personnelId },
    include: { purchases: { orderBy: { createdAt: 'desc' }, take: 20 } },
  })

  const quantity = share?.quantity ?? 0
  const shareSettings = await getShareSettings()
  const maxPurchasable = getMaxPurchasableShares(quantity, shareSettings.maxQuantity)

  return NextResponse.json({
    success: true,
    data: {
      personnelId,
      quantity,
      unitPrice: SHARE_UNIT_PRICE_RIAL,
      issuanceFee: shareSettings.issuanceFee,
      maxQuantity: shareSettings.maxQuantity,
      totalValue: toDecimalString(quantity * SHARE_UNIT_PRICE_RIAL),
      maxPurchasable,
      profileComplete: isProfileComplete(personnel),
      missingProfileFields: getMissingProfileFields(personnel),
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
  quantity: z.number().int().min(0).optional(),
  // §۶ تب «سهامداران»: ویرایش محل خدمت/سهام اولیه — فقط متادیتا، بدون ثبت SharePurchase
  workPlace: z.string().min(1).optional().nullable(),
  initialQuantity: z.number().min(0).optional().nullable(),
})

/**
 * PATCH /api/shares/:personnelId
 * ویرایش دستی تعداد سهام توسط مدیر (بدون پرداخت) — یک SharePurchase با paymentMethod=MANUAL_ADMIN
 * ثبت می‌شود تا تاریخچه هم قابل ردیابی باشد، نه صرفاً overwrite مستقیم. `workPlace`/`initialQuantity`
 * فقط متادیتای نمایشی‌اند (SHAREHOLDER_REGISTER.md §۶) — بدون اثر روی تاریخچهٔ خرید.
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

  const { quantity, workPlace, initialQuantity } = parsed.data
  if (quantity == null && workPlace === undefined && initialQuantity === undefined) {
    return jsonError('حداقل یک فیلد برای ویرایش لازم است', 422)
  }

  const share = await db.$transaction(async (tx) => {
    if (quantity != null) {
      const { share } = await setShareQuantity(tx, {
        organizationId: personnel.organizationId,
        personnelId,
        quantity,
        adminUserId: user.id,
      })
      if (workPlace !== undefined || initialQuantity !== undefined) {
        return tx.share.update({
          where: { id: share.id },
          data: { ...(workPlace !== undefined ? { workPlace } : {}), ...(initialQuantity !== undefined ? { initialQuantity } : {}) },
        })
      }
      return share
    }
    return tx.share.upsert({
      where: { personnelId },
      update: { ...(workPlace !== undefined ? { workPlace } : {}), ...(initialQuantity !== undefined ? { initialQuantity } : {}) },
      create: { organizationId: personnel.organizationId, personnelId, quantity: 0, workPlace: workPlace ?? null, initialQuantity: initialQuantity ?? null },
    })
  })

  return NextResponse.json({
    success: true,
    data: { personnelId, quantity: share.quantity, workPlace: share.workPlace, initialQuantity: share.initialQuantity?.toString() ?? null },
  })
}
