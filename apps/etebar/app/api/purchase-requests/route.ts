import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { purchaseRequestFormSchema, purchaseRequestPersonnelSchema } from '@/lib/validations/introduction-request'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']
const SUPPLIER_ROLE = 'SUPPLIER'
const PERSONNEL_ROLE = 'PERSONNEL'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '20')
  const status = sp.get('status') ?? ''
  const search = sp.get('search') ?? ''
  const supplierId = sp.get('supplierId') ?? ''

  // For SUPPLIER role: auto-resolve their supplierId
  let resolvedSupplierId = supplierId
  if (user.role === SUPPLIER_ROLE && !supplierId) {
    if (user.phone) {
      const supplierRecord = await db.supplier.findFirst({
        where: {
          OR: [{ mobile: user.phone }, { phone: user.phone }],
          isActive: true,
        },
        select: { id: true },
      })
      if (supplierRecord) resolvedSupplierId = supplierRecord.id
    }
  }

  // For PERSONNEL role: auto-resolve their personnelId
  let personnelFilter: { personnelId?: string } = {}
  if (user.role === PERSONNEL_ROLE) {
    const personnelRecord = await db.personnel.findFirst({
      where: {
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
      select: { id: true },
    })
    if (personnelRecord) personnelFilter = { personnelId: personnelRecord.id }
  }

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status: status as any } : {}),
    ...(resolvedSupplierId ? { supplierId: resolvedSupplierId } : {}),
    ...personnelFilter,
    ...(search ? {
      OR: [
        { personnel: { firstName: { contains: search, mode: 'insensitive' as const } } },
        { personnel: { lastName: { contains: search, mode: 'insensitive' as const } } },
        { personnel: { personnelCode: { contains: search, mode: 'insensitive' as const } } },
        { supplier: { name: { contains: search, mode: 'insensitive' as const } } },
      ],
    } : {}),
  }

  const [items, total] = await Promise.all([
    db.purchaseRequest.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, organizationalUnitId: true } },
        supplier: { select: { id: true, name: true, code: true } },
        creditRequest: { select: { id: true, monthlyLimit: true, status: true } },
        introductions: { select: { id: true, introNumber: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.purchaseRequest.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((item) => ({
        ...item,
        totalAmount: item.totalAmount?.toString() ?? null,
        downPayment: item.downPayment?.toString() ?? null,
        installmentValue: item.installmentValue?.toString() ?? null,
        creditRequest: item.creditRequest
          ? { ...item.creditRequest, monthlyLimit: item.creditRequest.monthlyLimit.toString() }
          : null,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)

  if (isFullAccess) {
    const parsed = purchaseRequestFormSchema.safeParse(body)
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
    const { personnelId, supplierId, creditRequestId, requestNote } = parsed.data

    const credit = await db.creditRequest.findFirst({
      where: { id: creditRequestId, personnelId, status: 'APPROVED' },
      select: { id: true, organizationId: true },
    })
    if (!credit) return jsonError('اعتبار تأییدشده‌ای برای این پرسنل یافت نشد', 404)

    const existing = await db.purchaseRequest.findFirst({
      where: { creditRequestId, supplierId, status: { in: ['PENDING', 'TERMS_SET', 'PERSONNEL_CONFIRMED', 'DELIVERED'] } },
    })
    if (existing) return jsonError('برای این اعتبار و فروشگاه قبلاً درخواست فعالی ثبت شده است', 400)

    const created = await db.purchaseRequest.create({
      data: {
        organizationId: credit.organizationId,
        personnelId,
        supplierId,
        creditRequestId,
        requestNote: requestNote || null,
        createdById: user.id,
      },
    })
    return NextResponse.json({ success: true, data: created }, { status: 201 })
  }

  // پرسنل
  const parsed = purchaseRequestPersonnelSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
    select: { id: true, organizationId: true },
  })
  if (!personnel) return jsonError('رکورد پرسنلی برای حساب شما یافت نشد — با مدیریت تماس بگیرید', 404)

  const { supplierId, creditRequestId, requestNote } = parsed.data

  const credit = await db.creditRequest.findFirst({
    where: { id: creditRequestId, personnelId: personnel.id, status: 'APPROVED' },
  })
  if (!credit) return jsonError('اعتبار تأییدشده‌ای یافت نشد', 404)

  const existing = await db.purchaseRequest.findFirst({
    where: { creditRequestId, supplierId, status: { in: ['PENDING', 'TERMS_SET', 'PERSONNEL_CONFIRMED', 'DELIVERED'] } },
  })
  if (existing) return jsonError('برای این اعتبار و فروشگاه قبلاً درخواست فعالی ثبت شده است', 400)

  const created = await db.purchaseRequest.create({
    data: {
      organizationId: personnel.organizationId,
      personnelId: personnel.id,
      supplierId,
      creditRequestId,
      requestNote: requestNote || null,
      createdById: user.id,
    },
  })
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
