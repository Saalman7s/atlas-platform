import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const [total, active, amountAgg, creditCount] = await Promise.all([
    db.contract.count(),
    db.contract.count({ where: { status: 'ACTIVE' } }),
    db.contract.aggregate({ _sum: { totalAmount: true } }),
    db.credit.count({ where: { contractId: { not: null } } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      active,
      totalAmount: amountAgg._sum.totalAmount?.toString() ?? '0',
      creditCount,
    },
  })
}
