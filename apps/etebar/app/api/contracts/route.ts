import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createContractSchema } from '@/lib/validations/contract'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import {
  buildSupplierRelationOr,
  buildTextFieldsOr,
  mergeSearchOr,
} from '@/lib/search/prisma-search'
import { ContractType, ContractStatus } from '@/lib/db'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serialize(item: Record<string, unknown> & { fixedFee: any; variableRate: any; advertisingFee: any; maxMonthlyCredit: any }) {
  return {
    ...item,
    fixedFee: toDecimalString(item.fixedFee),
    variableRate: toDecimalString(item.variableRate),
    advertisingFee: toDecimalString(item.advertisingFee),
    maxMonthlyCredit: toDecimalString(item.maxMonthlyCredit),
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const { searchParams } = req.nextUrl
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '10')
  const search = searchParams.get('search') ?? ''
  const type = searchParams.get('type') ?? ''
  const status = searchParams.get('status') ?? ''
  const supplierId = searchParams.get('supplierId') ?? ''
  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const sortOrder = (searchParams.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(type ? { type: type as ContractType } : {}),
    ...(status ? { status: status as ContractStatus } : {}),
    ...(supplierId ? { supplierId } : {}),
    ...(mergeSearchOr(
      buildTextFieldsOr(search, ['contractNumber', 'title']),
      buildSupplierRelationOr(search),
    ) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.contract.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true, code: true, category: true } },
        _count: { select: { introductions: true, expenses: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.contract.count({ where }),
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
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

    const parsed = createContractSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.contract.create({
    data: {
      organizationId,
      supplierId: data.supplierId,
      contractNumber: data.contractNumber,
      title: data.title,
      type: data.type,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      fixedFee: data.fixedFee,
      variableRate: data.variableRate,
      advertisingFee: data.advertisingFee,
      maxMonthlyCredit: data.maxMonthlyCredit,
      description: data.description || null,
      terms: data.terms || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
