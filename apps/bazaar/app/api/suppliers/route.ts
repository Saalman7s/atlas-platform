// Source: apps/bazaar/app/api/brands/route.ts (الگوی GET فهرست ساده + POST findOrCreate)
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const suppliers = await db.supplier.findMany({
    where: { organizationId, isActive: true },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json({ success: true, data: suppliers })
}

const bodySchema = z.object({ name: z.string().trim().min(1, 'نام فروشنده الزامی است') })

// پیوست ۱-۱: «هنگام import، فروشنده باید انتخاب یا ساخته شود» — findOrCreate بر اساس نام
// عمداً requireAdmin ندارد: اپراتور غرفهٔ نمایشگاه (نقش OPERATOR) هم باید بتواند تأمین‌کنندهٔ
// جدید بسازد، چون هایپرمارکت‌ها اغلب تأمین‌کنندهٔ جدید در همان روز نمایشگاه‌اند — هر کاربر
// واردشده به سازمان کافی است.
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const existing = await db.supplier.findFirst({ where: { organizationId, name: parsed.data.name } })
  if (existing) return NextResponse.json({ success: true, data: existing })

  const supplier = await db.supplier.create({ data: { organizationId, name: parsed.data.name } })
  return NextResponse.json({ success: true, data: supplier }, { status: 201 })
}
