// «نشست ورود» دو مرحله‌ای (کارت ۷ب، باقی‌ماندهٔ کارت ورود) — بعد از رمز عبور
// درست، یک توکن کوتاه‌عمر (۵ دقیقه، هم‌تراز OTP_EXPIRY_MINUTES ی otp.ts) موبایل
// و شناسهٔ کاربر را قفل می‌کند تا مرحلهٔ کد تایید بدون دوباره‌پرسیدن رمز انجام
// شود. بی جدول/مدل تازه: از NEXTAUTH_SECRET و رمزنگاری JWE ی خودِ next-auth
// (next-auth/jwt) استفاده می‌کند — یک راز، یک مکانیزم، صفر مهاجرت.
//
// pure بودن عمدی: بی DB، بی HTTP — فقط encode/decode. تست در
// lib/__checks__/login-challenge.check.ts.
import { encode, decode } from 'next-auth/jwt'

// باید ≤ OTP_EXPIRY_MINUTES (lib/console/auth/otp.ts) بماند — کد تاییدی که
// دیگر در دیتابیس منقضی شده، نباید با نشستی که هنوز زنده است قابل استفاده باشد.
const CHALLENGE_MAX_AGE_SECONDS = 5 * 60
const CHALLENGE_PURPOSE = 'smart-org-login-otp'

export type LoginChallengePayload = { mobile: string; userId: string }

function secretOrThrow(): string {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('NEXTAUTH_SECRET تنظیم نشده است')
  return secret
}

/** بعد از تایید رمز عبور — نشست ورود را می‌سازد تا کاربر کد پیامکی را وارد کند. */
export async function createLoginChallenge(
  payload: LoginChallengePayload,
  secret: string = secretOrThrow(),
): Promise<string> {
  // `id`/`mobile` را next-auth/jwt's JWT (types/next-auth.d.ts اینجا هر دو را
  // required کرده) می‌خواهد — `id` همان userId است، فیلد تکراری نیست.
  return encode({
    token: { id: payload.userId, mobile: payload.mobile, purpose: CHALLENGE_PURPOSE },
    secret,
    maxAge: CHALLENGE_MAX_AGE_SECONDS,
  })
}

/** موقع تایید کد — نشست ورود را می‌خواند. منقضی/دست‌کاری‌شده/بی‌ربط ⇒ null. */
export async function verifyLoginChallenge(
  token: string,
  secret: string = secretOrThrow(),
): Promise<LoginChallengePayload | null> {
  try {
    const decoded = await decode({ token, secret })
    if (!decoded || decoded.purpose !== CHALLENGE_PURPOSE) return null
    if (typeof decoded.mobile !== 'string' || typeof decoded.id !== 'string') return null
    return { mobile: decoded.mobile, userId: decoded.id }
  } catch {
    return null
  }
}
