// فاز ۱۷ گام ۵ — تنظیمات تقسیم سود (مدل ProfitShareSetting).
//
// ⚠️ تلهٔ ۶-۸: تنظیمات سرمایه فقط ADMIN/SUPER_ADMIN. همهٔ متدها پشت `requireAdmin`‌اند.
// ⚠️ تنظیمات جدید روی دوره‌های **بسته** اثر ندارند — اسنپ‌شات آن دوره‌ها منجمد است
// (BRIEF ت۶). درصدها از دوره‌ی بعد از بستن اعمال می‌شوند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { validateProfitShares } from '@/lib/capital/share-settings'

const updateSchema = z.object({
  capitalSharePercent: z.number().int().min(0).max(100),
  lossBearing: z.enum(['CAPITAL_ONLY', 'SAME_AS_PROFIT']),
  retainedProfitEarnsCapitalReturn: z.boolean(),
})

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const row = await db.profitShareSetting.findUnique({ where: { organizationId } })

  if (!row) {
    // هیچ ردیفی seeded نمی‌شود (کارت ۰۱: no seeded row). مقادیر پیش‌فرض برگردانده
    // می‌شوند بدون اینکه ردیفی ساخته شود — ساخت ردیف فقط در PUT رخ می‌دهد.
    return NextResponse.json({
      success: true,
      data: {
        exists: false,
        capitalSharePercent: 40,
        lossBearing: 'CAPITAL_ONLY',
        retainedProfitEarnsCapitalReturn: true,
      },
    })
  }

  return NextResponse.json({
    success: true,
    data: {
      exists: true,
      capitalSharePercent: row.capitalSharePercent,
      lossBearing: row.lossBearing,
      retainedProfitEarnsCapitalReturn: row.retainedProfitEarnsCapitalReturn,
    },
  })
}

export async function PUT(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'داده‌های ورودی نامعتبر'
    return jsonError(msg, 400)
  }

  const { capitalSharePercent, lossBearing, retainedProfitEarnsCapitalReturn } = parsed.data

  // اعتبارسنجی قاعدهٔ Σ = ۱۰۰ — تنها پیاده‌سازی این قاعده در validateProfitShares است
  // (کارت ۰۳). هرگز اینجا دوباره پیاده‌سازی نمی‌شود.
  const activePartners = await db.stakeholder.findMany({
    where: { organizationId, kind: 'PARTNER', isActive: true },
    select: { managementSharePercent: true },
  })
  const validationError = validateProfitShares(activePartners, capitalSharePercent)
  if (validationError) {
    return jsonError(validationError, 422)
  }

  const row = await db.profitShareSetting.upsert({
    where: { organizationId },
    create: { organizationId, capitalSharePercent, lossBearing, retainedProfitEarnsCapitalReturn },
    update: { capitalSharePercent, lossBearing, retainedProfitEarnsCapitalReturn },
  })

  return NextResponse.json({
    success: true,
    data: {
      exists: true,
      capitalSharePercent: row.capitalSharePercent,
      lossBearing: row.lossBearing,
      retainedProfitEarnsCapitalReturn: row.retainedProfitEarnsCapitalReturn,
    },
  })
}
