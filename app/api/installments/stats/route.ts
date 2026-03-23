import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const [total, paid, overdue, pending, partialData, overdueAmountData, pendingAmountData] = await Promise.all([
    db.installmentItem.count(),
    db.installmentItem.count({ where: { status: 'PAID' } }),
    db.installmentItem.count({ where: { status: 'OVERDUE' } }),
    db.installmentItem.count({ where: { status: 'PENDING' } }),
    db.installmentItem.aggregate({ where: { status: 'PARTIAL' }, _sum: { paidAmount: true } }),
    db.installmentItem.aggregate({ where: { status: 'OVERDUE' }, _sum: { amount: true } }),
    db.installmentItem.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      paid,
      overdue,
      pending,
      overdueAmount: overdueAmountData._sum.amount?.toString() ?? '0',
      pendingAmount: pendingAmountData._sum.amount?.toString() ?? '0',
    },
  })
}
