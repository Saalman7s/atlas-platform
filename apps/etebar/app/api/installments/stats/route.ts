import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const [total, overdue, paid, aggregate] = await Promise.all([
    db.installment.count({ where: { ...(organizationId ? { organizationId } : {}) } }),
    db.installment.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'OVERDUE' } }),
    db.installment.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'PAID' } }),
    db.installment.aggregate({ where: { ...(organizationId ? { organizationId } : {}) }, _sum: { remainingAmount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: { total, overdue, paid, remainingAmount: toDecimalString(aggregate._sum.remainingAmount) ?? '0' },
  })
}
