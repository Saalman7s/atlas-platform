import { NextRequest, NextResponse } from 'next/server'
import { numberToPersianWords } from '@atlas/print'
import { db } from '@/lib/db'
import { introductionFormSchema } from '@/lib/validations/introduction'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import {
  buildPersonRelationOr,
  buildSupplierRelationOr,
  buildTextFieldsOr,
  mergeSearchOr,
} from '@/lib/search/prisma-search'
import { generateArchiveCode, ARCHIVE_SUBJECTS } from '@/lib/utils/archive-code'
import { getAvailableCredit } from '@/lib/utils/credit-calc'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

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
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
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
    ...(mergeSearchOr(
      buildTextFieldsOr(search, ['introNumber']),
      buildPersonRelationOr(search),
      buildSupplierRelationOr(search),
    ) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.introduction.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
        supplier: { select: { id: true, name: true, code: true } },
        purchaseRequest: { select: { id: true, status: true } },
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
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده — لطفاً از هدر یک سازمان فعال انتخاب کنید', 400)

  const parsed = introductionFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  // بررسی purchaseRequestId (اجباری در flow جدید)
  if (parsed.data.purchaseRequestId) {
    const pr = await db.purchaseRequest.findFirst({
      where: { id: parsed.data.purchaseRequestId, organizationId },
      include: { introduction: true },
    })
    if (!pr) return jsonError('درخواست خرید اعتباری یافت نشد', 404)
    if (pr.status !== 'PENDING') {
      return jsonError('فقط درخواست‌های در انتظار می‌توانند معرفی‌نامه بگیرند', 400)
    }
    if (pr.introduction) {
      return jsonError('این درخواست قبلاً معرفی‌نامه دریافت کرده است', 409)
    }
  }

  // تولید خودکار introNumber اگر ارائه نشده
  let introNumber = parsed.data.introNumber
  if (!introNumber) {
    introNumber = await generateArchiveCode(organizationId, ARCHIVE_SUBJECTS.INTRODUCTION)
  }

  // محاسبه monthlyLimit اگر ارائه نشده (اعتبار باقیمانده)
  let monthlyLimit = parsed.data.monthlyLimit
  if (!monthlyLimit && parsed.data.purchaseRequestId) {
    const availableCredit = await getAvailableCredit(parsed.data.personnelId)
    if (availableCredit <= 0) {
      return jsonError('پرسنل اعتبار کافی ندارد', 400)
    }
    monthlyLimit = availableCredit
  }

  // محاسبه expiryDate اگر ارائه نشده (+14 روز)
  let expiryDate = parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null
  if (!expiryDate && parsed.data.purchaseRequestId) {
    const issueDate = new Date()
    expiryDate = new Date(issueDate)
    expiryDate.setDate(expiryDate.getDate() + 14)
  }

  if (!monthlyLimit || !expiryDate) {
    return jsonError('سقف ماهانه و تاریخ انقضا الزامی است', 400)
  }

  const created = await db.introduction.create({
    data: {
      organizationId,
      personnelId: parsed.data.personnelId,
      supplierId: parsed.data.supplierId,
      purchaseRequestId: parsed.data.purchaseRequestId || null,
      contractId: parsed.data.contractId || null,
      introNumber,
      monthlyLimit,
      monthlyLimitText: numberToPersianWords(monthlyLimit),
      expiryDate,
      note: parsed.data.note || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({
    success: true,
    data: serialize(created),
  }, { status: 201 })
}
