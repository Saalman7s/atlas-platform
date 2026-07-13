import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { identifyPhoneSchema } from '@/lib/validations/personnel-auth'

/**
 * POST /api/auth/identify
 * قدم اول لاگین: بررسی اینکه یک شماره موبایل به کاربری (هر نقشی — مدیر،
 * پرسنل، فروشگاه) متصل است یا نه، و اگر هست آیا رمز عبور هم دارد.
 * فرانت بر این اساس تصمیم می‌گیرد: OTP بفرستد، یا مسیر «ثبت‌نام» را نشان بدهد.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = identifyPhoneSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone } = parsed.data

  const user = await db.user.findFirst({ where: { phone }, select: { isActive: true, password: true } })

  if (!user) {
    return NextResponse.json({ success: true, exists: false })
  }
  if (!user.isActive) {
    return jsonError('حساب کاربری غیرفعال است — با مدیریت تماس بگیرید', 403)
  }

  return NextResponse.json({ success: true, exists: true, hasPassword: !!user.password })
}
