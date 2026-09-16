import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })

  const [total, totalAmountAgg, pendingCount, pendingAmountAgg, paidAmountAgg] = await Promise.all([
    db.expense.count(),
    db.expense.aggregate({ _sum: { amount: true } }),
    db.expense.count({ where: { status: 'PENDING' } }),
    db.expense.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      totalAmount: totalAmountAgg._sum.amount?.toString() ?? '0',
      pendingCount,
      pendingAmount: pendingAmountAgg._sum.amount?.toString() ?? '0',
      paidAmount: paidAmountAgg._sum.amount?.toString() ?? '0',
    },
  })
}
