import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  
  // Lookup by nationalCode (for public lookup page)
  const nationalCode = searchParams.get('nationalCode')
  if (nationalCode) {
    const personnel = await prisma.payrollPersonnel.findUnique({
      where: { nationalCode, deletedAt: null },
      include: {
        contract: { select: { id: true, name: true, contractNumber: true, province: true, city: true } },
        payrollItems: {
          include: { monthlyPayroll: true },
          orderBy: [
            { monthlyPayroll: { year: 'desc' } },
            { monthlyPayroll: { month: 'desc' } },
          ],
        },
      },
    })
    if (!personnel) return NextResponse.json({ error: 'پرسنلی با این کد ملی یافت نشد' }, { status: 404 })
    return NextResponse.json({ success: true, data: personnel })
  }
  
  const contractId = searchParams.get('contractId')
  const search = searchParams.get('search')
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const skip = (page - 1) * limit

  let contractFilter: object = contractId ? { contractId } : {}
  if (session.user.role === 'ORGANIZATION_ADMIN') {
    const myContracts = await prisma.payrollContract.findMany({
      where: { managerUserId: session.user.id },
      select: { id: true },
    })
    const contractIds = myContracts.map((c) => c.id)
    contractFilter = { contractId: { in: contractIds } }
  }

  const statusFilter =
    status === 'active' ? { isActive: true }
    : status === 'inactive' ? { isActive: false }
    : {}

  const searchFilter = search
    ? {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' as const } },
          { lastName: { contains: search, mode: 'insensitive' as const } },
          { nationalCode: { contains: search } },
          { personnelCode: { contains: search } },
        ],
      }
    : {}

  const where = { ...contractFilter, ...statusFilter, ...searchFilter, deletedAt: null }

  const [personnel, total] = await Promise.all([
    prisma.payrollPersonnel.findMany({
      where,
      include: {
        contract: { select: { id: true, name: true, city: true } },
        _count: { 
          select: { 
            payrollItems: true 
          } 
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payrollPersonnel.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: personnel,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { firstName, lastName, nationalCode, mobile, personnelCode, contractId, joinDate } = body

  if (!firstName || !lastName || !nationalCode || !mobile || !personnelCode || !contractId || !joinDate) {
    return NextResponse.json({ error: 'تمام فیلدها الزامی هستند' }, { status: 400 })
  }

  if (session.user.role === 'ORGANIZATION_ADMIN') {
    const contract = await prisma.payrollContract.findFirst({
      where: { id: contractId, managerUserId: session.user.id },
    })
    if (!contract) {
      return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
    }
  }

  const [existingNational, existingMobile] = await Promise.all([
    prisma.payrollPersonnel.findUnique({ where: { nationalCode, deletedAt: null } }),
    prisma.payrollPersonnel.findUnique({ where: { mobile, deletedAt: null } }),
  ])

  if (existingNational) {
    return NextResponse.json({ error: 'پرسنلی با این کد ملی قبلاً ثبت شده است' }, { status: 409 })
  }
  if (existingMobile) {
    return NextResponse.json({ error: 'پرسنلی با این شماره موبایل قبلاً ثبت شده است' }, { status: 409 })
  }

  const personnel = await prisma.payrollPersonnel.create({
    data: {
      firstName,
      lastName,
      nationalCode,
      mobile,
      personnelCode,
      contractId,
      joinDate: new Date(joinDate),
    },
    include: { contract: { select: { id: true, name: true, city: true } } },
  })

  return NextResponse.json({ success: true, data: personnel }, { status: 201 })
}
