import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { buildTextFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { FULL_ACCESS_ROLES, SUPPLIER_LIST_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const supplierSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  registrationNo: z.string().optional(),
  nationalId: z.string().optional(),
  ownerName: z.string().optional(),
  category: z.string().min(1),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  // طبق config/menu.ts «فروشگاه‌ها» برای مدیریت + خودِ SUPPLIER است — پرسنل نباید فهرست فروشگاه‌ها را ببیند
  if (!SUPPLIER_LIST_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)

  const organizationId = getOrgFilter(user)

  const searchParams = req.nextUrl.searchParams
  const search = searchParams.get('search') ?? ''
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')
  const category = searchParams.get('category') ?? ''
  const isActiveParam = searchParams.get('isActive')
  const isActive = isActiveParam === 'true' ? true : isActiveParam === 'false' ? false : undefined

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(category ? { category } : {}),
    ...(mergeSearchOr(buildTextFieldsOr(search, ['name', 'code', 'ownerName'])) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { _count: { select: { contracts: true } } },
    }),
    db.supplier.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((item) => ({ ...item, commissionRate: toDecimalString(item.commissionRate) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  // ساخت فروشگاه جدید فقط مدیریتی است — حتی خودِ SUPPLIER هم نمی‌تواند فروشگاه دیگری بسازد
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده — لطفاً یک سازمان انتخاب کنید', 400)

  const parsed = supplierSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const exists = await db.supplier.findUnique({
    where: { organizationId_code: { organizationId, code: parsed.data.code } },
  })
  if (exists) return jsonError('کد فروشگاه تکراری است', 409)

  const created = await db.supplier.create({
    data: { ...parsed.data, organizationId, commissionRate: parsed.data.commissionRate ?? 0 },
  })

  return NextResponse.json(
    { success: true, data: { ...created, commissionRate: toDecimalString(created.commissionRate) } },
    { status: 201 },
  )
}
