import type { AuthDbUser, SignInDecision } from '@atlas/auth'
import { db } from '@/lib/db'
import fa from '@/i18n/messages/fa.json'

/**
 * گیت ورود فرد «غیبت» (سند IDENTITY_VERIFICATION.md §۵) — **تنها منبع** برای هر سه جا:
 * `canSignIn` در `lib/auth.ts`، `app/dashboard/layout.tsx` (session باز) و `identify` /
 * `login-otp/send` (قبل از ارسال پیامک).
 *
 * فقط نقش واقعی `PERSONNEL` مسدود می‌شود؛ مدیری که خودش پرسنل غایب است وارد می‌شود (گیت خرید سهم
 * در پنل شخصی جداست — فاز ۴). به تنظیمات وابسته نیست: تا برگهٔ غیبت وارد نشده، همه `PRESENT` هستند.
 */

export interface SignInBlock {
  reason: 'ABSENT'
  code: 423
  message: string
  attendanceListDate: string | null
}

/** پیام غیبت §۷.۲ — متن از `fa.json` تا صفحهٔ لاگین (i18n) و سرور یک متن داشته باشند */
export function absentSignInMessage(attendanceListDate: string | null): string {
  const messages = fa.auth.login.absent
  return attendanceListDate ? messages.withDate.replace('{{date}}', attendanceListDate) : messages.withoutDate
}

export async function getSignInBlock(user: { id: string; role: string }): Promise<SignInBlock | null> {
  if (user.role !== 'PERSONNEL') return null

  const personnel = await db.personnel.findFirst({
    where: { userId: user.id, deletedAt: null },
    select: { attendanceStatus: true, attendanceListDate: true },
  })
  if (personnel?.attendanceStatus !== 'ABSENT') return null

  return {
    reason: 'ABSENT',
    code: 423,
    message: absentSignInMessage(personnel.attendanceListDate),
    attendanceListDate: personnel.attendanceListDate,
  }
}

/** hook `canSignIn` اعتبار برای `createAuthOptions` */
export async function personnelCanSignIn(user: AuthDbUser): Promise<SignInDecision> {
  const block = await getSignInBlock(user)
  return block ? { ok: false, code: block.code, message: block.message } : { ok: true }
}
