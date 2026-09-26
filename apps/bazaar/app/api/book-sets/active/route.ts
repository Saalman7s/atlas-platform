// Source: apps/bazaar/app/api/organizations/active/route.ts (فاز ۱۳) — همان الگو برای دفتر
//
// GET  → دفتر فعالِ فعلیِ کاربر (برای رندر سوییچر در هدر).
// POST → تغییر دفتر فعال. ⚠️ برخلاف سوییچ سازمان که فقط SUPER_ADMIN است، این‌جا ADMIN
//        هم مجاز است (ت۳ در docs/bazaar/tasks/phase-24/PACK.md) — حسابدار همان کاربری
//        است که بین دفاتر رسمی/غیررسمی جابه‌جا می‌شود. کوکی httpOnly، نه بدنهٔ session؛
//        نیازی به خروج/ورود دوباره نیست.
//
// کوکی امضا نمی‌شود چون هر بار در برابر دیتابیس (وجود + isActive + هم‌سازمانی) دوباره
// اعتبارسنجی می‌شود — در resolveActiveBookSetId (lib/api-helpers.ts).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  ACTIVE_BOOK_SET_COOKIE,
  getBookSetFilter,
  getOrgFilter,
  jsonError,
  requireAdmin,
  requireSession,
} from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const bookSetId = await getBookSetFilter(user)
  if (!bookSetId) {
    // سازمان هنوز هیچ دفتری ندارد — خطا نیست، سوییچر باید حالت خالی نشان بدهد
    return NextResponse.json({ success: true, data: null })
  }

  const bookSet = await db.bookSet.findUnique({
    where: { id: bookSetId },
    select: { id: true, code: true, name: true, isOfficial: true, isDefault: true },
  })
  if (!bookSet) return NextResponse.json({ success: true, data: null })

  return NextResponse.json({ success: true, data: bookSet })
}

const switchSchema = z.object({ bookSetId: z.string().trim().min(1) })

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = switchSchema.safeParse(body)
  if (!parsed.success) return jsonError('شناسهٔ دفتر الزامی است', 422)

  const bookSet = await db.bookSet.findUnique({
    where: { id: parsed.data.bookSetId },
    select: { id: true, code: true, name: true, isOfficial: true, isActive: true, organizationId: true },
  })
  // مرز تنانت: یک ADMIN نباید بتواند با شناسهٔ دفتر سازمان دیگر مرز را رد کند — پیام
  // «یافت نشد» برای هر دو حالت (وجود ندارد / مال سازمان دیگر است) تا وجود دفتر سازمان
  // دیگر هم فاش نشود.
  if (!bookSet || bookSet.organizationId !== organizationId) return jsonError('دفتر یافت نشد', 404)
  if (!bookSet.isActive) return jsonError('این دفتر غیرفعال است', 422)

  // ⚠️ نصب‌های on-premise روی HTTP ساده در شبکهٔ محلی‌اند — همان استدلال ACTIVE_ORG_COOKIE.
  const isHttps = (process.env.NEXTAUTH_URL ?? '').startsWith('https://')

  const res = NextResponse.json({
    success: true,
    data: { id: bookSet.id, code: bookSet.code, name: bookSet.name, isOfficial: bookSet.isOfficial },
  })
  res.cookies.set(ACTIVE_BOOK_SET_COOKIE, bookSet.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 180,
  })

  return res
}
