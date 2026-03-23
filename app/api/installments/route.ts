import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
  const search = searchParams.get('search') || ''
  const status = searchParams.get('status') || ''
  const overdue = searchParams.get('overdue') === 'true'
  const creditId = searchParams.get('creditId') || ''
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}

  if (creditId) where.creditId = creditId
  if (status) {
    where.status = status
  } else if (overdue) {
    where.status = 'OVERDUE'
  }

  if (search) {
    where.credit = {
      OR: [
        { creditNumber: { contains: search, mode: 'insensitive' } },
        { personnel: { firstName: { contains: search, mode: 'insensitive' } } },
        { personnel: { lastName: { contains: search, mode: 'insensitive' } } },
      ],
    }
  }

  const [items, total] = await Promise.all([
    db.installmentItem.findMany({
      where,
      include: {
        credit: {
          select: {
            id: true,
            creditNumber: true,
            creditType: true,
            personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
          },
        },
      },
      orderBy: [{ dueDate: 'asc' }],
      skip,
      take: limit,
    }),
    db.installmentItem.count({ where }),
  ])

  const serialized = items.map((item) => ({
    ...item,
    amount: item.amount.toString(),
    principalAmount: item.principalAmount.toString(),
    interestAmount: item.interestAmount.toString(),
    remainingBalance: item.remainingBalance.toString(),
    paidAmount: item.paidAmount.toString(),
  }))

  return NextResponse.json({
    success: true,
    data: {
      items: serialized,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}
