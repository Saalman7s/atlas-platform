// Source: apps/bazaar/app/api/categories/[id]/route.ts (همان الگو، بدون بررسی درخت)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { brandApiSchema } from '../../../(protected)/brands/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.brand.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('برند یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = brandApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // بررسی تکراری بودن بر اساس نام، نه اسلاگ (دلیل در apps/bazaar/app/api/brands/route.ts)
  const conflicting = await db.brand.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
  })
  if (conflicting) return jsonError(`برند با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  // بررسی تکراری بودن code (اگر داده شده و تغییر کرده)
  if (data.code) {
    const existingCode = await db.brand.findFirst({
      where: { organizationId, code: { equals: data.code, mode: 'insensitive' }, id: { not: id } },
    })
    if (existingCode) return jsonError(`برندی با کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)
  }

  const slug = slugify(data.name)

  try {
    const brand = await db.brand.update({
      where: { id },
      data: {
        name: data.name,
        slug,
        code: data.code ?? null,
        isActive: data.isActive ?? undefined,
        note: data.note ?? null,
      },
    })
    return NextResponse.json({ success: true, data: brand })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`برند با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.brand.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('برند یافت نشد', 404)

  // مثل حذف دسته‌بندی: حذف را برای برندهای دارای محصول مسدود می‌کنیم به‌جای null کردن خودکار FK
  const productCount = await db.product.count({ where: { organizationId, brandId: id } })
  if (productCount > 0) {
    return jsonError(
      `این برند به ${productCount} کالا متصل است و قابل حذف نیست. ابتدا کالاها را به برند دیگری منتقل کنید.`,
      409,
    )
  }

  await db.brand.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
