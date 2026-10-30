import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const orgWhere = organizationId ? { organizationId } : {}

  const [total, pending, review, approved, rejected, totalAmountAgg, approvedAgg] = await Promise.all([
    db.creditRequest.count({ where: orgWhere }),
    db.creditRequest.count({ where: { ...orgWhere, status: 'PENDING' } }),
    db.creditRequest.count({ where: { ...orgWhere, status: 'FINANCIAL_REVIEW' } }),
    db.creditRequest.count({ where: { ...orgWhere, status: 'APPROVED' } }),
    db.creditRequest.count({ where: { ...orgWhere, status: 'REJECTED' } }),
    db.creditRequest.aggregate({ where: orgWhere, _sum: { monthlyLimit: true } }),
    db.creditRequest.aggregate({ where: { ...orgWhere, status: 'APPROVED' }, _sum: { monthlyLimit: true, currentDebt: true } }),
  ])

  const totalAmount = totalAmountAgg._sum.monthlyLimit?.toString() ?? '0'
  const approvedMonthlyLimit = approvedAgg._sum.monthlyLimit?.toString() ?? '0'
  const approvedCurrentDebt = approvedAgg._sum.currentDebt?.toString() ?? '0'

  return NextResponse.json({
    success: true,
    data: {
      total,
      pending: pending + review,
      approved,
      rejected,
      totalAmount,
      approvedMonthlyLimit,
      approvedCurrentDebt,
    },
  })
}
