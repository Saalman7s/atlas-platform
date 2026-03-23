import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { createContractSchema } from '@/lib/validations/contract'
import { CONTRACT_STATUS_TRANSITIONS } from '@/lib/constants/contract'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')))
  const search = searchParams.get('search') || ''
  const type = searchParams.get('type') || ''
  const status = searchParams.get('status') || ''
  const supplierId = searchParams.get('supplierId') || ''
  const sortBy = searchParams.get('sortBy') || 'createdAt'
  const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'
  const skip = (page - 1) * limit

  const allowedSort = ['createdAt', 'startDate', 'endDate', 'totalAmount', 'title']
  const safeSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt'

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { contractNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { supplier: { name: { contains: search, mode: 'insensitive' } } },
    ]
  }
  if (type) where.type = type
  if (status) where.status = status
  if (supplierId) where.supplierId = supplierId

  const [items, total] = await Promise.all([
    db.contract.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true, code: true, category: true } },
        _count: { select: { credits: true } },
      },
      orderBy: { [safeSort]: sortOrder },
      skip,
      take: limit,
    }),
    db.contract.count({ where }),
  ])

  const serialized = items.map((c) => ({
    ...c,
    totalAmount: c.totalAmount.toString(),
    maxCreditAmount: c.maxCreditAmount?.toString() ?? null,
    interestRate: c.interestRate?.toString() ?? null,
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
    const validated = createContractSchema.parse(body)

    const existing = await db.contract.findUnique({ where: { contractNumber: validated.contractNumber } })
    if (existing) return NextResponse.json({ success: false, error: 'شماره قرارداد تکراری است' }, { status: 409 })

    const supplier = await db.supplier.findUnique({ where: { id: validated.supplierId } })
    if (!supplier || !supplier.isActive) return NextResponse.json({ success: false, error: 'تأمین‌کننده معتبر نیست' }, { status: 400 })

    const contract = await db.contract.create({
      data: {
        contractNumber: validated.contractNumber,
        title: validated.title,
        supplierId: validated.supplierId,
        type: validated.type as 'GOODS' | 'SERVICE' | 'MIXED',
        startDate: new Date(validated.startDate),
        endDate: new Date(validated.endDate),
        totalAmount: validated.totalAmount.toString(),
        maxCreditAmount: validated.maxCreditAmount?.toString(),
        interestRate: validated.interestRate?.toString(),
        description: validated.description || null,
        terms: validated.terms || null,
        createdById: session.user.id,
      },
    })

    return NextResponse.json({ success: true, data: { ...contract, totalAmount: contract.totalAmount.toString() }, message: 'قرارداد ثبت شد' }, { status: 201 })
  } catch (e: unknown) {
    if (e && typeof e === 'object' && 'issues' in e) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در ثبت قرارداد' }, { status: 500 })
  }
}
