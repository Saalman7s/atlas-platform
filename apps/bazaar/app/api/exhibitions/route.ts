// Source: apps/bazaar/app/api/brands/route.ts (همان الگو، بدون slug)
// نمایشگاه‌ها پیش از این فاز فقط در Prisma schema بودند، هیچ CRUD ای نداشتند — این‌جا
// حداقلیِ لازم برای فاز ۳ (انتخاب نمایشگاه در /pos و در تعریف قرارداد پشتیبان) اضافه می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const items = await db.exhibition.findMany({
    where: { organizationId, isActive: true },
    orderBy: { startDate: 'desc' },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const { title, startDate, endDate, location } = (body ?? {}) as Record<string, unknown>
  if (typeof title !== 'string' || !title.trim()) return jsonError('عنوان نمایشگاه الزامی است', 422)
  if (typeof startDate !== 'string' || typeof endDate !== 'string') {
    return jsonError('تاریخ شروع و پایان الزامی است', 422)
  }
  const start = new Date(startDate)
  const end = new Date(endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return jsonError('تاریخ نامعتبر است', 422)
  }
  if (end < start) return jsonError('تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد', 422)

  const exhibition = await db.exhibition.create({
    data: {
      organizationId,
      title: title.trim(),
      startDate: start,
      endDate: end,
      location: typeof location === 'string' && location.trim() ? location.trim() : null,
    },
  })

  return NextResponse.json({ success: true, data: exhibition }, { status: 201 })
}
