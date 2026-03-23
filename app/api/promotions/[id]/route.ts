import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { updatePromotionSchema } from '@/lib/validations/promotion'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const promotion = await db.promotion.findUnique({
    where: { id },
    include: {
      expenses: {
        orderBy: { createdAt: 'desc' },
        include: { createdBy: { select: { id: true, name: true } } },
      },
      createdBy: { select: { id: true, name: true } },
    },
  })

  if (!promotion) return NextResponse.json({ success: false, error: 'تبلیغ یافت نشد' }, { status: 404 })

  return NextResponse.json({
    success: true,
    data: {
      ...promotion,
      budget: promotion.budget.toString(),
      spentAmount: promotion.spentAmount.toString(),
      expectedROI: promotion.expectedROI?.toString() ?? null,
      actualROI: promotion.actualROI?.toString() ?? null,
      expenses: promotion.expenses.map((e) => ({
        ...e,
        amount: e.amount.toString(),
      })),
    },
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const promotion = await db.promotion.findUnique({ where: { id } })
  if (!promotion) return NextResponse.json({ success: false, error: 'تبلیغ یافت نشد' }, { status: 404 })

  if (promotion.status === 'COMPLETED' || promotion.status === 'CANCELLED') {
    return NextResponse.json({ success: false, error: 'این تبلیغ قابل ویرایش نیست' }, { status: 400 })
  }

  try {
    const body = await req.json()
    const validated = updatePromotionSchema.parse(body)

    const isDraft = promotion.status === 'DRAFT'
    const updateData: Record<string, unknown> = {
      title: validated.title,
      endDate: validated.endDate ? new Date(validated.endDate) : undefined,
      budget: validated.budget,
      targetAudience: validated.targetAudience !== undefined ? (validated.targetAudience || null) : undefined,
      expectedROI: validated.expectedROI ?? undefined,
      actualROI: validated.actualROI ?? undefined,
      description: validated.description !== undefined ? (validated.description || null) : undefined,
    }

    if (isDraft) {
      if (validated.code) updateData.code = validated.code
      if (validated.type) updateData.type = validated.type
      if (validated.channel) updateData.channel = validated.channel
      if (validated.startDate) updateData.startDate = new Date(validated.startDate)
    }

    // Remove undefined keys
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k])

    const updated = await db.promotion.update({ where: { id }, data: updateData })

    return NextResponse.json({
      success: true,
      data: { ...updated, budget: updated.budget.toString(), spentAmount: updated.spentAmount.toString() },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const promotion = await db.promotion.findUnique({
    where: { id },
    include: { _count: { select: { expenses: true } } },
  })

  if (!promotion) return NextResponse.json({ success: false, error: 'تبلیغ یافت نشد' }, { status: 404 })
  if (promotion.status !== 'DRAFT') return NextResponse.json({ success: false, error: 'فقط تبلیغات پیش‌نویس قابل حذف هستند' }, { status: 400 })
  if (promotion._count.expenses > 0) return NextResponse.json({ success: false, error: 'این تبلیغ دارای هزینه است و قابل حذف نیست' }, { status: 400 })

  await db.promotion.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
