// عامل دوم پیامکی کنسول — کپی مستقیم الگوی apps/etebar/lib/otp.ts روی جدول OTP
// موجود (schema.prisma:98) + apps/etebar/lib/sms.ts برای اتصال به @atlas/sms.
// جواب سعید A2 (DESIGN.md §۷): پیامک، نه TOTP؛ بی وابستگی enrollment تازه.
//
// کارت ۸الف fixes-0821 (SMO-M55): ارسال واقعی حالا از راه `deliverLoginCode`
// می‌رود (سفیر ⇒ ربات بله ⇒ ربات روبیکا ⇒ پیامک، به ترتیب کانال workspace).
// `sendConsoleOTP` خودش `loginCodeChannel` را از `userId` پیدا می‌کند —
// `SessionUser`/`ConsoleGateUser` هیچ‌کدام `workspaceId` ندارند، پس اینجا
// دقیقاً همان کوئری `lib/auth.ts` (`memberships`, `isActive`, `take:1`,
// `orderBy: joinedAt asc`) را روی Membership می‌زند.
//
// کارت ۱۴ fixes-0821 (SMO-M56): `User.loginCodePreference` هم همین‌جا
// خوانده می‌شود و به `deliverLoginCode` می‌رود — اگر در زنجیره‌ی کانال باشد
// اول امتحان می‌شود، وگرنه بی‌اثر (AUTO همان ترتیب امروز).
import { db, type LoginCodeChannel } from '@/lib/db'
import { deliverLoginCode, type DeliveryStep } from '@/lib/messenger/delivery'

const OTP_EXPIRY_MINUTES = 5
const MAX_ATTEMPTS = 3
// سقف ارسال کد (نه تلاش تأیید — آن سقف در rate-limit.ts است، روی unlock)
const MAX_SEND_PER_HOUR = 5

function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/** کانال کد ورود عضویت فعال کاربر — عضو هیچ workspaceی نیست (مثلاً PlatformAdmin) ⇒ SMS. */
async function resolveLoginCodeChannel(userId: string): Promise<LoginCodeChannel> {
  const membership = await db.membership.findFirst({
    where: { userId, isActive: true },
    orderBy: { joinedAt: 'asc' },
    select: { workspace: { select: { loginCodeChannel: true } } },
  })
  return membership?.workspace.loginCodeChannel ?? 'SMS'
}

/** ترجیح کانال کد ورود خودِ کاربر (کارت ۱۴ fixes-0821) — کاربر یافت نشد ⇒ AUTO (ترتیب امروز). */
async function resolveLoginCodePreference(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { loginCodePreference: true } })
  return user?.loginCodePreference ?? 'AUTO'
}

export type SendConsoleOtpResult =
  | { ok: true; via: DeliveryStep | null; channel: LoginCodeChannel }
  | { ok: false; error: string; channel: LoginCodeChannel }

/** ارسال کد پیامکی کنسول به موبایل خودِ کاربر — با سقف ۵ درخواست در ساعت */
export async function sendConsoleOTP(userId: string, mobile: string): Promise<SendConsoleOtpResult> {
  const channel = await resolveLoginCodeChannel(userId)
  const preference = await resolveLoginCodePreference(userId)

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const recentCount = await db.oTP.count({ where: { mobile, createdAt: { gte: oneHourAgo } } })
  if (recentCount >= MAX_SEND_PER_HOUR) {
    return {
      ok: false,
      error: 'تعداد درخواست‌های کد تایید بیش از حد مجاز است — کمی بعد دوباره تلاش کنید',
      channel,
    }
  }

  const code = generateOTPCode()
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)
  await db.oTP.create({ data: { mobile, code, expiresAt } })

  const result = await deliverLoginCode({ userId, mobile, code, channel, preference })
  if (!result.ok) return { ok: false, error: result.error ?? 'خطا در ارسال کد', channel }
  return { ok: true, via: result.via, channel }
}

export type VerifyConsoleOtpResult = { ok: true } | { ok: false; error: string }

/** بررسی کد پیامکی کنسول — جدیدترین کد فعال همان موبایل را چک می‌کند، یک‌بارمصرف */
export async function verifyConsoleOTP(mobile: string, code: string): Promise<VerifyConsoleOtpResult> {
  const otp = await db.oTP.findFirst({ where: { mobile, isUsed: false }, orderBy: { createdAt: 'desc' } })

  if (!otp) return { ok: false, error: 'کد تاییدی برای این شماره یافت نشد — ابتدا درخواست کد کنید' }
  if (otp.expiresAt < new Date()) return { ok: false, error: 'کد تایید منقضی شده است' }
  if (otp.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'تعداد تلاش‌های مجاز تمام شده — کد جدید درخواست کنید' }

  if (otp.code !== code) {
    await db.oTP.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } })
    return { ok: false, error: 'کد تایید اشتباه است' }
  }

  await db.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })
  return { ok: true }
}
