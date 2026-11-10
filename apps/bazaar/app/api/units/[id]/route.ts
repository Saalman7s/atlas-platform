// Source: apps/bazaar/app/api/brands/[id]/route.ts (همان الگو)
// Q23=الف · Q25=الف · Q38=الف — اجرای سرور-ساید قوانین سیستمی/فروشگاهی
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { unitApiPatchSchema } from '../../../(protected)/units/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

// ── توابع خالص (قابل تست بدون mock) ─────────────────────────────────────────

export type PatchGuardResult =
  | { ok: true }
  | { ok: false; status: number; message: string }

/**
 * بررسی دسترسی PATCH روی یک ردیف Unit.
 * - واحد سیستمی: فقط isActive و note مجاز (Q38=الف)
 * - واحد سازمانی با کالای موجود: تغییر factorToBase ممنوع (§PACK A4)
 */
export function checkPatchGuards(
  unit: { isSystem: boolean },
  productCount: number,
  patch: Record<string, unknown>,
): PatchGuardResult {
  const LOCKED_FIELDS: (keyof typeof patch)[] = ['name', 'code', 'dimension', 'factorToBase', 'decimals']

  if (unit.isSystem) {
    const forbidden = LOCKED_FIELDS.filter((f) => f in patch)
    if (forbidden.length > 0) {
      return {
        ok: false,
        status: 422,
        message: 'نام و ضریب واحدهای سیستمی قابل تغییر نیست (Q38)',
      }
    }
  }

  // تغییر factorToBase واحد فروشگاهی وقتی کالا دارد → ۴۰۹ (§PACK A4)
  if (!unit.isSystem && productCount > 0 && 'factorToBase' in patch) {
    return {
      ok: false,
      status: 409,
      message: `این واحد به ${productCount} کالا متصل است و تغییر ضریب آن مقادیر ذخیره‌شده را خراب می‌کند. واحد تازه‌ای بسازید.`,
    }
  }

  return { ok: true }
}

export type DeleteGuardResult =
  | { ok: true }
  | { ok: false; status: number; message: string }

/**
 * بررسی دسترسی DELETE روی یک ردیف Unit.
 * - واحد سیستمی: هرگز (Q23=الف)
 * - واحد سازمانی با کالای موجود: ۴۰۹ (Q17 شکل پیشنهادی غیرفعال‌کردن)
 */
export function checkDeleteGuards(
  unit: { isSystem: boolean },
  productCount: number,
): DeleteGuardResult {
  if (unit.isSystem) {
    return { ok: false, status: 409, message: 'واحد سیستمی پاک‌شدنی نیست (Q23)' }
  }
  if (productCount > 0) {
    return {
      ok: false,
      status: 409,
      message: `این واحد به ${productCount} کالا متصل است و قابل حذف نیست. برای حذف از فهرست انتخاب، آن را غیرفعال کنید.`,
    }
  }
  return { ok: true }
}

// ── Route Handlers ────────────────────────────────────────────────────────────

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.unit.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('واحد یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = unitApiPatchSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // شمار کالاهای متصل
  const productCount = await db.product.count({
    where: { organizationId, OR: [{ unitId: id }, { secondaryUnitId: id }] },
  })

  const guard = checkPatchGuards(existing, productCount, data as Record<string, unknown>)
  if (!guard.ok) return jsonError(guard.message, guard.status)

  // بررسی یکتایی name (اگر تغییر داده)
  if (data.name !== undefined) {
    const sameName = await db.unit.findFirst({
      where: { organizationId, name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
    })
    if (sameName) return jsonError(`واحدی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
  }

  // بررسی یکتایی code (اگر تغییر داده)
  if (data.code !== undefined) {
    const sameCode = await db.unit.findFirst({
      where: { organizationId, code: { equals: data.code, mode: 'insensitive' }, id: { not: id } },
    })
    if (sameCode) return jsonError(`واحدی با کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)
  }

  try {
    const unit = await db.unit.update({ where: { id }, data })
    return NextResponse.json({ success: true, data: unit })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('کد یا نام واحد تکراری است', 409)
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
  const existing = await db.unit.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('واحد یافت نشد', 404)

  const productCount = await db.product.count({
    where: { organizationId, OR: [{ unitId: id }, { secondaryUnitId: id }] },
  })

  const guard = checkDeleteGuards(existing, productCount)
  if (!guard.ok) return jsonError(guard.message, guard.status)

  await db.unit.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
