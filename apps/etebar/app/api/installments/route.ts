import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import {
  buildPersonRelationOr,
  buildSupplierRelationOr,
  buildTextFieldsOr,
  mergeSearchOr,
} from '@/lib/search/prisma-search'
import { ensureInstallmentSchemaCompat } from '@/lib/db-installment-compat'
import { calcInstallmentBreakdown } from '@/lib/utils/installment-calc'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const createSchema = z.object({
  personnelId: z.string().min(1),
  supplierId: z.string().min(1),
  introductionId: z.string().optional(),
  invoiceNumber: z.string().min(1),
  invoiceDate: z.string().min(1),
  totalAmount: z.number().min(1),
  downPayment: z.number().min(0).default(0),
  remainingAmount: z.number().min(0),
  installmentCount: z.number().int().min(1),
  description: z.string().optional().or(z.literal('')),
})

function serialize(item: any) {
  return {
    ...item,
    totalAmount: toDecimalString(item.totalAmount),
    downPayment: toDecimalString(item.downPayment),
    remainingAmount: toDecimalString(item.remainingAmount),
    installmentValue: toDecimalString(item.installmentValue),
    monthAmount: toDecimalString(item.monthAmount),
    paidAmount: toDecimalString(item.paidAmount),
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
  const limit = parseInt(sp.get('limit') ?? '20')
  const status = sp.get('status') ?? ''
  const search = sp.get('search') ?? ''
  const supplierId = sp.get('supplierId') ?? ''
  const overdue = sp.get('overdue') === 'true'

  const where: any = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status } : {}),
    ...(supplierId ? { supplierId } : {}),
    ...(overdue ? { status: { in: ['OVERDUE', 'PENDING'] }, invoiceDate: { lt: new Date() } } : {}),
    ...(mergeSearchOr(
      buildPersonRelationOr(search),
      buildTextFieldsOr(search, ['invoiceNumber']),
      buildSupplierRelationOr(search),
    ) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.installment.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
        supplier: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.installment.count({ where }),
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
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = createSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { installmentValue, monthAmount } = calcInstallmentBreakdown(
    parsed.data.remainingAmount,
    parsed.data.installmentCount,
  )

  await ensureInstallmentSchemaCompat()

  const created = await db.installment.create({
    data: {
      organizationId,
      ...parsed.data,
      invoiceDate: new Date(parsed.data.invoiceDate),
      description: parsed.data.description || null,
      installmentValue,
      monthAmount,
      createdById: user.id,
    },
  })
  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
