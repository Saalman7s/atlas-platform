import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { creditFormSchema } from '@/lib/validations/credit'
import { calculateInstallments, addMonthsJalali } from '@/lib/utils/installment'
import { Prisma } from '@prisma/client'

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
  }
}

function generateCreditNumber(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `CR-${y}${m}${d}-${rand}`
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const search = sp.get('search') ?? ''
  const status = sp.get('status') ?? ''
  const creditType = sp.get('creditType') ?? ''
  const sortBy = sp.get('sortBy') ?? 'createdAt'
  const sortOrder = (sp.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where: Prisma.CreditWhereInput = {
    ...(session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
      ? { organizationId: session.user.organizationId } : {}),
    ...(search ? {
      OR: [
        { creditNumber: { contains: search, mode: 'insensitive' } },
        { personnel: { firstName: { contains: search, mode: 'insensitive' } } },
        { personnel: { lastName: { contains: search, mode: 'insensitive' } } },
        { personnel: { personnelCode: { contains: search, mode: 'insensitive' } } },
      ],
    } : {}),
    ...(status ? { status: status as any } : {}),
    ...(creditType ? { creditType: creditType as any } : {}),
  }

  const validSort: Record<string, Prisma.CreditOrderByWithRelationInput> = {
    createdAt: { createdAt: sortOrder },
    totalAmount: { totalAmount: sortOrder },
    status: { status: sortOrder },
    creditType: { creditType: sortOrder },
    startDate: { startDate: sortOrder },
  }

  const [items, total] = await Promise.all([
    db.credit.findMany({
      where,
      orderBy: validSort[sortBy] ?? { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        creditNumber: true,
        creditType: true,
        totalAmount: true,
        usedAmount: true,
        remainingAmount: true,
        installmentCount: true,
        installmentAmount: true,
        interestRate: true,
        totalPayment: true,
        startDate: true,
        endDate: true,
        status: true,
        description: true,
        createdAt: true,
        supplier: { select: { id: true, name: true, category: true } },
        personnel: {
          select: {
            id: true, firstName: true, lastName: true,
            personnelCode: true, nationalCode: true,
            department: true, mobile: true,
            maxCredit: true, usedCredit: true,
          },
        },
        _count: { select: { installments: true } },
      },
    }),
    db.credit.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map(serializeCredit),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const body = await req.json()
  const parsed = creditFormSchema.safeParse(body)
  if (!parsed.success) return errRes(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const orgId = session.user.organizationId
  if (!orgId && session.user.role !== 'SUPER_ADMIN') return errRes('سازمان مشخص نشده', 400)

  const personnel = await db.personnel.findUnique({ where: { id: data.personnelId } })
  if (!personnel) return errRes('پرسنل یافت نشد', 404)
  if (personnel.status !== 'ACTIVE') return errRes('پرسنل غیرفعال است', 400)

  const calc = calculateInstallments(data.totalAmount, data.installmentCount, data.interestRate, data.startDate)
  const endDate = addMonthsJalali(data.startDate, data.installmentCount)
  const creditNumber = generateCreditNumber()

  const credit = await db.$transaction(async (tx) => {
    const newCredit = await tx.credit.create({
      data: {
        creditNumber,
        personnelId: data.personnelId,
        organizationId: orgId ?? personnel.organizationId,
        supplierId: data.supplierId || null,
        creditType: data.creditType as any,
        totalAmount: String(data.totalAmount),
        usedAmount: '0',
        remainingAmount: String(data.totalAmount),
        installmentCount: data.installmentCount,
        installmentAmount: String(calc.installmentAmount),
        interestRate: String(data.interestRate),
        totalInterest: String(calc.totalInterest),
        totalPayment: String(calc.totalPayment),
        startDate: data.startDate,
        endDate,
        status: 'PENDING',
        description: data.description || null,
        createdById: session.user.id,
      },
    })

    await tx.installmentItem.createMany({
      data: calc.rows.map(row => ({
        creditId: newCredit.id,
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

    return newCredit
  })

  return NextResponse.json({ success: true, data: serializeCredit(credit) }, { status: 201 })
}
