import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const patchSchema = z.object({
  status: z.enum(['PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED']),
  paidAmount: z.number().min(0).optional(),
  paidDate: z.string().optional(),
})

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const item = await db.installmentItem.findUnique({
    where: { id },
    include: {
      credit: {
        include: {
          personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true } },
        },
      },
    },
  })
  if (!item) return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })

  return NextResponse.json({
    success: true,
    data: {
      ...item,
      amount: item.amount.toString(),
      principalAmount: item.principalAmount.toString(),
      interestAmount: item.interestAmount.toString(),
      remainingBalance: item.remainingBalance.toString(),
      paidAmount: item.paidAmount.toString(),
    },
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  try {
    const body = await req.json()
    const validated = patchSchema.parse(body)

    const updateData: Record<string, unknown> = { status: validated.status }
    if (validated.paidAmount !== undefined) updateData.paidAmount = validated.paidAmount
    if (validated.paidDate) updateData.paidDate = new Date(validated.paidDate)
    if (validated.status === 'PAID' && !validated.paidDate) updateData.paidDate = new Date()

    const item = await db.installmentItem.update({ where: { id }, data: updateData })

    return NextResponse.json({
      success: true,
      data: { ...item, amount: item.amount.toString(), paidAmount: item.paidAmount.toString() },
      message: 'وضعیت قسط بروزرسانی شد',
    })
  } catch (e: unknown) {
    if (e instanceof z.ZodError) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در بروزرسانی' }, { status: 500 })
  }
}
