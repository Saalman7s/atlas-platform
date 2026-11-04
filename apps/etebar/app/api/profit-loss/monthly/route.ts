import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { FINANCIAL_REPORT_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCIAL_REPORT_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const [installments, expenses] = await Promise.all([
    db.installment.aggregate({
      where: { ...(organizationId ? { organizationId } : {}), paidDate: { gte: start, lt: end } },
      _sum: { paidAmount: true },
    }),
    db.expense.aggregate({
      where: { ...(organizationId ? { organizationId } : {}), expenseDate: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      income: Number(installments._sum.paidAmount ?? 0),
      expenses: Number(expenses._sum.amount ?? 0),
    },
  })
}
