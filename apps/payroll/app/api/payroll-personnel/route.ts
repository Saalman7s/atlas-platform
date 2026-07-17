import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma, Prisma } from '@/lib/db'

function getUniqueConstraintMessage(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return null
  }

  const target = Array.isArray(error.meta?.target) ? error.meta.target : []
  if (target.includes('nationalCode')) return 'پرسنلی با این کد ملی قبلاً ثبت شده است'
  if (target.includes('mobile')) return 'پرسنلی با این شماره موبایل قبلاً ثبت شده است'
  return 'اطلاعات وارد شده تکراری است'
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  
  // Lookup by nationalCode (for public lookup page)
  const nationalCode = searchParams.get('nationalCode')
  if (nationalCode) {
    const personnel = await prisma.payrollPersonnel.findFirst({
      where: { nationalCode: nationalCode.trim(), deletedAt: null },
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

  const deleted = searchParams.get('deleted') === 'true'
  const where = { ...contractFilter, ...statusFilter, ...searchFilter, deletedAt: deleted ? { not: null } : null }

  const [personnel, total] = await Promise.all([
    prisma.payrollPersonnel.findMany({
      where,
      include: {
        contract: { select: { id: true, name: true, city: true, province: true } },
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
  const firstName = String(body.firstName ?? '').trim()
  const lastName = String(body.lastName ?? '').trim()
  const nationalCode = String(body.nationalCode ?? '').trim()
  const mobile = String(body.mobile ?? '').trim()
  const personnelCode = String(body.personnelCode ?? '').trim()
  const contractId = String(body.contractId ?? '').trim()
  const { joinDate } = body

  if (!firstName || !lastName || !nationalCode || !personnelCode || !contractId) {
    return NextResponse.json({ error: 'فیلدهای الزامی خالی هستند' }, { status: 400 })
  }

  if (!/^\d{10}$/.test(nationalCode)) {
    return NextResponse.json({ error: 'کد ملی باید 10 رقم باشد' }, { status: 400 })
  }

  // Validate mobile format if provided
  if (mobile && !mobile.match(/^09\d{9}$/)) {
    return NextResponse.json({ error: 'شماره موبایل نامعتبر است' }, { status: 400 })
  }

  if (session.user.role === 'ORGANIZATION_ADMIN') {
    const contract = await prisma.payrollContract.findFirst({
      where: { id: contractId, managerUserId: session.user.id },
    })
    if (!contract) {
      return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
    }
  }

  const [existingNational, existingMobile, existingPersonnelCode] = await Promise.all([
    prisma.payrollPersonnel.findFirst({ where: { nationalCode, deletedAt: null } }),
    mobile ? prisma.payrollPersonnel.findFirst({ where: { mobile, deletedAt: null } }) : Promise.resolve(null),
    prisma.payrollPersonnel.findFirst({ where: { contractId, personnelCode, deletedAt: null } }),
  ])

  if (existingNational) {
    return NextResponse.json({ error: 'پرسنلی با این کد ملی قبلاً ثبت شده است' }, { status: 409 })
  }
  if (existingMobile) {
    return NextResponse.json({ error: 'پرسنلی با این شماره موبایل قبلاً ثبت شده است' }, { status: 409 })
  }
  if (existingPersonnelCode) {
    return NextResponse.json({ error: 'پرسنلی با این کد پرسنلی در این پیمان قبلاً ثبت شده است' }, { status: 409 })
  }

  try {
    const personnel = await prisma.payrollPersonnel.create({
      data: {
        firstName,
        lastName,
        nationalCode,
        mobile: mobile || null,
        personnelCode,
        contractId,
        joinDate: joinDate ? new Date(joinDate) : null,
      },
      include: { contract: { select: { id: true, name: true, city: true } } },
    })

    return NextResponse.json({ success: true, data: personnel }, { status: 201 })
  } catch (error) {
    const message = getUniqueConstraintMessage(error)
    if (message) {
      return NextResponse.json({ error: message }, { status: 409 })
    }
    throw error
  }
}
