import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { buildTextFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const schema = z.object({
  title: z.string().min(2),
  amount: z.number().min(1),
  category: z.enum(['ADVERTISING', 'OFFICE', 'SALARY', 'RENT', 'UTILITIES', 'TRANSPORTATION', 'SUPPLIES', 'MAINTENANCE', 'INSURANCE', 'TAX', 'OTHER']),
  expenseDate: z.string().min(1),
  description: z.string().optional().or(z.literal('')),
  receiptNumber: z.string().optional().or(z.literal('')),
  supplierId: z.string().optional().or(z.literal('')),
  contractId: z.string().optional().or(z.literal('')),
  bankName: z.string().max(100).optional().or(z.literal('')),
  bankAccount: z.string().max(50).optional().or(z.literal('')),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '10')
  const search = sp.get('search') ?? ''
  const category = sp.get('category') ?? ''
  const supplierId = sp.get('supplierId') ?? ''
  const sortBy = sp.get('sortBy') ?? 'expenseDate'
  const sortOrder = (sp.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where: any = {
    ...(organizationId ? { organizationId } : {}),
    ...(category ? { category } : {}),
    ...(supplierId ? { supplierId } : {}),
    ...(mergeSearchOr(buildTextFieldsOr(search, ['title', 'receiptNumber'])) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.expense.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true } },
        contract: { select: { id: true, contractNumber: true, title: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.expense.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((item) => ({ ...item, amount: toDecimalString(item.amount) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)

  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.expense.create({
    data: {
      organizationId,
      title: data.title,
      amount: data.amount,
      category: data.category,
      expenseDate: new Date(data.expenseDate),
      description: data.description || null,
      receiptNumber: data.receiptNumber || null,
      supplierId: data.supplierId || null,
      contractId: data.contractId || null,
      createdById: user.id,
      bankName: data.bankName || null,
      bankAccount: data.bankAccount || null,
    },
  })

  return NextResponse.json({ success: true, data: { ...created, amount: toDecimalString(created.amount) } }, { status: 201 })
}
