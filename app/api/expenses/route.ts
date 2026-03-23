import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { createExpenseSchema } from '@/lib/validations/expense'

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

export { recalcPromotionSpent }

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')))
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const status = searchParams.get('status') || ''
  const promotionId = searchParams.get('promotionId') || ''
  const supplierId = searchParams.get('supplierId') || ''
  const sortBy = searchParams.get('sortBy') || 'createdAt'
  const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'
  const skip = (page - 1) * limit

  const allowedSort = ['createdAt', 'expenseDate', 'amount', 'title']
  const safeSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt'

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { receiptNumber: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (category) where.category = category
  if (status) where.status = status
  if (promotionId) where.promotionId = promotionId
  if (supplierId) where.supplierId = supplierId

  const [items, total] = await Promise.all([
    db.expense.findMany({
      where,
      include: {
        promotion: { select: { id: true, title: true, code: true } },
        supplier: { select: { id: true, name: true } },
        contract: { select: { id: true, title: true, contractNumber: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { [safeSort]: sortOrder },
      skip,
      take: limit,
    }),
    db.expense.count({ where }),
  ])

  const serialized = items.map((e) => ({ ...e, amount: e.amount.toString() }))

  return NextResponse.json({
    success: true,
    data: { items: serialized, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const validated = createExpenseSchema.parse(body)

    const expense = await db.expense.create({
      data: {
        title: validated.title,
        amount: validated.amount,
        category: validated.category,
        expenseDate: new Date(validated.expenseDate),
        description: validated.description || null,
        receiptNumber: validated.receiptNumber || null,
        promotionId: validated.promotionId || null,
        supplierId: validated.supplierId || null,
        contractId: validated.contractId || null,
        createdById: session.user.id,
      },
    })

    if (expense.promotionId) {
      await recalcPromotionSpent(expense.promotionId)
    }

    return NextResponse.json({ success: true, data: { ...expense, amount: expense.amount.toString() } }, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
