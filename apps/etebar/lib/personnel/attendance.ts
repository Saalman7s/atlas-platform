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
 *
 * **تأیید ثبت‌نام خارج از فهرست** (registration-v2 PACK.md، پاسخ سعید به سؤال ۱) — همین گیت است،
 * با اولویت بالاتر از غیبت: `PENDING` یا `REJECTED` بودن `registrationApprovalStatus` یعنی حساب
 * هنوز اجازهٔ ورود ندارد، حتی اگر وضعیت غیبتش هم «حاضر» باشد. `APPROVED`/`NONE` (پرسنل فهرستی
 * عادی) به گیت غیبت زیر می‌رسند، بدون تغییر رفتار قبلی.
 */

export interface SignInBlock {
  reason: 'ABSENT' | 'PENDING_APPROVAL' | 'REJECTED'
  code: 423
  message: string
  attendanceListDate: string | null
}

/** پیام غیبت §۷.۲ — متن از `fa.json` تا صفحهٔ لاگین (i18n) و سرور یک متن داشته باشند */
export function absentSignInMessage(attendanceListDate: string | null): string {
  const messages = fa.auth.login.absent
  return attendanceListDate ? messages.withDate.replace('{{date}}', attendanceListDate) : messages.withoutDate
}

/** پیام «در انتظار تأیید مدیر» — ثبت‌نام خارج از فهرست با تأیید مدیر، قبل از تصمیم */
export function pendingApprovalSignInMessage(): string {
  return fa.auth.login.pendingApproval.description
}

/** پیام رد ثبت‌نام — با یادداشت مدیر اگر باشد، وگرنه متن عمومی */
export function rejectedSignInMessage(reviewNote: string | null): string {
  const messages = fa.auth.login.rejected
  return reviewNote ? messages.withNote.replace('{{note}}', reviewNote) : messages.withoutNote
}

export async function getSignInBlock(user: { id: string; role: string }): Promise<SignInBlock | null> {
  if (user.role !== 'PERSONNEL') return null

  const personnel = await db.personnel.findFirst({
    where: { userId: user.id, deletedAt: null },
    select: {
      attendanceStatus: true,
      attendanceListDate: true,
      registrationApprovalStatus: true,
      registrationReviewNote: true,
    },
  })
  if (!personnel) return null

  if (personnel.registrationApprovalStatus === 'PENDING') {
    return { reason: 'PENDING_APPROVAL', code: 423, message: pendingApprovalSignInMessage(), attendanceListDate: null }
  }
  if (personnel.registrationApprovalStatus === 'REJECTED') {
    return { reason: 'REJECTED', code: 423, message: rejectedSignInMessage(personnel.registrationReviewNote), attendanceListDate: null }
  }

  if (personnel.attendanceStatus !== 'ABSENT') return null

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
