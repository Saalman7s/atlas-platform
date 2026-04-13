import { NextRequest, NextResponse } from 'next/server'
import { numberToPersianWords } from '@atlas/print'
import { db } from '@/lib/db'
import { introductionFormSchema } from '@/lib/validations/introduction'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

function serialize(item: Record<string, unknown> & { monthlyLimit: { toString(): string }; usedAmount: { toString(): string } }) {
  return {
    ...item,
    monthlyLimit: toDecimalString(item.monthlyLimit),
    usedAmount: toDecimalString(item.usedAmount),
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '10')
  const status = sp.get('status') ?? ''
  const search = sp.get('search') ?? ''
  const sortBy = ['createdAt', 'introNumber', 'monthlyLimit', 'issueDate', 'expiryDate'].includes(sp.get('sortBy') ?? '')
    ? (sp.get('sortBy') as 'createdAt' | 'introNumber' | 'monthlyLimit' | 'issueDate' | 'expiryDate')
    : 'createdAt'
  const sortOrder = (sp.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status: status as 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED' } : {}),
    ...(search ? {
      OR: [
        { introNumber: { contains: search, mode: 'insensitive' as const } },
        { personnel: { firstName: { contains: search, mode: 'insensitive' as const } } },
        { personnel: { lastName: { contains: search, mode: 'insensitive' as const } } },
        { personnel: { personnelCode: { contains: search, mode: 'insensitive' as const } } },
        { supplier: { name: { contains: search, mode: 'insensitive' as const } } },
      ],
    } : {}),
  }

  const [items, total] = await Promise.all([
    db.introduction.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
        supplier: { select: { id: true, name: true, code: true } },
        creditRequest: { select: { id: true, status: true, monthlyLimit: true } },
        contract: { select: { id: true, contractNumber: true, title: true } },
        _count: { select: { installments: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.introduction.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map(serialize),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده — لطفاً از هدر یک سازمان فعال انتخاب کنید', 400)

  const parsed = introductionFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const request = await db.creditRequest.findFirst({
    where: { id: parsed.data.creditRequestId, organizationId, status: 'APPROVED' },
  })
  if (!request) return jsonError('درخواست اعتبار معتبر نیست', 404)

  const existing = await db.introduction.findFirst({
    where: { creditRequestId: parsed.data.creditRequestId, organizationId },
    select: { id: true },
  })
  if (existing) return jsonError('برای این درخواست قبلا معرفی‌نامه ثبت شده است', 400)

  const created = await db.introduction.create({
    data: {
      organizationId,
      personnelId: parsed.data.personnelId,
      supplierId: parsed.data.supplierId,
      contractId: parsed.data.contractId || null,
      creditRequestId: parsed.data.creditRequestId,
      introNumber: parsed.data.introNumber,
      monthlyLimit: parsed.data.monthlyLimit,
      monthlyLimitText: numberToPersianWords(parsed.data.monthlyLimit),
      expiryDate: new Date(parsed.data.expiryDate),
      note: parsed.data.note || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({
    success: true,
    data: serialize(created),
  }, { status: 201 })
}
