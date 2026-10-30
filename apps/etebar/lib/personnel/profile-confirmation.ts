/**
 * تأیید پروفایل توسط خود عضو (my-shares-v2 PACK.md §۱.۱–۱.۲) — توابع خالص، بدون Prisma.
 *
 * مثل snapshot احراز هویت (`lib/identity/status.ts`) این یک flag نیست: `profileConfirmedHash` اثر انگشت
 * فیلدهای پروفایل در لحظهٔ تأیید است، پس هر مسیری که فیلدی را عوض کند بی‌کد اضافه تأیید را باطل می‌کند.
 * فقط `POST /api/shares/confirm-profile` ستون‌ها را پر می‌کند.
 */
import { createHash } from 'node:crypto'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { PROFILE_REQUIRED_FIELDS, type ProfileRequiredField } from '@/lib/utils/personnel-profile'

export interface ProfileConfirmationPersonnel extends Partial<Record<ProfileRequiredField, unknown>> {
  firstName?: string | null
  lastName?: string | null
  profileConfirmedAt?: Date | null
  profileConfirmedHash?: string | null
}

const HASHED_KEYS = ['firstName', 'lastName', ...Object.keys(PROFILE_REQUIRED_FIELDS)].sort()

function normalizeValue(key: string, value: unknown): string | null {
  if (value == null) return null
  if (key === 'birthDate') {
    // روز جلالی، نه میلی‌ثانیه — `Date` و رشتهٔ هم‌روز یک مقدارند
    // رشتهٔ میلادی ISO (`YYYY-MM-DD`) اول به Date تبدیل می‌شود؛ رشتهٔ جلالی مستقیم نرمال می‌شود
    const v = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value.trim()) ? new Date(value.trim()) : (value as Date | string)
    return toJalaliBirthDate(v) || null
  }
  const s = String(value).trim()
  return s === '' ? null : s
}

/** sha256 روی JSON پایدار (کلیدهای مرتب) از نام و همهٔ فیلدهای الزامی پروفایل */
export function computeProfileHash(p: ProfileConfirmationPersonnel): string {
  const stable: Record<string, string | null> = {}
  for (const key of HASHED_KEYS) stable[key] = normalizeValue(key, (p as Record<string, unknown>)[key])
  return createHash('sha256').update(JSON.stringify(stable)).digest('hex')
}

export function isProfileConfirmed(p: ProfileConfirmationPersonnel): boolean {
  return p.profileConfirmedAt != null && p.profileConfirmedHash === computeProfileHash(p)
}
