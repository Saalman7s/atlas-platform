// Source: apps/bazaar/app/api/sponsors/[id]/route.ts (همان الگو — فقط غیرفعال‌سازی، بدون حذف،
// چون SponsorAgreement و Invoice به این ردیف ارجاع می‌دهند و حذفش فاکتورهای گذشته را می‌شکند)
//
// ۱۴۰۵/۰۶/۱۲: با آمدن صفحهٔ مدیریت نمایشگاه‌ها (`/exhibitions`) اضافه شد. تا پیش از آن
// نمایشگاه فقط ساخته می‌شد و هیچ راهی برای اصلاح عنوان/تاریخ اشتباه نبود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.exhibition.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('نمایشگاه یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const { title, startDate, endDate, location, isActive } = (body ?? {}) as Record<string, unknown>
  const data: {
    title?: string
    startDate?: Date
    endDate?: Date
    location?: string | null
    isActive?: boolean
  } = {}

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) return jsonError('عنوان نمایشگاه الزامی است', 422)
    data.title = title.trim()
  }
  if (startDate !== undefined) {
    if (typeof startDate !== 'string') return jsonError('تاریخ شروع نامعتبر است', 422)
    const d = new Date(startDate)
    if (Number.isNaN(d.getTime())) return jsonError('تاریخ شروع نامعتبر است', 422)
    data.startDate = d
  }
  if (endDate !== undefined) {
    if (typeof endDate !== 'string') return jsonError('تاریخ پایان نامعتبر است', 422)
    const d = new Date(endDate)
    if (Number.isNaN(d.getTime())) return jsonError('تاریخ پایان نامعتبر است', 422)
    data.endDate = d
  }
  // مقایسه روی مقدار نهایی، نه فقط ورودی — وگرنه اصلاح تنها یکی از دو تاریخ می‌توانست
  // بازهٔ وارونه بسازد
  const finalStart = data.startDate ?? existing.startDate
  const finalEnd = data.endDate ?? existing.endDate
  if (finalEnd < finalStart) return jsonError('تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد', 422)

  if (location !== undefined) {
    if (location !== null && typeof location !== 'string') return jsonError('محل نامعتبر است', 422)
    data.location = typeof location === 'string' && location.trim() ? location.trim() : null
  }
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') return jsonError('isActive باید boolean باشد', 422)
    data.isActive = isActive
  }

  const exhibition = await db.exhibition.update({ where: { id }, data })
  return NextResponse.json({ success: true, data: exhibition })
}
