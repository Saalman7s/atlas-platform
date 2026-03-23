import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { createPromotionSchema } from '@/lib/validations/promotion'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')))
  const search = searchParams.get('search') || ''
  const type = searchParams.get('type') || ''
  const status = searchParams.get('status') || ''
  const channel = searchParams.get('channel') || ''
  const sortBy = searchParams.get('sortBy') || 'createdAt'
  const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'
  const skip = (page - 1) * limit

  const allowedSort = ['createdAt', 'startDate', 'endDate', 'budget', 'spentAmount', 'title']
  const safeSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt'

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { code: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (type) where.type = type
  if (status) where.status = status
  if (channel) where.channel = channel

  const [items, total] = await Promise.all([
    db.promotion.findMany({
      where,
      include: {
        _count: { select: { expenses: true } },
      },
      orderBy: { [safeSort]: sortOrder },
      skip,
      take: limit,
    }),
    db.promotion.count({ where }),
  ])

  const serialized = items.map((p) => ({
    ...p,
    budget: p.budget.toString(),
    spentAmount: p.spentAmount.toString(),
    expectedROI: p.expectedROI?.toString() ?? null,
    actualROI: p.actualROI?.toString() ?? null,
  }))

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
    const validated = createPromotionSchema.parse(body)

    const existing = await db.promotion.findUnique({ where: { code: validated.code } })
    if (existing) return NextResponse.json({ success: false, error: 'کد تبلیغ تکراری است' }, { status: 409 })

    const promotion = await db.promotion.create({
      data: {
        code: validated.code,
        title: validated.title,
        type: validated.type,
        channel: validated.channel,
        startDate: new Date(validated.startDate),
        endDate: new Date(validated.endDate),
        budget: validated.budget,
        targetAudience: validated.targetAudience || null,
        expectedROI: validated.expectedROI ?? null,
        description: validated.description || null,
        createdById: session.user.id,
      },
    })

    return NextResponse.json({
      success: true,
      data: { ...promotion, budget: promotion.budget.toString(), spentAmount: promotion.spentAmount.toString() },
    }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
