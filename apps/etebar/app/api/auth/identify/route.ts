import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { identifyPhoneSchema } from '@/lib/validations/personnel-auth'
import { getSignInBlock } from '@/lib/personnel/attendance'

/**
 * POST /api/auth/identify
 * قدم اول لاگین: بررسی اینکه یک شماره موبایل به کاربری (هر نقشی — مدیر،
 * پرسنل، فروشگاه) متصل است یا نه، و اگر هست آیا رمز عبور هم دارد.
 * فرانت بر این اساس تصمیم می‌گیرد: اگر رمز دارد مرحلهٔ رمز را نشان بدهد (بی هیچ
 * پیامکی)، اگر ندارد به «فراموشی رمز» برود، یا اگر کاربر نیست مسیر «ثبت‌نام» را نشان بدهد.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = identifyPhoneSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone } = parsed.data

  const user = await db.user.findFirst({ where: { phone }, select: { id: true, role: true, isActive: true, password: true } })

  if (!user) {
    return NextResponse.json({ success: true, exists: false })
  }
  if (!user.isActive) {
    return jsonError('حساب کاربری غیرفعال است — با مدیریت تماس بگیرید', 403)
  }
  // قبل از اینکه فرانت OTP بفرستد — پیامک برای ورودی که canSignIn رد می‌کند هزینه نشود
  const block = await getSignInBlock(user)
  if (block) return NextResponse.json({ success: false, error: block.message, reason: block.reason }, { status: block.code })

  return NextResponse.json({ success: true, exists: true, hasPassword: !!user.password })
}
