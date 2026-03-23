import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { updateExpenseSchema } from '@/lib/validations/expense'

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

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const expense = await db.expense.findUnique({
    where: { id },
    include: {
      promotion: { select: { id: true, title: true, code: true } },
      supplier: { select: { id: true, name: true, code: true } },
      contract: { select: { id: true, title: true, contractNumber: true } },
      createdBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
    },
  })

  if (!expense) return NextResponse.json({ success: false, error: 'هزینه یافت نشد' }, { status: 404 })

  return NextResponse.json({ success: true, data: { ...expense, amount: expense.amount.toString() } })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const expense = await db.expense.findUnique({ where: { id } })
  if (!expense) return NextResponse.json({ success: false, error: 'هزینه یافت نشد' }, { status: 404 })
  if (expense.status !== 'PENDING') return NextResponse.json({ success: false, error: 'فقط هزینه‌های در انتظار قابل ویرایش هستند' }, { status: 400 })

  try {
    const body = await req.json()
    const validated = updateExpenseSchema.parse(body)

    const oldPromotionId = expense.promotionId
    const newPromotionId = validated.promotionId !== undefined ? (validated.promotionId || null) : oldPromotionId

    const updateData: Record<string, unknown> = {}
    if (validated.title !== undefined) updateData.title = validated.title
    if (validated.amount !== undefined) updateData.amount = validated.amount
    if (validated.category !== undefined) updateData.category = validated.category
    if (validated.expenseDate !== undefined) updateData.expenseDate = new Date(validated.expenseDate)
    if (validated.description !== undefined) updateData.description = validated.description || null
    if (validated.receiptNumber !== undefined) updateData.receiptNumber = validated.receiptNumber || null
    if (validated.promotionId !== undefined) updateData.promotionId = validated.promotionId || null
    if (validated.supplierId !== undefined) updateData.supplierId = validated.supplierId || null
    if (validated.contractId !== undefined) updateData.contractId = validated.contractId || null

    const updated = await db.expense.update({ where: { id }, data: updateData })

    // Recalc both old and new promotion
    if (oldPromotionId) await recalcPromotionSpent(oldPromotionId)
    if (newPromotionId && newPromotionId !== oldPromotionId) await recalcPromotionSpent(newPromotionId)

    return NextResponse.json({ success: true, data: { ...updated, amount: updated.amount.toString() } })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const expense = await db.expense.findUnique({ where: { id } })
  if (!expense) return NextResponse.json({ success: false, error: 'هزینه یافت نشد' }, { status: 404 })
  if (expense.status !== 'PENDING') return NextResponse.json({ success: false, error: 'فقط هزینه‌های در انتظار قابل حذف هستند' }, { status: 400 })

  await db.expense.delete({ where: { id } })

  if (expense.promotionId) {
    await recalcPromotionSpent(expense.promotionId)
  }

  return NextResponse.json({ success: true })
}
