import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { PromotionStatus } from '@/lib/db'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params
  const body = await req.json()
  const status = body.status as PromotionStatus
  if (!status) return jsonError('وضعیت مشخص نشده', 422)

  const promotion = await db.promotion.findUnique({ where: { id } })
  if (!promotion) return jsonError('کمپین تبلیغاتی یافت نشد', 404)

  const updated = await db.promotion.update({ where: { id }, data: { status } })

  // ثبت سود از budget هنگام فعال‌سازی کمپین
  if (status === 'ACTIVE' && promotion.budget && Number(promotion.budget) > 0) {
    await db.revenue.create({
      data: {
        organizationId: promotion.organizationId,
        source: 'PROMOTION_REVENUE',
        amount: promotion.budget,
        description: `درآمد کمپین تبلیغاتی: ${promotion.title} (${promotion.code})`,
      },
    })
  }

  return NextResponse.json({ success: true, data: updated })
}
