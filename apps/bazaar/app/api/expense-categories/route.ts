// فاز ۱۷ گام ۲ (سند بند ۳-۲): دستهٔ هزینه.
//
// ⚠️ `kind` روی **دسته** می‌نشیند نه روی سند — تصمیم صریح سند: اپراتور سر هر هزینه
// تصمیم حسابداری «این وارد تمام‌شده می‌شود یا نه» نمی‌گیرد؛ یک بار برای «حمل ورودی»
// گرفته می‌شود و بس.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const createSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته الزامی است'),
  kind: z.enum(['PRODUCT_COST', 'PERIOD_COST']),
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

  const items = await db.expenseCategory.findMany({
    where: { organizationId, ...(includeInactive ? {} : { isActive: true }) },
    orderBy: [{ kind: 'asc' }, { name: 'asc' }],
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

  const category = await db.expenseCategory.create({
    data: { organizationId, name: parsed.data.name, kind: parsed.data.kind },
  })

  return NextResponse.json({ success: true, data: category }, { status: 201 })
}
