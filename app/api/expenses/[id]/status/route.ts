import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { changeExpenseStatusSchema } from '@/lib/validations/expense'
import { EXPENSE_STATUS_TRANSITIONS } from '@/lib/constants/expense'

async function recalcPromotionSpent(promotionId: string) {
  const agg = await db.expense.aggregate({
    where: { promotionId, status: { in: ['APPROVED', 'PAID'] } },
    _sum: { amount: true },
  })
  await db.promotion.update({
    where: { id: promotionId },
    data: { spentAmount: agg._sum.amount ?? 0 },
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const expense = await db.expense.findUnique({ where: { id } })
  if (!expense) return NextResponse.json({ success: false, error: 'هزینه یافت نشد' }, { status: 404 })

  try {
    const body = await req.json()
    const { status } = changeExpenseStatusSchema.parse(body)

    const allowed = EXPENSE_STATUS_TRANSITIONS[expense.status] || []
    if (!allowed.includes(status)) {
      return NextResponse.json({ success: false, error: 'انتقال وضعیت مجاز نیست' }, { status: 400 })
    }

    const updateData: Record<string, unknown> = { status }
    if (status === 'APPROVED') {
      updateData.approvedById = session.user.id
      updateData.approvedAt = new Date()
    }

    const updated = await db.expense.update({ where: { id }, data: updateData })

    if (expense.promotionId) {
      await recalcPromotionSpent(expense.promotionId)
    }

    return NextResponse.json({ success: true, data: { ...updated, amount: updated.amount.toString() } })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
