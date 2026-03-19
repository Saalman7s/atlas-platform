import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { creditFormSchema, creditStatusChangeSchema } from '@/lib/validations/credit'
import { calculateInstallments, addMonthsJalali } from '@/lib/utils/installment'
import { CREDIT_STATUS_TRANSITIONS } from '@/lib/constants/credit'

function errRes(msg: string, status = 400) {
  return NextResponse.json({ success: false, error: msg }, { status })
}

function serializeCredit(c: any) {
  return {
    ...c,
    totalAmount: c.totalAmount?.toString(),
    usedAmount: c.usedAmount?.toString(),
    remainingAmount: c.remainingAmount?.toString(),
    installmentAmount: c.installmentAmount?.toString(),
    interestRate: c.interestRate?.toString(),
    totalInterest: c.totalInterest?.toString(),
    totalPayment: c.totalPayment?.toString(),
    personnel: c.personnel ? {
      ...c.personnel,
      maxCredit: c.personnel.maxCredit?.toString(),
      usedCredit: c.personnel.usedCredit?.toString(),
    } : undefined,
    installments: c.installments?.map((i: any) => ({
      ...i,
      amount: i.amount?.toString(),
      principalAmount: i.principalAmount?.toString(),
      interestAmount: i.interestAmount?.toString(),
      remainingBalance: i.remainingBalance?.toString(),
      paidAmount: i.paidAmount?.toString(),
    })),
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { id } = await params

  const credit = await db.credit.findUnique({
    where: { id },
    include: {
      personnel: true,
      supplier: { select: { id: true, name: true, category: true, city: true } },
      installments: { orderBy: { installmentNumber: 'asc' } },
      createdBy: { select: { id: true, name: true, email: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  })

  if (!credit) return errRes('اعتبار یافت نشد', 404)

  if (session.user.role !== 'SUPER_ADMIN' && session.user.organizationId &&
    credit.organizationId !== session.user.organizationId) {
    return errRes('دسترسی غیرمجاز', 403)
  }

  return NextResponse.json({ success: true, data: serializeCredit(credit) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { id } = await params

  const credit = await db.credit.findUnique({ where: { id } })
  if (!credit) return errRes('اعتبار یافت نشد', 404)
  if (credit.status !== 'PENDING') return errRes('فقط اعتبارهای در انتظار قابل ویرایش هستند', 400)

  const body = await req.json()
  const parsed = creditFormSchema.safeParse(body)
  if (!parsed.success) return errRes(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const calc = calculateInstallments(data.totalAmount, data.installmentCount, data.interestRate, data.startDate)
  const endDate = addMonthsJalali(data.startDate, data.installmentCount)

  const updated = await db.$transaction(async (tx) => {
    await tx.installmentItem.deleteMany({ where: { creditId: id } })

    const updatedCredit = await tx.credit.update({
      where: { id },
      data: {
        supplierId: data.supplierId || null,
        creditType: data.creditType as any,
        totalAmount: String(data.totalAmount),
        remainingAmount: String(data.totalAmount),
        installmentCount: data.installmentCount,
        installmentAmount: String(calc.installmentAmount),
        interestRate: String(data.interestRate),
        totalInterest: String(calc.totalInterest),
        totalPayment: String(calc.totalPayment),
        startDate: data.startDate,
        endDate,
        description: data.description || null,
      },
    })

    await tx.installmentItem.createMany({
      data: calc.rows.map(row => ({
        creditId: id,
        installmentNumber: row.number,
        amount: String(row.amount),
        principalAmount: String(row.principalAmount),
        interestAmount: String(row.interestAmount),
        remainingBalance: String(row.remainingBalance),
        dueDate: row.dueDate,
        paidAmount: '0',
        status: 'PENDING',
      })),
    })

    return updatedCredit
  })

  return NextResponse.json({ success: true, data: serializeCredit(updated) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { id } = await params

  const credit = await db.credit.findUnique({ where: { id } })
  if (!credit) return errRes('اعتبار یافت نشد', 404)

  const body = await req.json()
  const parsed = creditStatusChangeSchema.safeParse(body)
  if (!parsed.success) return errRes(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { status, reason } = parsed.data
  const allowed = CREDIT_STATUS_TRANSITIONS[credit.status as string] ?? []
  if (!allowed.includes(status)) {
    return errRes(`تغییر از وضعیت ${credit.status} به ${status} مجاز نیست`, 400)
  }

  const updated = await db.$transaction(async (tx) => {
    if (status === 'CANCELLED') {
      await tx.installmentItem.updateMany({
        where: { creditId: id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      })
    }
    return tx.credit.update({
      where: { id },
      data: {
        status: status as any,
        ...(reason ? { rejectionReason: reason } : {}),
        ...(['APPROVED', 'ACTIVE'].includes(status)
          ? { approvedById: session.user.id, approvedAt: new Date() } : {}),
      },
    })
  })

  return NextResponse.json({ success: true, data: serializeCredit(updated) })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return errRes('دسترسی غیرمجاز', 403)
  }

  const { id } = await params

  const credit = await db.credit.findUnique({ where: { id } })
  if (!credit) return errRes('اعتبار یافت نشد', 404)
  if (!['PENDING', 'REJECTED', 'CANCELLED'].includes(credit.status as string)) {
    return errRes('فقط اعتبارهای در انتظار، رد شده یا لغو شده قابل حذف هستند', 400)
  }

  await db.$transaction(async (tx) => {
    await tx.installmentItem.deleteMany({ where: { creditId: id } })
    await tx.creditTransaction.deleteMany({ where: { creditId: id } })
    await tx.credit.delete({ where: { id } })
  })

  return NextResponse.json({ success: true, message: 'اعتبار حذف شد' })
}
