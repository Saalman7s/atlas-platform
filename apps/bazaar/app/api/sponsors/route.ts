// Source: apps/bazaar/app/api/brands/route.ts (همان الگو)
// مدیریت شرکت‌های پشتیبان (فاز ۳ بخش ب-۳). قاعدهٔ تقسیم هاردکد نیست — این‌جا داده‌محور
// تعریف می‌شود تا نمایشگاه بعدی با شرکت/درصد/سقف دیگری قابل تنظیم باشد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const items = await db.sponsorCompany.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
    include: {
      agreements: {
        orderBy: { createdAt: 'desc' },
        include: { exhibition: { select: { id: true, title: true } } },
      },
    },
  })

  return NextResponse.json({ success: true, data: { items } })
}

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

  const { name } = (body ?? {}) as Record<string, unknown>
  if (typeof name !== 'string' || !name.trim()) return jsonError('نام شرکت الزامی است', 422)

  const existing = await db.sponsorCompany.findFirst({
    where: { organizationId, name: { equals: name.trim(), mode: 'insensitive' } },
  })
  if (existing) return jsonError(`شرکتی با نام «${name.trim()}» قبلاً ثبت شده است`, 409)

  try {
    const company = await db.sponsorCompany.create({ data: { organizationId, name: name.trim() } })
    return NextResponse.json({ success: true, data: { ...company, agreements: [] } }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`شرکتی با نام «${name.trim()}» قبلاً ثبت شده است`, 409)
    }
    throw error
  }
}
