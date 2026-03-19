import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'
import { Prisma } from '@prisma/client'

function errRes(msg: string, status = 400) {
  return NextResponse.json({ success: false, error: msg }, { status })
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { searchParams } = req.nextUrl
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20')))
  const search = searchParams.get('search') ?? ''
  const status = searchParams.get('status') ?? ''
  const department = searchParams.get('department') ?? ''
  const employmentType = searchParams.get('employmentType') ?? ''
  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const sortOrder = (searchParams.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where: Prisma.PersonnelWhereInput = {
    deletedAt: null,
    ...(session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
      ? { organizationId: session.user.organizationId }
      : {}),
    ...(search ? {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { personnelCode: { contains: search, mode: 'insensitive' } },
        { nationalCode: { contains: search } },
        { mobile: { contains: search } },
      ],
    } : {}),
    ...(status ? { status: status as any } : {}),
    ...(department ? { department: { contains: department, mode: 'insensitive' } } : {}),
    ...(employmentType ? { employmentType: employmentType as any } : {}),
  }

  const validSortFields: Record<string, Prisma.PersonnelOrderByWithRelationInput> = {
    createdAt: { createdAt: sortOrder },
    lastName: { lastName: sortOrder },
    firstName: { firstName: sortOrder },
    personnelCode: { personnelCode: sortOrder },
    department: { department: sortOrder },
    status: { status: sortOrder },
    maxCredit: { maxCredit: sortOrder },
    employmentType: { employmentType: sortOrder },
  }

  const [items, total] = await Promise.all([
    db.personnel.findMany({
      where,
      orderBy: validSortFields[sortBy] ?? { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        personnelCode: true,
        nationalCode: true,
        firstName: true,
        lastName: true,
        mobile: true,
        department: true,
        position: true,
        employmentType: true,
        status: true,
        maxCredit: true,
        usedCredit: true,
        gender: true,
        organizationId: true,
        organization: { select: { name: true, code: true } },
        createdAt: true,
      },
    }),
    db.personnel.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map(p => ({ ...p, maxCredit: p.maxCredit.toString(), usedCredit: p.usedCredit.toString() })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const body = await req.json()
  const parsed = personnelFormSchema.safeParse(body)
  if (!parsed.success) return errRes(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const orgId = data.organizationId ?? session.user.organizationId
  if (!orgId) return errRes('سازمان مشخص نشده', 400)

  // Unique checks
  const [codeExists, natExists, mobileExists] = await Promise.all([
    db.personnel.findFirst({ where: { personnelCode: data.personnelCode, deletedAt: null } }),
    db.personnel.findFirst({ where: { nationalCode: data.nationalCode, organizationId: orgId, deletedAt: null } }),
    db.personnel.findFirst({ where: { mobile: data.mobile, deletedAt: null } }),
  ])
  if (codeExists) return errRes('این کد پرسنلی قبلاً ثبت شده است')
  if (natExists) return errRes('این کد ملی در سازمان شما قبلاً ثبت شده است')
  if (mobileExists) return errRes('این شماره موبایل قبلاً ثبت شده است')

  const personnel = await db.personnel.create({
    data: {
      personnelCode: data.personnelCode,
      nationalCode: data.nationalCode,
      firstName: data.firstName,
      lastName: data.lastName,
      fatherName: data.fatherName || null,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      gender: data.gender as any,
      mobile: data.mobile,
      phone: data.phone || null,
      email: data.email || null,
      department: data.department || null,
      position: data.position || null,
      employmentType: data.employmentType as any,
      employmentDate: data.employmentDate ? new Date(data.employmentDate) : null,
      bankName: data.bankName || null,
      bankAccount: data.bankAccount || null,
      shebaNumber: data.shebaNumber || null,
      address: data.address || null,
      postalCode: data.postalCode || null,
      city: data.city || null,
      province: data.province || null,
      status: data.status as any,
      maxCredit: data.maxCreditAmount,
      organizationId: orgId,
      createdById: session.user.id,
    },
  })

  return NextResponse.json({ success: true, data: { ...personnel, maxCredit: personnel.maxCredit.toString(), usedCredit: personnel.usedCredit.toString() } }, { status: 201 })
}
