// فاز ۲۱ — گروه دارایی ثابت (مرجع دو‌بُعدی: name + پیش‌فرض روش استهلاک).
// کپی از: apps/bazaar/app/api/expense-categories/route.ts
//
// 🔴 هیچ ردیفی seed نمی‌شود (بند ۳-۱ spec): جدول مادهٔ ۱۴۹ مالیاتی در این مخزن موجود
// نیست و نرخ حدسی از نبودِ نرخ بدتر است. کاربر گروه‌ها را می‌سازد.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const DEPRECIATION_METHOD_VALUES = ['STRAIGHT_LINE', 'DECLINING_BALANCE'] as const

const createSchema = z.object({
  name: z.string().trim().min(1, 'نام گروه الزامی است'),
  defaultMethod: z.enum(DEPRECIATION_METHOD_VALUES).optional(),
  /** برای STRAIGHT_LINE — عدد صحیح مثبت */
  defaultUsefulLifeYears: z.number().int('عمر مفید باید عدد صحیح باشد').min(1, 'عمر مفید باید بزرگ‌تر از صفر باشد').nullable().optional(),
  /** برای DECLINING_BALANCE — نرخ سالانه در بازهٔ (۰، ۱۰۰] */
  defaultAnnualRatePercent: z.number().int('نرخ سالانه باید عدد صحیح باشد').min(1, 'نرخ سالانه باید بزرگ‌تر از صفر باشد').max(100, 'نرخ سالانه نمی‌تواند از ۱۰۰٪ بیشتر شود').nullable().optional(),
  /** متن آزاد ارجاع مادهٔ ۱۴۹ — ارجاع، نه محاسبه */
  taxTableRef: z.string().trim().nullable().optional(),
  /** شناسهٔ ردیف جدول مادهٔ ۱۴۹ — اختیاری (کارت ۲۹) */
  taxRateId: z.string().nullable().optional(),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // پیش‌فرض فقط فعال‌ها؛ `?all=1` برای صفحهٔ مدیریت
  const includeInactive = req.nextUrl.searchParams.get('all') === '1'

  const items = await db.assetGroup.findMany({
    where: { organizationId, ...(includeInactive ? {} : { isActive: true }) },
    include: {
      _count: { select: { assets: true } },
      taxRate: { select: { groupNo: true, rowNo: true, assetTitle: true } },
    },
    orderBy: [{ name: 'asc' }],
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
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

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // اعتبارسنجی taxRateId — باید در جدول مادهٔ ۱۴۹ وجود داشته باشد
  if (parsed.data.taxRateId) {
    const rateExists = await db.taxDepreciationRate.findUnique({
      where: { id: parsed.data.taxRateId },
      select: { id: true },
    })
    if (!rateExists) return jsonError('ردیف جدول استهلاکات مادهٔ ۱۴۹ یافت نشد', 400)
  }

  const existing = await db.assetGroup.findFirst({
    where: { organizationId, name: parsed.data.name },
    select: { id: true },
  })
  if (existing) return jsonError('گروهی با این نام از قبل هست', 409)

  const group = await db.assetGroup.create({
    data: {
      organizationId,
      name: parsed.data.name,
      defaultMethod: parsed.data.defaultMethod ?? 'STRAIGHT_LINE',
      defaultUsefulLifeYears: parsed.data.defaultUsefulLifeYears ?? null,
      defaultAnnualRatePercent: parsed.data.defaultAnnualRatePercent ?? null,
      taxTableRef: parsed.data.taxTableRef?.trim() || null,
      taxRateId: parsed.data.taxRateId ?? null,
    },
  })

  return NextResponse.json({ success: true, data: group }, { status: 201 })
}
