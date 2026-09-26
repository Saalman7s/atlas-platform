// Source: apps/bazaar/app/api/book-sets/route.ts (فاز ۲۴ کارت ۴) — همان الگوی
// «اولین ردیف خودکار isDefault/isActive می‌شود»، این‌جا برای دورهٔ جاری و به‌ازای دفتر.
//
// «مهم #۱» کارت ۶ (docs/bazaar/tasks/phase-24/PACK.md): FiscalYear هم organizationId
// دارد هم bookSetId — کنار هم، نه به‌جای هم. هر کوئری این‌جا هر دو را می‌گذارد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fiscalYearApiSchema } from '../../(protected)/accounting/fiscal-year/lib/validation'
import { findOverlappingRange } from '../../(protected)/accounting/fiscal-year/lib/overlap'
import {
  getBookSetFilter,
  jsonError,
  requireAdmin,
  requireBookSetId,
  requireOrgId,
  requireSession,
} from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await getBookSetFilter(user)
  if (!bookSetId) {
    // «مهم #۲» کارت ۶: سازمان هنوز هیچ دفتری ندارد — خطا نیست، فهرست خالی و صفحه خودش
    // راهنمایی می‌کند (apps/bazaar/app/(protected)/accounting/fiscal-year/page.tsx)
    return NextResponse.json({ success: true, data: { items: [] } })
  }

  const items = await db.fiscalYear.findMany({
    where: { organizationId, bookSetId },
    orderBy: [{ startDate: 'desc' }],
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

  // دفتر فعال — هرگز از بدنهٔ درخواست (ت۳ در pack، همان قاعدهٔ مرز تنانت که برای BookSet هم هست)
  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد — ابتدا یک دفتر بسازید', 409)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = fiscalYearApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const startDate = new Date(data.startDate)
  const endDate = new Date(data.endDate)

  // اعتبارسنجی همپوشانی‌نداشتن — تابع خالص lib/overlap.ts (اثبات‌شده با vitest)، این‌جا
  // فقط دادهٔ همین دفتر را می‌خواند و به آن تابع می‌دهد؛ منطق تصمیم داخل کوئری نیست.
  const existingRanges = await db.fiscalYear.findMany({
    where: { bookSetId },
    select: { id: true, title: true, startDate: true, endDate: true },
  })
  const overlapping = findOverlappingRange({ startDate, endDate }, existingRanges)
  if (overlapping) {
    return jsonError(`این بازه با دورهٔ «${overlapping.title}» هم‌پوشانی دارد`, 409)
  }

  // اولین دورهٔ این دفتر خودکار «دورهٔ جاری» می‌شود — وگرنه سوییچر/گزارش‌ها هیچ دورهٔ
  // فعالی پیدا نمی‌کنند تا کاربر دستی یکی را انتخاب کند.
  const isFirstFiscalYear = existingRanges.length === 0

  try {
    const fiscalYear = await db.fiscalYear.create({
      data: {
        organizationId,
        bookSetId,
        title: data.title,
        startDate,
        endDate,
        isActive: isFirstFiscalYear,
      },
    })
    return NextResponse.json({ success: true, data: fiscalYear }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`عنوان «${data.title}» قبلاً برای این دفتر ثبت شده است`, 409)
    }
    throw error
  }
}
