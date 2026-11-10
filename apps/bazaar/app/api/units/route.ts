// Source: apps/bazaar/app/api/brands/route.ts (همان الگو — یک جدول per-organization)
// Q23=الف (۹ واحد سیستمی + افزودن آزاد) · Q25=الف (dimension+factorToBase اجباری)
// Q26=الف (decimals) · Q38=الف (isSystem قفل)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { unitApiPostSchema } from '../../(protected)/units/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // بدون صفحه‌بندی — تعداد واحدهای هر سازمان کم است (مثل برندها و دسته‌بندی‌ها)
  const rows = await db.unit.findMany({
    where: { organizationId },
    orderBy: [{ dimension: 'asc' }, { factorToBase: 'asc' }],
  })

  // شمار کالاهایی که این واحد را دارند (unitId یا secondaryUnitId)
  const countMap: Record<string, number> = {}
  await Promise.all(
    rows.map(async (u) => {
      const n = await db.product.count({
        where: { organizationId, OR: [{ unitId: u.id }, { secondaryUnitId: u.id }] },
      })
      countMap[u.id] = n
    }),
  )

  const items = rows.map((u) => ({ ...u, productCount: countMap[u.id] ?? 0 }))

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  // مرز چندمستأجری: organizationId همیشه از سشن می‌آید، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = unitApiPostSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // بررسی یکتایی name
  const sameName = await db.unit.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' } },
  })
  if (sameName) return jsonError(`واحدی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  // بررسی یکتایی code
  const sameCode = await db.unit.findFirst({
    where: { organizationId, code: { equals: data.code, mode: 'insensitive' } },
  })
  if (sameCode) return jsonError(`واحدی با کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)

  try {
    const unit = await db.unit.create({
      data: {
        organizationId,
        code: data.code,
        name: data.name,
        dimension: data.dimension,
        factorToBase: data.factorToBase,
        decimals: data.decimals,
        note: data.note ?? null,
        // isSystem هرگز از بیرون نمی‌آید — schema آن را strip می‌کند
        isSystem: false,
        isActive: true,
      },
    })
    return NextResponse.json({ success: true, data: unit }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('کد یا نام واحد تکراری است', 409)
    }
    throw error
  }
}
