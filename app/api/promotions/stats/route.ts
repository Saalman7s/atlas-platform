import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const [total, active, budgetAgg, spentAgg] = await Promise.all([
    db.promotion.count(),
    db.promotion.count({ where: { status: 'ACTIVE' } }),
    db.promotion.aggregate({ _sum: { budget: true } }),
    db.promotion.aggregate({ _sum: { spentAmount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      active,
      totalBudget: budgetAgg._sum.budget?.toString() ?? '0',
      totalSpent: spentAgg._sum.spentAmount?.toString() ?? '0',
    },
  })
}
