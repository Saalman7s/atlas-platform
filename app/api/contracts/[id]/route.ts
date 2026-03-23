import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { updateContractSchema } from '@/lib/validations/contract'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const contract = await db.contract.findUnique({
    where: { id },
    include: {
      supplier: true,
      createdBy: { select: { id: true, name: true, email: true } },
      credits: {
        include: { personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  })
  if (!contract) return NextResponse.json({ success: false, error: 'قرارداد یافت نشد' }, { status: 404 })

  const totalCreditAmount = contract.credits.reduce((sum, c) => sum + Number(c.totalAmount), 0)
  const remainingAmount = Number(contract.totalAmount) - totalCreditAmount

  return NextResponse.json({
    success: true,
    data: {
      ...contract,
      totalAmount: contract.totalAmount.toString(),
      maxCreditAmount: contract.maxCreditAmount?.toString() ?? null,
      interestRate: contract.interestRate?.toString() ?? null,
      credits: contract.credits.map((c) => ({ ...c, totalAmount: c.totalAmount.toString(), remainingAmount: c.remainingAmount.toString() })),
      remainingAmount: remainingAmount.toString(),
      totalCreditAmount: totalCreditAmount.toString(),
    },
  })
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const contract = await db.contract.findUnique({ where: { id } })
  if (!contract) return NextResponse.json({ success: false, error: 'قرارداد یافت نشد' }, { status: 404 })
  if (contract.status === 'EXPIRED' || contract.status === 'TERMINATED') {
    return NextResponse.json({ success: false, error: 'قرارداد منقضی یا فسخ‌شده قابل ویرایش نیست' }, { status: 400 })
  }

  try {
    const body = await req.json()
    const validated = updateContractSchema.parse(body)

    const updateData: Record<string, unknown> = {}
    if (validated.title) updateData.title = validated.title
    if (validated.endDate) updateData.endDate = new Date(validated.endDate)
    if (validated.maxCreditAmount !== undefined) updateData.maxCreditAmount = validated.maxCreditAmount.toString()
    if (validated.interestRate !== undefined) updateData.interestRate = validated.interestRate.toString()
    if (validated.description !== undefined) updateData.description = validated.description || null
    if (validated.terms !== undefined) updateData.terms = validated.terms || null

    // DRAFT: allow all fields
    if (contract.status === 'DRAFT') {
      if (validated.supplierId) updateData.supplierId = validated.supplierId
      if (validated.type) updateData.type = validated.type
      if (validated.startDate) updateData.startDate = new Date(validated.startDate)
      if (validated.totalAmount) updateData.totalAmount = validated.totalAmount.toString()
    }

    const updated = await db.contract.update({ where: { id }, data: updateData })
    return NextResponse.json({ success: true, data: { ...updated, totalAmount: updated.totalAmount.toString() }, message: 'قرارداد بروزرسانی شد' })
  } catch (e: unknown) {
    if (e && typeof e === 'object' && 'issues' in e) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در بروزرسانی' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const contract = await db.contract.findUnique({ where: { id }, include: { _count: { select: { credits: true } } } })
  if (!contract) return NextResponse.json({ success: false, error: 'قرارداد یافت نشد' }, { status: 404 })
  if (contract.status !== 'DRAFT') return NextResponse.json({ success: false, error: 'فقط قراردادهای پیش‌نویس قابل حذف هستند' }, { status: 400 })
  if (contract._count.credits > 0) return NextResponse.json({ success: false, error: 'قرارداد دارای اعتبارات مرتبط است' }, { status: 400 })

  await db.contract.delete({ where: { id } })
  return NextResponse.json({ success: true, message: 'قرارداد حذف شد' })
}
