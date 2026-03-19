import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

function errRes(msg: string, status = 400) {
  return NextResponse.json({ success: false, error: msg }, { status })
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const orgFilter = session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
    ? { organizationId: session.user.organizationId } : {}

  const [total, active, completed, pending, rejected, overdueInstallments] = await Promise.all([
    db.credit.count({ where: orgFilter }),
    db.credit.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.credit.count({ where: { ...orgFilter, status: 'COMPLETED' } }),
    db.credit.count({ where: { ...orgFilter, status: 'PENDING' } }),
    db.credit.count({ where: { ...orgFilter, status: 'REJECTED' } }),
    db.installmentItem.count({ where: { status: 'OVERDUE', credit: { ...orgFilter } } }),
  ])

  const amountAgg = await db.credit.aggregate({
    where: orgFilter,
    _sum: { totalAmount: true, totalPayment: true },
  })

  const activeAgg = await db.credit.aggregate({
    where: { ...orgFilter, status: 'ACTIVE' },
    _sum: { remainingAmount: true },
  })

  const byStatus = await db.credit.groupBy({
    by: ['status'],
    where: orgFilter,
    _count: { _all: true },
    _sum: { totalAmount: true },
  })

  return NextResponse.json({
    success: true,
    data: {
      total,
      active,
      completed,
      pending,
      rejected,
      overdueInstallments,
      totalAmount: amountAgg._sum.totalAmount?.toString() ?? '0',
      totalPayment: amountAgg._sum.totalPayment?.toString() ?? '0',
      activeRemainingAmount: activeAgg._sum.remainingAmount?.toString() ?? '0',
      byStatus: byStatus.map(s => ({
        status: s.status,
        count: s._count._all,
        totalAmount: s._sum.totalAmount?.toString() ?? '0',
      })),
    },
  })
}
