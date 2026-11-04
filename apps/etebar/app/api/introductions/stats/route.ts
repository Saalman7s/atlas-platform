import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const where = { ...(organizationId ? { organizationId } : {}) }
  const expiringWhere = {
    ...where,
    status: 'ACTIVE' as const,
    expiryDate: { lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), gte: new Date() },
  }

  const [total, active, used, expiringSoon, sums] = await Promise.all([
    db.introduction.count({ where }),
    db.introduction.count({ where: { ...where, status: 'ACTIVE' } }),
    db.introduction.count({ where: { ...where, status: 'USED' } }),
    db.introduction.count({ where: expiringWhere }),
    db.introduction.aggregate({ where, _sum: { monthlyLimit: true, usedAmount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      active,
      used,
      expiringSoon,
      monthlyLimit: toDecimalString(sums._sum.monthlyLimit) ?? '0',
      usedAmount: toDecimalString(sums._sum.usedAmount) ?? '0',
    },
  })
}
