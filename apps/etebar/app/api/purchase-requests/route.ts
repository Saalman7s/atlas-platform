import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { buildPersonRelationOr, buildSupplierRelationOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { getAvailableCredit } from '@/lib/utils/credit-calc'
import { z } from 'zod'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']
const SUPPLIER_ROLE = 'SUPPLIER'
const PERSONNEL_ROLE = 'PERSONNEL'

const createPurchaseRequestSchema = z.object({
  personnelId: z.string().min(1, 'شناسه پرسنل الزامی است'),
  supplierId: z.string().min(1, 'شناسه فروشگاه الزامی است'),
  requestDate: z.string().min(1, 'تاریخ درخواست الزامی است'),
  requestNote: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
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

  // For PERSONNEL role: auto-resolve their personnelId (ignores personnelId query param — always own)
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
  } else {
    const personnelIdParam = sp.get('personnelId') ?? ''
    if (personnelIdParam) personnelFilter = { personnelId: personnelIdParam }
  }

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status: status as any } : {}),
    ...(resolvedSupplierId ? { supplierId: resolvedSupplierId } : {}),
    ...personnelFilter,
    ...(mergeSearchOr(
      buildPersonRelationOr(search),
      buildSupplierRelationOr(search),
    ) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.purchaseRequest.findMany({
      where,
      include: {
        personnel: { 
          select: { 
            id: true, 
            firstName: true, 
            lastName: true, 
            personnelCode: true, 
            nationalCode: true, 
            monthlyLimit: true 
          } 
        },
        supplier: { select: { id: true, name: true, code: true } },
        termsSetBy: { select: { id: true, name: true } },
        completedBy: { select: { id: true, name: true } },
        rejectedBy: { select: { id: true, name: true } },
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
        monthAmount: item.monthAmount?.toString() ?? null,
        serviceFee: item.serviceFee?.toString() ?? null,
        personnel: {
          ...item.personnel,
          monthlyLimit: item.personnel.monthlyLimit.toString(),
        },
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const parsed = createPurchaseRequestSchema.safeParse(body)
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  }

  const { personnelId, supplierId, requestDate, requestNote } = parsed.data

  // بررسی دسترسی
  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  
  if (!isFullAccess && user.role === PERSONNEL_ROLE) {
    // پرسنل فقط می‌تواند برای خودش درخواست ثبت کند
    const personnelRecord = await db.personnel.findFirst({
      where: {
        id: personnelId,
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
    })
    if (!personnelRecord) {
      return jsonError('شما فقط می‌توانید برای خودتان درخواست ثبت کنید', 403)
    }
  }

  // دریافت اطلاعات پرسنل
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { 
      id: true, 
      organizationId: true, 
      firstName: true,
      lastName: true
    },
  })

  if (!personnel) {
    return jsonError('پرسنل یافت نشد', 404)
  }

  // بررسی اعتبار ماهیانه - از CreditRequest تأیید شده
  const latestCredit = await db.creditRequest.findFirst({
    where: { personnelId, status: 'APPROVED' },
    orderBy: { approvedAt: 'desc' },
    select: { monthlyLimit: true }
  })
  
  if (!latestCredit || Number(latestCredit.monthlyLimit) <= 0) {
    return jsonError('پرسنل فاقد اعتبار ماهیانه است', 400)
  }

  // محاسبه اعتبار باقیمانده
  const availableCredit = await getAvailableCredit(personnelId)
  if (availableCredit <= 0) {
    return jsonError('اعتبار باقیمانده کافی نیست', 400)
  }
  // بررسی وجود درخواست فعال
  const existing = await db.purchaseRequest.findFirst({
    where: { 
      personnelId, 
      supplierId, 
      status: { in: ['PENDING', 'TERMS_SET', 'CONFIRMED'] } 
    },
  })
  if (existing) {
    return NextResponse.json(
      {
        success: false,
        error: 'برای این پرسنل و فروشگاه قبلاً درخواست فعالی ثبت شده است',
        existingRequestId: existing.id,
        existingRequestStatus: existing.status,
      },
      { status: 400 },
    )
  }

  // ایجاد درخواست
  const created = await db.purchaseRequest.create({
    data: {
      organizationId: personnel.organizationId,
      personnelId,
      supplierId,
      requestDate: new Date(requestDate),
      requestNote: requestNote || null,
      createdById: user.id,
    },
    include: {
      personnel: { 
        select: { 
          id: true, 
          firstName: true, 
          lastName: true, 
          personnelCode: true,
          monthlyLimit: true
        } 
      },
      supplier: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json({ 
    success: true, 
    data: {
      ...created,
      personnel: {
        ...created.personnel,
        monthlyLimit: created.personnel.monthlyLimit.toString(),
      },
      availableCredit,
    }
  }, { status: 201 })
}
