import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { purchaseRequestStatusLabels } from '@/lib/constants/credit'

const ACTIVE_STATUSES = ['PENDING', 'TERMS_SET', 'CONFIRMED'] as const

/**
 * GET /api/purchase-requests/active?personnelId=&supplierId=
 * بررسی وجود درخواست فعال برای پرسنل و فروشگاه
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  const personnelId = req.nextUrl.searchParams.get('personnelId') ?? ''
  const supplierId = req.nextUrl.searchParams.get('supplierId') ?? ''
  if (!personnelId || !supplierId) {
    return jsonError('شناسه پرسنل و فروشگاه الزامی است', 400)
  }

  if (user.role === 'PERSONNEL') {
    const ownPersonnel = await db.personnel.findFirst({
      where: {
        id: personnelId,
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
      select: { id: true },
    })
    if (!ownPersonnel) return jsonError('دسترسی غیرمجاز', 403)
  }

  const organizationId = getOrgFilter(user)

  const existing = await db.purchaseRequest.findFirst({
    where: {
      personnelId,
      supplierId,
      status: { in: [...ACTIVE_STATUSES] },
      ...(organizationId ? { organizationId } : {}),
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
      supplier: { select: { name: true } },
    },
  })

  return NextResponse.json({
    success: true,
    data: {
      hasActive: Boolean(existing),
      request: existing
        ? {
            id: existing.id,
            status: existing.status,
            statusLabel: purchaseRequestStatusLabels[existing.status] ?? existing.status,
            createdAt: existing.createdAt,
            supplierName: existing.supplier.name,
          }
        : null,
    },
  })
}
