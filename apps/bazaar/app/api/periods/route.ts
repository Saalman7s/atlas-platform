// فاز ۱۷ گام ۵ — فهرست و ساخت دوره‌های مالی (فصل جلالی).
//
// ق۵: هیچ «max + 1»‌ای این‌جا نیست — `@@unique([organizationId, jalaliYear, quarter])`
// خودش رقابت را حل می‌کند؛ یک P2002 یعنی آن فصل از قبل ساخته شده (۴۰۹)، نه رقابتی که
// قفل بخواهد. `startDate`/`endDate` همیشه از `jalaliQuarterRange` مشتق می‌شوند — هرگز
// از کلاینت (نگهبان ساختاری در برابر فصل‌هایی که با هم هم‌پوشانی دارند).
//
// ق۱۳: فقط ADMIN/SUPER_ADMIN — داده‌های مالی.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { jalaliQuarterRange } from '@/lib/periods/jalali-quarter'

const createSchema = z.object({
  jalaliYear: z.number().int().min(1300).max(1500),
  quarter: z.number().int().min(1).max(4),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const items = await db.accountingPeriod.findMany({
    where: { organizationId },
    orderBy: [{ jalaliYear: 'desc' }, { quarter: 'desc' }],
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
  const { jalaliYear, quarter } = parsed.data

  // 🔴 هرگز از بدنهٔ درخواست — فقط از jalaliQuarterRange (کارت ۰۲)، همان مرجع محاسبهٔ
  // بستن و گزارش هم هستند؛ یک فصل همیشه همان دو تاریخ را دارد، از هر مسیری که ساخته شود.
  const { startDate, endDate } = jalaliQuarterRange(jalaliYear, quarter)

  try {
    const period = await db.accountingPeriod.create({
      data: { organizationId, jalaliYear, quarter, startDate, endDate },
    })
    return NextResponse.json({ success: true, data: period }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`دورهٔ ${jalaliYear.toLocaleString('fa-IR')} فصل ${quarter.toLocaleString('fa-IR')} از قبل ساخته شده است`, 409)
    }
    throw error
  }
}
