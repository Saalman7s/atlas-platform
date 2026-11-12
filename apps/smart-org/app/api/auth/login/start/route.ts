// POST /api/auth/login/start — مرحلهٔ ۱ ورود دو مرحله‌ای (کارت ۷ب). رمز عبور
// درست ⇒ کد پیامکی به موبایل خودِ کاربر می‌رود و یک «نشست ورود» کوتاه‌عمر
// (۵ دقیقه، lib/auth-login-challenge.ts) برمی‌گردد. سشن این‌جا ساخته نمی‌شود —
// فقط authorize ی CredentialsProvider('otp') در lib/auth.ts آن کار را می‌کند،
// بعد از کد پیامکی درست.
//
// کارت ۱۴ fixes-0821 (SMO-M56): دیگر `links` برنمی‌گردد و توکن پیوندی این‌جا
// ساخته نمی‌شود — پیش از این کارت پیوند در همین مرحله (بی session کامل)
// ساخته می‌شد، پس دارنده‌ی رمز تنها می‌توانست پیوند حساب پیام‌رسانِ شخص
// دیگری را هم بپذیرد. اتصال بله/روبیکا از این کارت به بعد فقط از پروفایل
// (کارت ۱۵، `POST /api/account/messengers`) با session کامل انجام می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { verifyPassword } from '@/lib/auth'
import { createLoginChallenge } from '@/lib/auth-login-challenge'
import { sendConsoleOTP } from '@/lib/console/auth/otp'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ success: false, error: 'بدنهٔ درخواست نامعتبر است' }, { status: 400 })
  }

  const { mobile, password } = (body ?? {}) as { mobile?: unknown; password?: unknown }
  if (typeof mobile !== 'string' || typeof password !== 'string' || !mobile || !password) {
    return NextResponse.json({ success: false, error: 'موبایل و رمز عبور الزامی است' }, { status: 400 })
  }

  let user: { id: string; mobile: string }
  try {
    user = await verifyPassword(mobile, password)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ورود ناموفق بود'
    return NextResponse.json({ success: false, error: message }, { status: 401 })
  }

  // سقف ارسال کد (۵ در ساعت) همان‌جا، روی otp.ts — این‌جا چیزی تکرار نمی‌شود.
  const sent = await sendConsoleOTP(user.id, user.mobile)
  if (!sent.ok) {
    return NextResponse.json({ success: false, error: sent.error, ok: false, via: null }, { status: 429 })
  }

  const challenge = await createLoginChallenge({ mobile: user.mobile, userId: user.id })
  return NextResponse.json({ success: true, challenge, ok: true, via: sent.via })
}
