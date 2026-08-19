import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { identifyMobileSchema } from '@/lib/validations/auth'

/**
 * POST /api/auth/identify
 * Source: apps/etebar/app/api/auth/identify/route.ts
 * قدم اول لاگین: آیا این شماره موبایل به کاربری متصل است؟ اگر هست آیا رمز عبور هم دارد —
 * فرانت بر این اساس مستقیم OTP می‌فرستد یا گزینه‌ی رمز عبور را هم نشان می‌دهد.
 * self-registration در این اپ نیست — مؤسسه/اعضا از طریق seed یا پنل سرپرست ساخته می‌شوند.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = identifyMobileSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile } = parsed.data

  const user = await db.user.findUnique({ where: { mobile }, select: { active: true, passwordHash: true } })

  if (!user) {
    return NextResponse.json({ success: true, exists: false })
  }
  if (!user.active) {
    return jsonError('حساب کاربری غیرفعال است — با مدیر مؤسسه تماس بگیرید', 403)
  }

  return NextResponse.json({ success: true, exists: true, hasPassword: !!user.passwordHash })
}
