import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const [total, overdue, paid, aggregate] = await Promise.all([
    db.installment.count({ where: { organizationId } }),
    db.installment.count({ where: { organizationId, status: 'OVERDUE' } }),
    db.installment.count({ where: { organizationId, status: 'PAID' } }),
    db.installment.aggregate({ where: { organizationId }, _sum: { remainingAmount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: { total, overdue, paid, remainingAmount: toDecimalString(aggregate._sum.remainingAmount) ?? '0' },
  })
}
