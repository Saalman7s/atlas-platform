import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const [contracts, installments, expenses] = await Promise.all([
    db.contract.findMany({ where: { organizationId, status: 'ACTIVE' } }),
    db.installment.aggregate({ where: { organizationId, status: { in: ['PAID', 'PARTIAL'] } }, _sum: { paidAmount: true, totalAmount: true } }),
    db.expense.aggregate({ where: { organizationId }, _sum: { amount: true } }),
  ])

  const commissionRevenue = contracts.reduce((sum, item) => {
    const fixed = Number(item.fixedFee ?? 0)
    const variable = Number(item.variableRate ?? 0)
    const sales = Number(installments._sum.totalAmount ?? 0)
    const ad = Number(item.advertisingFee ?? 0)
    return sum + fixed + ad + (sales * variable) / 100
  }, 0)

  const totalExpenses = Number(expenses._sum.amount ?? 0)
  return NextResponse.json({
    success: true,
    data: {
      revenue: commissionRevenue,
      expenses: totalExpenses,
      net: commissionRevenue - totalExpenses,
      paidInstallments: Number(installments._sum.paidAmount ?? 0),
    },
  })
}
