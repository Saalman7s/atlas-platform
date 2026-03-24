import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, getOrgFilter, requireSession, toDecimalString } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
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
