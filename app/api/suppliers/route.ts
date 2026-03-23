import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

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

  const organizationId = getOrgFilter(user)

  const searchParams = req.nextUrl.searchParams
  const search = searchParams.get('search') ?? ''

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { code: { contains: search, mode: 'insensitive' as const } },
            { ownerName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const items = await db.supplier.findMany({ where, orderBy: { name: 'asc' } })
  return NextResponse.json({
    success: true,
    data: items.map((item) => ({ ...item, commissionRate: toDecimalString(item.commissionRate) })),
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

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
