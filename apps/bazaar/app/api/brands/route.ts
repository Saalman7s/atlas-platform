// Source: apps/bazaar/app/api/categories/route.ts (همان الگو، بدون درخت)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { brandApiSchema } from '../../(protected)/brands/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  // بدون صفحه‌بندی — تعداد برندهای هر سازمان معمولاً کم است (مثل دسته‌بندی‌ها)
  const items = await db.brand.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
  })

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

  const parsed = brandApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // بررسی تکراری بودن بر اساس نام، نه اسلاگ — نام‌های فارسی چون ASCII ندارند به یک اسلاگ
  // تصادفی متفاوت می‌افتند (نگاه کنید به slugify در lib/api-helpers.ts)، پس دو برند هم‌نام فارسی
  // هرگز در اسلاگ برخورد نمی‌کنند و این تنها راه واقعی تشخیص تکراری بودن است.
  const existing = await db.brand.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' } },
  })
  if (existing) return jsonError(`برند با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  // بررسی تکراری بودن code (اگر داده شده)
  if (data.code) {
    const existingCode = await db.brand.findFirst({
      where: { organizationId, code: { equals: data.code, mode: 'insensitive' } },
    })
    if (existingCode) return jsonError(`برندی با کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)
  }

  const slug = slugify(data.name)

  try {
    const brand = await db.brand.create({
      data: {
        organizationId,
        name: data.name,
        slug,
        code: data.code ?? null,
        isActive: data.isActive ?? true,
        note: data.note ?? null,
      },
    })
    return NextResponse.json({ success: true, data: brand }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`برند با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
