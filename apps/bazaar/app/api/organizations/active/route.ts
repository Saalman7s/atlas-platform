// فاز ۱۳ — سوییچ سازمان برای SUPER_ADMIN.
//
// GET  → سازمان فعالِ فعلیِ درخواست‌کننده (برای رندر سوییچر در هدر).
// POST → تغییر سازمان فعال (فقط SUPER_ADMIN؛ کوکی httpOnly، نه بدنهٔ session — نیازی
//        به خروج/ورود دوباره نیست).
//
// کوکی امضا نمی‌شود چون خودِ نقش SUPER_ADMIN اجازهٔ دیدن هر سازمانی را می‌دهد؛ این کوکی
// فقط می‌گوید «کدام‌یک»، و هر بار در برابر دیتابیس (وجود + isActive) دوباره اعتبارسنجی
// می‌شود — در ACTIVE_ORG_COOKIE / resolveActiveOrganizationId (lib/api-helpers.ts).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ACTIVE_ORG_COOKIE, getOrgFilter, jsonError, requireSession, requireSuperAdmin } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, slug: true },
  })
  if (!org) return jsonError('سازمان یافت نشد', 404)

  return NextResponse.json({ success: true, data: org })
}

const switchSchema = z.object({ organizationId: z.string().trim().min(1) })

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = switchSchema.safeParse(body)
  if (!parsed.success) return jsonError('شناسهٔ سازمان الزامی است', 422)

  const org = await db.organization.findUnique({
    where: { id: parsed.data.organizationId },
    select: { id: true, name: true, slug: true, isActive: true },
  })
  if (!org) return jsonError('سازمان یافت نشد', 404)
  if (!org.isActive) return jsonError('این سازمان غیرفعال است', 422)

  // ⚠️ نصب‌های on-premise روی HTTP ساده در شبکهٔ محلی‌اند (تلهٔ ۳ در PROJECT_CONTEXT.md) —
  // secure:true وقتی NEXTAUTH_URL هنوز http است یعنی کوکی هرگز ست نمی‌شود و سوییچ بی‌صدا
  // می‌شکند. همان قاعده‌ای که NextAuth خودش برای کوکی سشن به کار می‌برد این‌جا هم رعایت شود.
  const isHttps = (process.env.NEXTAUTH_URL ?? '').startsWith('https://')

  const res = NextResponse.json({ success: true, data: { id: org.id, name: org.name, slug: org.slug } })
  res.cookies.set(ACTIVE_ORG_COOKIE, org.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 180,
  })

  return res
}
