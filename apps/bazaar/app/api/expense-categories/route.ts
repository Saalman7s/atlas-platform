// فاز ۱۷ گام ۲ (سند بند ۳-۲): دستهٔ هزینه.
//
// ⚠️ رفتار حسابداری روی **دسته** می‌نشیند نه روی سند — تصمیم صریح سند: اپراتور سر هر
// هزینه تصمیم «این وارد تمام‌شده می‌شود یا نه» نمی‌گیرد؛ یک بار برای دسته گرفته می‌شود.
//
// ⚠️ اصلاح ۱۴۰۵/۰۶/۱۵ (تصمیم سعید): دسته **دو بُعد مستقل** دارد —
//   • نوع   (سلسله‌مراتبی، `parentId`) — «حمل و نقل» مادرِ «حمل ورودی» و «حمل خروجی»
//   • مرحله (تخت، `stage`)            — خرید · تولید · بسته‌بندی · فروش · سربار
//
// 🔴 `kind` دیگر از کلاینت گرفته **نمی‌شود**. تابع محضِ `stage` است و فقط از راه
// `expenseKindForStage()` نوشته می‌شود؛ دیتابیس هم با CHECK constraint تضمینش می‌کند.
// دو فیلد مستقل یعنی روزی «حمل خروجی» را PRODUCT_COST می‌گذارند و بهای تمام‌شده بی‌صدا
// غلط می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { EXPENSE_STAGE_VALUES, expenseKindForStage } from '@/lib/costing/expense-stage'

const createSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته الزامی است'),
  stage: z.enum(EXPENSE_STAGE_VALUES),
  /** دستهٔ مادر — فقط برای گروه‌بندی و گزارش، هیچ اثری بر محاسبه ندارد */
  parentId: z.string().trim().nullable().optional(),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // مثل /api/exhibitions: پیش‌فرض فقط فعال‌ها؛ `?all=1` برای صفحهٔ مدیریت تا دستهٔ
  // غیرفعال‌شده قابل بازگرداندن بماند
  const includeInactive = req.nextUrl.searchParams.get('all') === '1'

  // فرم ردیف هزینهٔ هر سند فقط دسته‌های مرحلهٔ خودش را می‌خواهد
  const stageParam = req.nextUrl.searchParams.get('stage')
  const stage = (EXPENSE_STAGE_VALUES as readonly string[]).includes(stageParam ?? '')
    ? (stageParam as (typeof EXPENSE_STAGE_VALUES)[number])
    : undefined
  const kindParam = req.nextUrl.searchParams.get('kind')
  const kind =
    kindParam === 'PRODUCT_COST' || kindParam === 'PERIOD_COST' ? kindParam : undefined

  const items = await db.expenseCategory.findMany({
    where: {
      organizationId,
      ...(includeInactive ? {} : { isActive: true }),
      ...(stage ? { stage } : {}),
      ...(kind ? { kind } : {}),
    },
    include: { parent: { select: { id: true, name: true } } },
    orderBy: [{ stage: 'asc' }, { name: 'asc' }],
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

  const existing = await db.expenseCategory.findFirst({
    where: { organizationId, name: parsed.data.name },
    select: { id: true },
  })
  if (existing) return jsonError('دسته‌ای با این نام از قبل هست', 409)

  const parentId = parsed.data.parentId?.trim() || null
  if (parentId) {
    // مرز چندمستأجری: دستهٔ مادر باید مال همین سازمان باشد
    const parent = await db.expenseCategory.findFirst({
      where: { id: parentId, organizationId },
      select: { id: true },
    })
    if (!parent) return jsonError('دستهٔ مادر یافت نشد', 404)
  }

  const category = await db.expenseCategory.create({
    data: {
      organizationId,
      name: parsed.data.name,
      parentId,
      stage: parsed.data.stage,
      kind: expenseKindForStage(parsed.data.stage),
    },
  })

  return NextResponse.json({ success: true, data: category }, { status: 201 })
}
