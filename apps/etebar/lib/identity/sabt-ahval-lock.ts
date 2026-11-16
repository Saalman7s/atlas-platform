/**
 * قفل تلاش‌های self-service ثبت احوال (درخواست سعید، ۱۴۰۵/۰۸/۲۶ — جدا از §۷.۲ سند
 * IDENTITY_VERIFICATION.md): بعد از ۳ شکست **عدم تطابق** ثبت احوال (`NOT_MATCHED`) برای یک کد
 * ملی در مسیرهای بدون ورود مدیر (ثبت‌نام، پروفایل خودِ فرد)، تلاش خودسرویس بعدی مسدود می‌شود و
 * کاربر به پشتیبانی هدایت می‌شود — مستقل از rate-limit.ts (آن ضدسوءاستفادهٔ ۲۴ساعته‌ی هر دو چک
 * است؛ این یکی فقط ثبت احوال را می‌بیند و با گذر زمان خودش باز نمی‌شود، فقط با ریست مدیر).
 *
 * شمارش از ردیف‌های دائمی `IdentityCheck` (بدون ستون جدید روی `Personnel`، طبق تصمیم کاربر
 * دائمی‌بودن لاگ). «ریست» رکورد `IdentityCheck` را حذف/ویرایش نمی‌کند (ممیزی دست‌نخورده می‌ماند)؛
 * فقط یک ردیف `ActivityLog` می‌نویسد و شمارش بعدی تنها ردیف‌های **بعد از آخرین ریست** را می‌شمرد.
 *
 * استعلام‌های مدیر (`context: 'ADMIN'`) عمداً در این شمارش نیستند — مدیر از مسیر «استعلام مجدد»ی
 * خودش (§۷.۷) بدون این قفل عمل می‌کند؛ فقط کاربر عادی با این قفل مواجه می‌شود.
 */
import { db } from '@/lib/db'
import { normalizeNationalCode } from '@atlas/kyc/utils'
import type { IdentityCheckContextValue } from './verify-personnel'

export const SABT_AHVAL_LOCK_THRESHOLD = 3

/** زمینه‌های self-service که NATIONAL_IDENTITY می‌زنند — ADMIN/BATCH عمداً نیستند */
export const SABT_AHVAL_LOCK_CONTEXTS: IdentityCheckContextValue[] = [
  'REGISTER',
  'REGISTER_RETIRED',
  'PROFILE',
  'SHARE_PURCHASE',
]

/** `action` ردیف `ActivityLog` که به‌عنوان نشانگر ریست نوشته می‌شود */
export const SABT_AHVAL_LOCK_RESET_ACTION = 'IDENTITY_SABT_AHVAL_LOCK_RESET'

/** پیام کاربرِ قفل‌شده — کانال اول ایتا با اسکرین‌شات، کانال دوم پیامک (درخواست سعید) */
export const SABT_AHVAL_LOCK_MESSAGE =
  'تعداد تلاش‌های استعلام هویت شما از ثبت احوال به حد مجاز رسیده است. لطفاً ابتدا از طریق ایتا با واحد تعاون در ارتباط باشید و پیامی همراه با اسکرین‌شات این صفحه ارسال کنید: https://eitaa.com/taavonigas — اگر پاسخ نگرفتید، اطلاعات خود را به شمارهٔ ۰۹۳۹۷۸۵۵۲۳۴ پیامک کنید.'

/** تابع خالص — آستانهٔ قفل، جدا از خودِ شمارش (برای تست بدون دیتابیس) */
export function isSabtAhvalLocked(failedAttempts: number): boolean {
  return failedAttempts >= SABT_AHVAL_LOCK_THRESHOLD
}

export interface SabtAhvalLockStatus {
  locked: boolean
  failedAttempts: number
  threshold: number
}

/**
 * `personnelId` اختیاری است — ثبت‌نام خارج از فهرست پیش از ساخت رکورد `Personnel` ندارد، پس
 * فقط با کد ملی شمرده می‌شود؛ بدون `personnelId` نشانگر ریست هم بی‌معناست (برای چنین کسی پنل
 * مدیر و رکوردی برای ریست کردن وجود ندارد).
 */
export async function getSabtAhvalLockStatus(input: {
  nationalCode: string
  personnelId?: string | null
}): Promise<SabtAhvalLockStatus> {
  const nationalCode = normalizeNationalCode(input.nationalCode)

  let since: Date | undefined
  if (input.personnelId) {
    const lastReset = await db.activityLog.findFirst({
      where: { action: SABT_AHVAL_LOCK_RESET_ACTION, entity: 'Personnel', entityId: input.personnelId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    })
    since = lastReset?.createdAt
  }

  const failedAttempts = await db.identityCheck.count({
    where: {
      type: 'NATIONAL_IDENTITY',
      outcome: 'NOT_MATCHED',
      nationalCode,
      context: { in: SABT_AHVAL_LOCK_CONTEXTS },
      ...(since ? { createdAt: { gt: since } } : {}),
    },
  })

  return { locked: isSabtAhvalLocked(failedAttempts), failedAttempts, threshold: SABT_AHVAL_LOCK_THRESHOLD }
}

/** دکمهٔ «ریست شمارنده» پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷ — فقط `IDENTITY_ADMIN_ROLES`) */
export async function resetSabtAhvalLock(input: { personnelId: string; actorUserId: string; actorEmail: string }): Promise<void> {
  await db.activityLog.create({
    data: {
      userId: input.actorUserId,
      userEmail: input.actorEmail,
      action: SABT_AHVAL_LOCK_RESET_ACTION,
      entity: 'Personnel',
      entityId: input.personnelId,
      description: 'ریست شمارندهٔ تلاش‌های ناموفق استعلام ثبت احوال',
    },
  })
}
