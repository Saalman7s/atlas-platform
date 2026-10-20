// فاز ۲۱ — ویرایش و حذف گروه دارایی ثابت.
// کپی از: apps/bazaar/app/api/expense-categories/[id]/route.ts
//
// DELETE: اگر گروه دارایی ثبت‌شده داشته باشد رد می‌شود — عیناً الگوی expense-categories/[id]
// که حذف دسته‌ی «در استفاده» را رد می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const DEPRECIATION_METHOD_VALUES = ['STRAIGHT_LINE', 'DECLINING_BALANCE'] as const

const updateSchema = z.object({
  name: z.string().trim().min(1, 'نام گروه الزامی است').optional(),
  defaultMethod: z.enum(DEPRECIATION_METHOD_VALUES).optional(),
  defaultUsefulLifeYears: z.number().int('عمر مفید باید عدد صحیح باشد').min(1, 'عمر مفید باید بزرگ‌تر از صفر باشد').nullable().optional(),
  defaultAnnualRatePercent: z.number().int('نرخ سالانه باید عدد صحیح باشد').min(1, 'نرخ سالانه باید بزرگ‌تر از صفر باشد').max(100, 'نرخ سالانه نمی‌تواند از ۱۰۰٪ بیشتر شود').nullable().optional(),
  taxTableRef: z.string().trim().nullable().optional(),
  /** شناسهٔ ردیف جدول مادهٔ ۱۴۹ — null برای پاک‌کردن انتخاب (کارت ۲۹) */
  taxRateId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.assetGroup.findFirst({
    where: { id, organizationId },
    select: { id: true },
  })
  if (!existing) return jsonError('گروه دارایی یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // اعتبارسنجی taxRateId — باید در جدول مادهٔ ۱۴۹ وجود داشته باشد (null = پاک‌کردن)
  if (parsed.data.taxRateId !== undefined && parsed.data.taxRateId !== null) {
    const rateExists = await db.taxDepreciationRate.findUnique({
      where: { id: parsed.data.taxRateId },
      select: { id: true },
    })
    if (!rateExists) return jsonError('ردیف جدول استهلاکات مادهٔ ۱۴۹ یافت نشد', 400)
  }

  // چک یکتایی نام — نام جدید نباید با گروه دیگری تداخل داشته باشد
  if (parsed.data.name !== undefined) {
    const dup = await db.assetGroup.findFirst({
      where: { organizationId, name: parsed.data.name, NOT: { id } },
      select: { id: true },
    })
    if (dup) return jsonError('گروهی با این نام از قبل هست', 409)
  }

  const group = await db.assetGroup.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.defaultMethod !== undefined ? { defaultMethod: parsed.data.defaultMethod } : {}),
      ...(parsed.data.defaultUsefulLifeYears !== undefined
        ? { defaultUsefulLifeYears: parsed.data.defaultUsefulLifeYears }
        : {}),
      ...(parsed.data.defaultAnnualRatePercent !== undefined
        ? { defaultAnnualRatePercent: parsed.data.defaultAnnualRatePercent }
        : {}),
      ...(parsed.data.taxTableRef !== undefined
        ? { taxTableRef: parsed.data.taxTableRef?.trim() || null }
        : {}),
      ...(parsed.data.taxRateId !== undefined ? { taxRateId: parsed.data.taxRateId } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
  })

  return NextResponse.json({ success: true, data: group })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.assetGroup.findFirst({
    where: { id, organizationId },
    select: { id: true, _count: { select: { assets: true } } },
  })
  if (!existing) return jsonError('گروه دارایی یافت نشد', 404)

  // 🔴 اگر دارایی‌ای به این گروه متصل باشد حذف رد می‌شود — عیناً الگوی expense-categories/[id]
  if (existing._count.assets > 0) {
    return jsonError(
      'این گروه دارایی ثبت‌شده دارد — ابتدا دارایی‌ها را به گروه دیگری منتقل کنید یا حذفشان کنید',
      409,
    )
  }

  await db.assetGroup.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
