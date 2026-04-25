import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const where =
    session.user.role === 'ORGANIZATION_ADMIN'
      ? { managerUserId: session.user.id }
      : {}

  const contracts = await prisma.payrollContract.findMany({
    where,
    include: {
      managerUser: { select: { name: true, email: true } },
      _count: { select: { personnel: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: contracts })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name, contractNumber, province, city, startDate, endDate, managerUserId } = body

  if (!name || !startDate) {
    return NextResponse.json({ error: 'name و startDate الزامی هستند' }, { status: 400 })
  }

  const contract = await prisma.payrollContract.create({
    data: {
      name,
      contractNumber: contractNumber || null,
      province: province || null,
      city,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      managerUserId: managerUserId || null,
    },
  })

  return NextResponse.json({ success: true, data: contract }, { status: 201 })
}
