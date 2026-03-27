import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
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
