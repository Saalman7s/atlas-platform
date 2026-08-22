import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params

    const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
      where: { id },
      include: {
        contract: {
          select: { id: true, name: true, contractNumber: true, province: true, city: true },
        },
        payrollItems: {
          include: {
            personnel: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                personnelCode: true,
                nationalCode: true,
              },
            },
          },
          orderBy: {
            personnel: {
              personnelCode: 'asc',
            },
          },
        },
      },
    })

    if (!monthlyPayroll) {
      return NextResponse.json({ error: 'حقوق ماهانه یافت نشد' }, { status: 404 })
    }

    return NextResponse.json({ data: monthlyPayroll })
  } catch (error) {
    console.error('GET /api/monthly-payroll/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { status, month, year } = body

  const existing = await prisma.monthlyPayroll.findUnique({
    where: { id },
    select: { status: true, contractId: true, month: true, year: true },
  })

  if (!existing) {
    return NextResponse.json({ error: 'حقوق ماهانه یافت نشد' }, { status: 404 })
  }

  // Handle month/year edit — only allowed when draft
  if (month !== undefined || year !== undefined) {
    if (existing.status !== 'draft') {
      return NextResponse.json({ error: 'ویرایش ماه/سال فقط در وضعیت پیش‌نویس امکان‌پذیر است' }, { status: 400 })
    }

    const newMonth = month ?? existing.month
    const newYear = year ?? existing.year

    if (!Number.isInteger(newMonth) || newMonth < 1 || newMonth > 12) {
      return NextResponse.json({ error: 'ماه نامعتبر است (۱ تا ۱۲)' }, { status: 400 })
    }
    if (!Number.isInteger(newYear) || newYear < 1390 || newYear > 1420) {
      return NextResponse.json({ error: 'سال نامعتبر است' }, { status: 400 })
    }

    // Check unique constraint (contractId, month, year) — exclude self
    const duplicate = await prisma.monthlyPayroll.findFirst({
      where: { contractId: existing.contractId, month: newMonth, year: newYear, id: { not: id } },
    })
    if (duplicate) {
      return NextResponse.json({ error: 'حقوق این ماه/سال برای این پیمان قبلاً ثبت شده است' }, { status: 409 })
    }

    const updated = await prisma.monthlyPayroll.update({
      where: { id },
      data: { month: newMonth, year: newYear },
      include: {
        contract: { select: { id: true, name: true, contractNumber: true, province: true, city: true } },
        _count: { select: { payrollItems: true } },
      },
    })
    return NextResponse.json({ data: updated })
  }

  // Handle status change
  if (!status || !['draft', 'finalized', 'paid'].includes(status)) {
    return NextResponse.json({ error: 'وضعیت نامعتبر است' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = { status }
  if (status === 'finalized') {
    updateData.finalizedAt = new Date()
    updateData.finalizedBy = session.user.id
  }
  // Reverting to draft clears finalization info
  if (status === 'draft') {
    updateData.finalizedAt = null
    updateData.finalizedBy = null
  }

  const monthlyPayroll = await prisma.monthlyPayroll.update({
    where: { id },
    data: updateData,
    include: {
      contract: {
        select: { id: true, name: true, contractNumber: true, province: true, city: true },
      },
      _count: {
        select: { payrollItems: true },
      },
    },
  })

  return NextResponse.json({ data: monthlyPayroll })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params

  const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
    where: { id },
    select: { status: true },
  })

  if (!monthlyPayroll) {
    return NextResponse.json({ error: 'حقوق ماهانه یافت نشد' }, { status: 404 })
  }

  if (monthlyPayroll.status !== 'draft') {
    return NextResponse.json(
      { error: 'فقط حقوق با وضعیت draft قابل حذف است' },
      { status: 400 }
    )
  }

  await prisma.monthlyPayroll.delete({
    where: { id },
  })

  return NextResponse.json({ success: true, message: 'حقوق ماهانه حذف شد' })
}
