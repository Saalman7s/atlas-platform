import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

/**
 * کارت ETB-M5 — این آمار قبلاً فقط org-scoped بود (نه role-scoped): یک PERSONNEL یا SUPPLIER
 * می‌توانست شمارش همه‌ی درخواست‌های خرید سازمان را ببیند، نه فقط خودش. هم‌راستا با منطق
 * self-scoping همان GET /api/purchase-requests (بالا).
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  const organizationId = getOrgFilter(user)

  let scopeWhere: Record<string, unknown> = organizationId ? { organizationId } : {}

  if (user.role === 'PERSONNEL') {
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
    scopeWhere = { ...scopeWhere, personnelId: personnel?.id ?? '__none__' }
  } else if (user.role === 'SUPPLIER') {
    const supplier = user.phone
      ? await db.supplier.findFirst({ where: { OR: [{ mobile: user.phone }, { phone: user.phone }], isActive: true }, select: { id: true } })
      : null
    scopeWhere = { ...scopeWhere, supplierId: supplier?.id ?? '__none__' }
  } else if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) {
    return jsonError('دسترسی غیرمجاز', 403)
  }

  const where = scopeWhere

  const [total, pending, termsSet, confirmed, completed, rejected] = await Promise.all([
    db.purchaseRequest.count({ where }),
    db.purchaseRequest.count({ where: { ...where, status: 'PENDING' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'TERMS_SET' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'CONFIRMED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'COMPLETED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'REJECTED' } }),
  ])

  return NextResponse.json({
    success: true,
    data: { total, pending, termsSet, confirmed, completed, rejected },
  })
}
