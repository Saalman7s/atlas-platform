import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, getOrgFilter, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const where = organizationId ? { organizationId } : {}

  const [total, active, completed, totalBudget] = await Promise.all([
    db.promotion.count({ where }),
    db.promotion.count({ where: { ...where, status: 'ACTIVE' } }),
    db.promotion.count({ where: { ...where, status: 'COMPLETED' } }),
    db.promotion.aggregate({ where, _sum: { budget: true, spentAmount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total, active, completed,
      totalBudget: toDecimalString(totalBudget._sum.budget),
      totalSpent: toDecimalString(totalBudget._sum.spentAmount),
    },
  })
}
